"use strict";
// Synced lyrics: an .lrc file next to the track (same name) or an embedded LYRICS / SYNCEDLYRICS /
// UNSYNCEDLYRICS tag that contains LRC time stamps; failing both, LRCLIB (lrclib.net, an open database of synced
// lyrics) when the lyrics source asks for it (lib/bus.js lyrLrclib: AUTO or LRCLIB). Two lines with the same time stamp
// are the original and its translation.
// Result: { lines: [{ t, a, b }], source: "LRC" | "TAG" | "LRCLIB", langs: 1 | 2 } or null.

function parseLrc(text) {
    let offset = 0;
    const byTime = new Map();
    for (const raw of text.split(/\r?\n/)) {
        const off = raw.match(/^\s*\[offset:\s*([+-]?\d+)\s*\]/i);
        if (off) { offset = +off[1] / 1000; continue; }
        const stamps = [];
        let rest = raw.trim(), m;
        while ((m = rest.match(/^\[(\d{1,3}):(\d{1,2}(?:[.:]\d{1,3})?)\]/))) {
            stamps.push(+m[1] * 60 + parseFloat(m[2].replace(":", ".")));
            rest = rest.slice(m[0].length);
        }
        // enhanced (A2) LRC times each word as well: [00:12.34]<00:12.34>Hello <00:12.56>world. The word stamps are
        // dropped (the view follows lines), or they would be drawn as text
        rest = rest.replace(/<\d{1,3}:\d{1,2}(?:[.:]\d{1,3})?>/g, "").replace(/\s{2,}/g, " ").trim();
        if (!stamps.length) continue;
        for (const t of stamps) {
            const key = Math.round(t * 100);
            if (!byTime.has(key)) byTime.set(key, []);
            byTime.get(key).push(rest);
        }
    }
    const lines = [...byTime.entries()].sort((x, y) => x[0] - y[0])
        .map(([k, texts]) => ({ t: Math.max(0, k / 100 - offset), a: texts[0] || "", b: texts[1] || "" }))
        .filter(l => l.a || l.b);
    return lines.length ? lines : null;
}

function readLrcFile(path) {
    let text = utils.ReadTextFile(path, 65001);
    if (text.includes("�")) text = utils.ReadTextFile(path, 0);   // not UTF-8: let foobar2000 detect the codepage
    return text;
}

// plain lyrics (no time stamps): a line each, blank lines dropped; shown unsynced (scrolled by hand, nothing follows the
// playback)
function parsePlain(text) {
    const lines = String(text).split(/\r?\n/).map(s => s.trim()).filter(Boolean).map(a => ({ t: null, a, b: "" }));
    return lines.length ? lines : null;
}

// the tags lyrics come in: foobar2000 shows an MP3's lyrics frame (ID3 USLT) as "UNSYNCED LYRICS", other taggers write
// LYRICS, UNSYNCEDLYRICS or SYNCEDLYRICS; any of them may hold LRC time stamps or plain text
const LYRIC_TAGS = ["SYNCEDLYRICS", "SYNCED LYRICS", "LYRICS", "UNSYNCEDLYRICS", "UNSYNCED LYRICS"];
// Synced lyrics first (the .lrc file, then the tags); failing those, plain lyrics from either ({ synced: false }), which
// the stage shows while it also asks online for synced ones.
function loadLyrics(handle) {
    if (!handle) return null;
    const path = handle.Path || "";
    const finish = (lines, source) => lines ? { lines, source, langs: lines.some(l => l.b) ? 2 : 1, synced: true } : null;
    let plain = null;
    if (/^[a-z]:\\/i.test(path) || path.startsWith("\\\\")) {
        const lrc = path.replace(/\.[^.\\]+$/, "") + ".lrc";
        if (utils.IsFile(lrc)) {
            const text = readLrcFile(lrc), r = finish(parseLrc(text), "LRC");
            if (r) return r;
            plain = plain || (parsePlain(text) && { lines: parsePlain(text), source: "LRC" });
        }
    }
    const info = handle.GetFileInfo(true);
    if (info) {
        for (const name of LYRIC_TAGS) {
            const i = info.MetaFind(name);
            if (i < 0) continue;
            const values = [];
            for (let v = 0; v < info.MetaValueCount(i); v++) values.push(info.MetaValue(i, v));
            const text = values.join("\n"), r = finish(parseLrc(text), "TAG");
            if (r) return r;
            plain = plain || (parsePlain(text) && { lines: parsePlain(text), source: "TAG" });
        }
    }
    return plain ? { lines: plain.lines, source: plain.source, langs: 1, synced: false } : null;
}

// index of the line sung at time `t` (-1 before the first, and always for unsynced lyrics)
function lyricIndex(lines, t) {
    if (!lines.length || lines[0].t == null) return -1;
    let lo = 0, hi = lines.length - 1, r = -1;
    while (lo <= hi) { const m = (lo + hi) >> 1; if (lines[m].t <= t + .05) { r = m; lo = m + 1; } else hi = m - 1; }
    return r;
}

// ------------------------------------------------------------------------------------------------------ online
// LRCLIB: the track's artist, title, album and duration are sent to lrclib.net (only when the track has no lyrics of
// its own and the option is on). What comes back is kept in <profile>\audio-archive-cache\lyrics\ — never next to the
// music or in its tags; a miss is remembered for a week. The exact lookup (/api/get) goes first, then a search
// (/api/search) for a synced result whose length is within 3 s. The panel that uses this forwards foobar2000's
// on_download_file_done to lyricsDownloaded() (a library file must not declare the callback itself).
const LYR_DIR = fb.ProfilePath + "audio-archive-cache\\lyrics\\";
const LYR_MISS_DAYS = 7;
const TF_LYR = fb.TitleFormat("[%artist%]\u0001[%title%]\u0001[%album%]");
const TF_LYR_META = fb.TitleFormat("$meta(artist)\u0001$meta(title)");
const LYR = { state: "", key: "", step: "", req: null, src: "" };   // state: "" | SEARCHING | NOT FOUND | OFFLINE (the current track's); src: the source being asked (LRCLIB | NETEASE | QQ), for the no-lyrics notice
const lyrQuery = o => Object.entries(o).filter(([, v]) => v !== "").map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join("&");

// Detects missing embedded artist/title tags (using $meta so foobar2000 filename fallbacks do not hide empty tags)
// and builds a clean search query for manual lyrics lookup.
function lyricsMissingTags(handle) {
    if (!handle) return { missingArtist: false, missingTitle: false, any: false, query: "" };
    const [rawArtist, rawTitle] = TF_LYR_META.EvalWithMetadb(handle).split("\u0001").map(v => v.trim());
    const [fbArtist, fbTitle] = TF_LYR.EvalWithMetadb(handle).split("\u0001").map(v => v.trim());
    const missingArtist = !rawArtist, missingTitle = !rawTitle;
    const cleanTitle = (rawTitle || fbTitle).replace(/^\d{1,3}[\s._-]+(?=\S)/, "").trim();
    const qArtist = rawArtist || fbArtist;
    return { missingArtist, missingTitle, any: missingArtist || missingTitle, query: [cleanTitle, qArtist].filter(Boolean).join(" ").trim() };
}

const lyrTrackKey = handle => handle ? fnv(`${handle.RawPath || handle.Path || ""}|${handle.SubSong || 0}`).toLowerCase() : "";
const lyrPickFile = handle => LYR_DIR + `pick-${lyrTrackKey(handle)}.json`;
function mergeLrcTranslation(lines, tlyric) {
    if (!lines || !tlyric) return;
    const tr = new Map((parseLrc(tlyric) || []).map(l => [Math.round(l.t * 10), l.a]));
    const useful = s => s && !/^[\s/\\\-–—.。…·]*$/.test(s);
    for (const l of lines) {
        if (l.b) continue;
        const b = tr.get(Math.round(l.t * 10));
        if (useful(b)) l.b = b;
    }
}
function loadPickedLyrics(handle, withTr = true) {
    const file = handle ? lyrPickFile(handle) : "";
    if (!file || !utils.IsFile(file)) return null;
    try {
        const raw = utils.ReadTextFile(file, 65001).trim();
        if (!raw) return null;
        const d = JSON.parse(raw);
        if (!d) return null;
        if (d.lrc) {
            const lines = parseLrc(d.lrc);
            if (!lines) return null;
            if (withTr && d.tlyric) mergeLrcTranslation(lines, d.tlyric);
            const two = lines.some(l => l.b);
            return { lines, source: d.source || "LYRICS", langs: two ? 2 : 1, synced: true, translated: two ? (d.source === "QQ" ? "qq" : "netease") : "", picked: true };
        }
        if (d.plain) {
            const lines = parsePlain(d.plain);
            if (!lines) return null;
            return { lines, source: d.source || "LYRICS", langs: 1, synced: false, picked: true };
        }
    } catch (e) { /* invalid cache */ }
    return null;
}
function savePickedLyrics(handle, data) {
    if (!handle || !data) return;
    if (!utils.IsDirectory(LYR_DIR)) utils.CreateFolder(LYR_DIR);
    const d = { source: data.source || "LYRICS", lrc: data.lrc || "", tlyric: data.tlyric || "", romalrc: data.romalrc || "", plain: data.plain || "",
                id: data.id || "", title: data.title || "", artist: data.artist || "" };
    utils.WriteTextFile(lyrPickFile(handle), JSON.stringify(d), false);
}
function clearPickedLyrics(handle) {
    if (!handle) return;
    const f = lyrPickFile(handle);
    if (utils.IsFile(f)) try { utils.WriteTextFile(f, "", false); } catch (e) { /* left as is */ }
}
function clearLyricsCache(handle) {
    if (!handle) return;
    clearPickedLyrics(handle);
    const len = hLength(handle);
    const [artist, title, album] = TF_LYR.EvalWithMetadb(handle).split("\u0001").map(v => v.trim());
    const base = LYR_DIR + fnv(`v2|${artist}|${title}|${album}|${Math.round(len)}`).toLowerCase();
    const h2 = fnv(`${artist}|${title}|${Math.round(len)}`);
    for (const f of [base + ".lrc", base + ".none", LYR_DIR + `ne2-${h2}.json`, LYR_DIR + `qq1-${h2}.json`]) {
        if (utils.IsFile(f)) try { utils.WriteTextFile(f, "", false); } catch (e) { /* left as is */ }
    }
}

// starts an online lookup for `handle` (with no lyrics of its own); onFound(lyrics) runs when synced lyrics arrive,
// onMiss() when LRCLIB has none (another source may then be asked)
function lyricsOnline(handle, onFound, onMiss = () => {}) {
    LYR.state = ""; LYR.req = null; LYR.src = "LRCLIB";
    const len = hLength(handle);   // (lib/bus.js: never .Length on a song that may be online and not opened)
    if (!handle || !lyrLrclib() || !(len > 0)) return;
    const [artist, title, album] = TF_LYR.EvalWithMetadb(handle).split("\u0001").map(v => v.trim());
    if (!title) return;   // a track with no artist tag is searched for by its title alone (see lyricsDownloaded)
    // (v2: the search results are checked by their title; what was found before is looked up again)
    const key = fnv(`v2|${artist}|${title}|${album}|${Math.round(len)}`).toLowerCase(), base = LYR_DIR + key;
    if (utils.IsFile(base + ".lrc")) { const r = parseLrc(utils.ReadTextFile(base + ".lrc", 65001)); if (r) { onFound({ lines: r, source: "LRCLIB", langs: r.some(l => l.b) ? 2 : 1 }); return; } }
    if (utils.IsFile(base + ".none")) {
        const t = +utils.ReadTextFile(base + ".none", 65001) || 0;
        if (Date.now() - t < LYR_MISS_DAYS * 864e5) { LYR.state = "NOT FOUND"; onMiss(); return; }
    }
    if (!utils.IsDirectory(LYR_DIR)) utils.CreateFolder(LYR_DIR);
    LYR.req = { key, base, len, onFound, onMiss, step: "get", q: { artist_name: artist, track_name: title, album_name: album } };
    LYR.state = "SEARCHING";
    if (!artist) { lyricsSearch(LYR.req); return; }   // the exact lookup needs the artist
    utils.DownloadFileAsync(`https://lrclib.net/api/get?${lyrQuery({ ...LYR.req.q, duration: Math.round(len) })}`, base + ".get.json");
}

const lyrNorm = s => String(s || "").toLowerCase().replace(/[\s\-–—_'’"“”.,!?()（）\[\]【】「」~·・]/g, "");
// Whether a found song is the track by its title: a search returns songs of the same artist and length too (a track with
// no title tag is searched by its file name, and the artist's other songs come back), so the length alone is not
// enough. The titles are compared folded (full / half width, case), without what is in brackets and a "feat." credit,
// without spaces and punctuation; one may hold the other ("Song" / "Song (Remastered)" when the bracket is written
// without one). Each title is also tried in its parts: around " - " ("Song - Remastered 2009", a file name "01 - Song"
// or "Artist - Song") and "/" (a title in two scripts, "shinen/深淵"), and without a leading track number. A title with
// nothing left once folded ("(Untitled)", "?") is compared as written. names: the found song's name and its other names
// (NetEase's aliases and translated names).
const titleKey = s => String(s || "").normalize("NFKC").toLowerCase().replace(/[(（\[【「『<〈].*?[)）\]】」』>〉]/g, " ")
    .replace(/\s(feat(uring)?|ft)\b\.?.*$/, "").replace(/[^\p{L}\p{N}]+/gu, "");
const titleForms = s => {
    const t = String(s || "").normalize("NFKC").trim(), parts = t.split(/\s+[-–—~]\s+|\s*\/\s*/);
    const keys = [t, t.replace(/^\d{1,3}[\s._-]+(?=\S)/, ""), ...(parts.length > 1 ? parts : [])].map(titleKey).filter(Boolean);
    return keys.length ? [...new Set(keys)] : [t.toLowerCase().replace(/\s+/g, "")].filter(Boolean);
};
function sameTitle(title, names) {
    const A = titleForms(title);
    if (!A.length) return false;
    return names.some(n => titleForms(n).some(b => A.some(a => {
        if (a === b) return true;
        const [s, l] = a.length <= b.length ? [a, b] : [b, a];
        return s.length >= 2 && l.includes(s) && s.length >= .5 * l.length;
    })));
}
// the search step: by title and artist (by title alone when the track has no artist; lyricsDownloaded then wants the
// same title as well as the length)
function lyricsSearch(R) {
    R.step = "search";
    utils.DownloadFileAsync(`https://lrclib.net/api/search?${lyrQuery({ track_name: R.q.track_name, artist_name: R.q.artist_name })}`, R.base + ".search.json");
}
// foobar2000's on_download_file_done, forwarded by the panel; returns true when the lookup changed state
function lyricsDownloaded(path, ok) {
    const R = LYR.req;
    if (!R || !path.startsWith(R.base)) return false;
    let body = null;
    try { if (ok) body = JSON.parse(utils.ReadTextFile(path, 65001)); } catch (e) { body = null; }
    let synced = "";
    if (R.step === "get") {
        if (body && body.syncedLyrics) synced = body.syncedLyrics;
        else { lyricsSearch(R); return false; }   // no exact match (or no synced text in it): search
    } else if (Array.isArray(body)) {
        // only a result with the track's title counts: the artist's other songs of the same length come back too, and a
        // title alone matches many songs
        const hit = body.filter(r => r.syncedLyrics && Math.abs((r.duration || 0) - R.len) <= 3 && sameTitle(R.q.track_name, [r.trackName]))
                        .sort((p, q) => Math.abs(p.duration - R.len) - Math.abs(q.duration - R.len))[0];
        if (hit) synced = hit.syncedLyrics;
    } else if (!ok) { LYR.state = "OFFLINE"; LYR.req = null; return true; }
    const lines = synced ? parseLrc(synced) : null;
    if (lines) {
        utils.WriteTextFile(R.base + ".lrc", synced, false);
        LYR.state = ""; LYR.req = null;
        R.onFound({ lines, source: "LRCLIB", langs: lines.some(l => l.b) ? 2 : 1 });
    } else {
        utils.WriteTextFile(R.base + ".none", String(Date.now()), false);
        LYR.state = "NOT FOUND"; LYR.req = null;
        R.onMiss();
    }
    return true;
}
