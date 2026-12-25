"use strict";
// Stage: the full-width view panel shared by 01 · ARCHIVE (archive.js), 03 · LYRICS (this file) and 04 · SIGNAL
// (signal.js). One panel for all three keeps the number of JSplitter child panels down (each costs ≈ 1 % of a CPU core
// even when hidden).
//
// Lyrics view:
//   left   section label, data block (spectrum, peak, RMS, stereo, rate, session), analysis log
//   centre synced lyrics across the whole centre (original + translation), or a NO LYRICS / WARNING panel, in a
//          Swiss frame: registration crosses, LYRICS MONITOR · 03 with a state chip, crop marks around the lines and
//          a line index on the right (one mark per lyric line, the current one orange)
//   right  signal profile card, as tall as the view (the Playlists view's card, ending in QUEUE / NEXT)
// The left column and the card are cached as bitmaps and rebuilt only when their content changes; while music plays the
// view repaints ten times a second (and every frame while lines scroll); nothing runs while paused, stopped or hidden.

include(fb.ProfilePath + "themes\\audio-archive\\js\\lib\\core.js");
for (const f of ["emblem", "audio", "ring", "lyrics", "translate", "roman", "waveform", "artist", "album", "playlists", "nowplaying", "library", "online", "onlarchive", "operator"]) include(fb.ProfilePath + `themes\\audio-archive\\js\\lib\\${f}.js`);
include(fb.ProfilePath + "themes\\audio-archive\\js\\archive.js");
include(fb.ProfilePath + "themes\\audio-archive\\js\\artist.js");
include(fb.ProfilePath + "themes\\audio-archive\\js\\grid.js");
include(fb.ProfilePath + "themes\\audio-archive\\js\\room.js");
include(fb.ProfilePath + "themes\\audio-archive\\js\\customcase.js");
include(fb.ProfilePath + "themes\\audio-archive\\js\\style.js");
include(fb.ProfilePath + "themes\\audio-archive\\js\\signal.js");
include(fb.ProfilePath + "themes\\audio-archive\\js\\online.js");
include(fb.ProfilePath + "themes\\audio-archive\\js\\mini.js");

const ST = {
    sbar: { size: 11, weight: 600, track: .14 },
    key: { size: 8.5, weight: 500, track: .12 },
    val: { size: 10, weight: 400, track: .04 },
    tag: { size: 8, weight: 600, track: .14 },
    anaH: { size: 10, weight: 600, track: .2 },
    anaL: { size: 8.5, weight: 500, track: .12 },
    tog: { size: 9, weight: 500, track: .14 },
    tiny: { size: 8, weight: 500, track: .14 },
    ph: { size: 9, weight: 600, track: .14 },
};
const st = (s, colour, bg = C.bg) => Object.assign({ colour, bg }, s);
// the two side columns mirror each other: the read-outs on the left are as wide as the card (lib/nowplaying.js, as wide
// as the Playlists view's) on the right, each with a 24 dp margin to the window and to the lyrics

let W = 0, H = 0;
const hits = Hits();
let hover = null;
Ring.mode = getSetting("ringMode", "3d");

// ------------------------------------------------------------------------------------------------- track state
// (lib/nowplaying.js reads the track; this view adds its lyrics and the signal trace)
const lyrOff = Spring(0, 9);
let lyrIdx = -1;            // the line last drawn in the middle
// scrolling the lyrics: the wheel or a drag moves the middle `n` lines away from the sung one; five seconds after the
// last turn (or the release of a drag) it glides back. A click on a line plays from it.
// A drag holds the lines under the pointer: `px` is how far they are between two lines yet (under half a pitch), the
// drag in progress is `drag` ({ y0, y, t, v, moved, sung }).
// Unsynced (plain) lyrics have no sung line: the wheel or a drag moves through them from the first and they stay there.
const LYR_SCROLL = { n: 0, until: 0, px: 0, drag: null };
const LYR_BACK_MS = 5000;
const lyrSynced = () => !(T.lyrics && T.lyrics.synced === false);
const sameHandle = h => !!(T.handle && h && T.handle.RawPath === h.RawPath && T.handle.SubSong === h.SubSong);
// the current lyrics translated (lib/translate.js), when that is on and they have one language
// (and romanized, lib/roman.js, when that is on)
function trLyrics(h) {
    const update = () => { if (sameHandle(h)) { dirty.left = true; window.Repaint(); } };
    translateLyrics(h, T.lyrics, update);
    romanizeLyrics(h, T.lyrics, update);
}
// the translation settings changed (MENU): load the lyrics again without the old translation
onMessage("lyrics-translate", () => { if (T.handle) { T.lyrics = null; npChanged(false, T.handle); } });

// The lyrics source, the switch at the right of the LYRICS MONITOR row (and the same four in the MENU): AUTO keeps the
// original priority, LOCAL never goes online, LRCLIB and NETEASE are fixed sources and the only ones used while they are
// on (the file is not read at all). Kept in the settings like the other view options; the current track is read again, so
// the change shows at once. This panel is the only sender, so `send` does not come back to it (NotifyOthers skips the
// sender) and the reload below is not run twice.
function setLyricsSource(v) {
    const p = pickLyricsSource(v);
    if (p === STATE.lyricsSource) return;
    STATE.lyricsSource = p;
    send("lyrics-source", p);   // frame.js saves it and broadcasts the state
    if (T.handle) { T.lyrics = null; npChanged(false, T.handle); }
    clock.wake(); window.Repaint();
}
// changed in another panel (the MENU): apply it here too and read the track again
onMessage("lyrics-source", v => {
    STATE.lyricsSource = pickLyricsSource(v);
    if (T.handle) { T.lyrics = null; npChanged(false, T.handle); }
    clock.wake(); window.Repaint();
});
// AUTO's NetEase fallback switched in the MENU: apply it here too (before frame.js broadcasts it) and read the track again
onMessage("lyrics-netease-auto", on => {
    STATE.lyricsNeteaseAuto = !!on;
    if (T.handle) { T.lyrics = null; npChanged(false, T.handle); }
    clock.wake(); window.Repaint();
});
// romanized lyrics switched (the MENU or the state chip's menu): read the track again, with or without them
onMessage("lyrics-roma", on => {
    STATE.lyricsRoma = !!on;
    if (T.handle) { T.lyrics = null; npChanged(false, T.handle); }
    clock.wake(); window.Repaint();
});
// the translation source changed in the MENU (lib/translate.js reads it): drop what the old one added and translate again
onMessage("lyrics-trans", () => {
    if (T.handle) { T.lyrics = null; npChanged(false, T.handle); }
    clock.wake(); window.Repaint();
});
// The translation source, from the state chip's menu (the chip's TR / MT is its doing). Kept the same way as the lyrics
// source; like it, this panel is the only sender, so the reload is not run twice.
function setLyricsTrans(v) {
    const p = pickLyricsTrans(v);
    if (p === STATE.lyricsTrans) return;
    STATE.lyricsTrans = p;
    send("lyrics-trans", p);   // frame.js saves it and broadcasts the state
    if (T.handle) { T.lyrics = null; npChanged(false, T.handle); }
    clock.wake(); window.Repaint();
}
// Right-click / state chip menu in Lyrics view: search & pick, reload, reset manual pick, source & translation.
function lyricsTransMenu(x, y) {
    const m = window.CreatePopupMenu();
    m.AppendMenuItem(T.handle ? 0 : 1, 60, tr("Search & choose lyrics…"));
    m.AppendMenuItem(T.handle ? 0 : 1, 61, tr("Reload lyrics"));
    if (T.lyrics && T.lyrics.picked) m.AppendMenuItem(0, 62, tr("Reset chosen lyrics"));
    m.AppendMenuSeparator();
    const sm = window.CreatePopupMenu();
    LYR_SOURCES.forEach(([, name], i) => sm.AppendMenuItem(0, 70 + i, tr(name)));
    sm.CheckMenuRadioItem(70, 70 + LYR_SOURCES.length - 1, 70 + Math.max(0, LYR_SOURCES.findIndex(([k]) => k === STATE.lyricsSource)));
    sm.AppendMenuSeparator();
    sm.AppendMenuItem((STATE.lyricsNeteaseAuto ? 0x8 : 0) | (STATE.lyricsSource === "auto" ? 0 : 0x1), 79, tr("AUTO: ask NetEase / QQ when LRCLIB has none"));
    sm.AppendTo(m, 0, tr("Lyrics source"));
    const tm = window.CreatePopupMenu();
    LYR_TRANS.forEach(([, name], i) => tm.AppendMenuItem(0, 1 + i, tr(name)));
    tm.CheckMenuRadioItem(1, LYR_TRANS.length, 1 + Math.max(0, LYR_TRANS.findIndex(([k]) => k === STATE.lyricsTrans)));
    tm.AppendTo(m, 0, tr("Translate lyrics"));
    m.AppendMenuItem(STATE.lyricsRoma ? 0x8 : 0, 50, tr("Romanized lyrics (Japanese, Korean)"));
    m.AppendMenuSeparator();
    m.AppendMenuItem(lrcPath(T.handle) ? 0 : 1, 51, tr("Edit lyrics (.lrc)…"));
    const id = m.TrackPopupMenu(x, y, 0);
    if (id > 0 && id <= LYR_TRANS.length) setLyricsTrans(LYR_TRANS[id - 1][0]);
    else if (id === 50) { STATE.lyricsRoma = !STATE.lyricsRoma; send("lyrics-roma", STATE.lyricsRoma); if (T.handle) { T.lyrics = null; npChanged(false, T.handle); } window.Repaint(); }
    else if (id === 51) editLyrics();
    else if (id === 60) openLyricsPicker();
    else if (id === 61 && T.handle) { clearLyricsCache(T.handle); T.lyrics = null; npChanged(false, T.handle); }
    else if (id === 62 && T.handle) { clearPickedLyrics(T.handle); T.lyrics = null; npChanged(false, T.handle); }
    else if (id >= 70 && id < 70 + LYR_SOURCES.length) setLyricsSource(LYR_SOURCES[id - 70][0]);
    else if (id === 79) {
        STATE.lyricsNeteaseAuto = !STATE.lyricsNeteaseAuto;
        send("lyrics-netease-auto", STATE.lyricsNeteaseAuto);
        if (T.handle) { T.lyrics = null; npChanged(false, T.handle); }
        clock.wake(); window.Repaint();
    }
}

// Edit lyrics: the track's own .lrc (same name, next to it) in Notepad. When there is none, it is made from the lyrics
// shown (time stamps and all; a translation only when it came with them, not one the theme added). While it is open the
// file is read every 2 s and what was saved shows at once; under LRCLIB or NETEASE the source turns to AUTO, which
// puts the file first, so the edit is what shows.
const lrcPath = h => h && /^([a-z]:\\|\\\\)/i.test(h.Path || "") ? h.Path.replace(/\.[^.\\]+$/, "") + ".lrc" : "";
const LRC_EDIT = { path: "", text: "", timer: 0, until: 0 };
function editLyrics() {
    const h = T.handle, lrc = lrcPath(h);
    if (!lrc) return;
    if (!utils.IsFile(lrc)) {
        const L = T.lyrics, stamp = t => `[${pad(Math.floor(t / 60), 2)}:${pad(Math.floor(t % 60), 2)}.${pad(Math.floor(t % 1 * 100), 2)}]`, out = [];
        if (L) for (const l of L.lines) {
            const s = l.t != null ? stamp(l.t) : "";
            out.push(s + l.a);
            if (l.b && !L.translated && s) out.push(s + l.b);
        }
        let ok = false;
        try { ok = utils.WriteTextFile(lrc, out.join("\r\n"), false) !== false && utils.IsFile(lrc); } catch (e) { ok = false; }
        if (!ok) { console.log("audio-archive: could not write " + lrc); return; }
    }
    LRC_EDIT.path = lrc; LRC_EDIT.text = readLrcFile(lrc); LRC_EDIT.until = Date.now() + 30 * 60e3;
    if (lyrFixed()) setLyricsSource("auto");
    else { T.lyrics = null; npChanged(false, h); }
    utils.Run("notepad.exe", `"${lrc}"`, "", "", 1, false);
    if (!LRC_EDIT.timer) LRC_EDIT.timer = window.SetInterval(() => {
        // the edit ends after half an hour, or when another track plays
        if (Date.now() > LRC_EDIT.until || lrcPath(T.handle) !== LRC_EDIT.path) { window.ClearInterval(LRC_EDIT.timer); LRC_EDIT.timer = 0; return; }
        const text = utils.IsFile(LRC_EDIT.path) ? readLrcFile(LRC_EDIT.path) : "";
        if (text === LRC_EDIT.text) return;
        LRC_EDIT.text = text;
        T.lyrics = null; npChanged(false, T.handle);
    }, 2000);
}

function npChanged(same, h, what) {
    if (what === "cover") { dirty.card = true; window.Repaint(); return; }
    if (!h) { T.lyrics = null; lyrScrollReset(); closeLyricsPicker(); }
    else if (!same) {
        closeLyricsPicker();
        // AUTO (the default): manual per-track pick, then file (.lrc / tags), then online fallback LRCLIB -> NetEase -> QQ.
        // Fixed sources (LRCLIB, NETEASE, QQ) ignore local files and picks so what the switch says is what is shown.
        const src = STATE.lyricsSource, fixed = lyrFixed(), S = trSettings();
        lyricsWas = lyricsKey();
        const picked = fixed ? null : loadPickedLyrics(h, S.community && S.target.startsWith("zh"));
        T.lyrics = picked || (fixed ? null : loadLyrics(h));
        trLyrics(h);
        LYR.src = "";   // a new track: no source has been asked yet (the notice names whichever one is, see drawLyricsView)
        const unsynced = () => !T.lyrics || T.lyrics.synced === false;
        if (!picked) {
            const found = L => { if (sameHandle(h) && (fixed || unsynced())) { T.lyrics = L; lyrIdx = -1; lyrScrollReset(); dirty.left = true; trLyrics(h); clock.wake(); window.Repaint(); } };
            const done = () => { if (sameHandle(h)) window.Repaint(); };
            const qq = () => qqLyrics(h, L => { if (sameHandle(h)) { LYR.state = ""; found(L); } }, done);
            const ne = () => neteaseLyrics(h, L => { if (sameHandle(h)) { LYR.state = ""; found(L); } }, () => { if (src === "auto") qq(); else done(); });
            if (lyrLrclib()) lyricsOnline(h, found, () => { if (src === "auto") ne(); else done(); });
            else if (lyrNetease()) ne();
            else if (lyrQq()) qq();
        }
        lyrIdx = -1; lyrScrollReset();
        waveLoad(h, () => { if (STATE.view === "signal") window.Repaint(); });
        clock.wake();
    }
    dirty.card = dirty.left = true;
    window.Repaint();
}

// the archive's file panel marks the playing track
const playingChanged = () => { AR.tracks.key = ""; AR.listVer++; AR.dirtyInfo = true; AF.dirty = true; inspectFollow(); if (STATE.view === "archive") window.Repaint(); };
function on_playback_new_track() { loadTrack(); playingChanged(); onlineTrack(); signalNewTrack(); if (typeof opNewTrack === "function") opNewTrack(); if (STATE.view === "online") window.Repaint(); }
function on_playback_starting() { clock.wake(); }
function on_playback_pause(paused) { signalPaused(paused); dirty.card = true; clock.wake(); window.Repaint(); }
function on_playback_stop(reason) { if (reason !== 2) { loadTrack(); playingChanged(); } }
function on_volume_change() { if (STATE.mini) window.Repaint(); }   // (the mini player's fader)
function on_playback_seek() { lyrIdx = -2; clock.wake(); }
function on_playback_queue_changed() { if (T.handle) { T.next = nextTitle(); dirty.left = dirty.card = true; window.Repaint(); } }
function on_playlist_items_reordered(i) { plDirty(i); }
function on_item_focus_change() { if (!fb.IsPlaying) loadTrack(); }
// a track changed (tags, a rating): the card and the album file read it again, and the RATING group or sort follows
// (lib/library.js)
function on_metadb_changed(handles) {
    if (T.handle) loadTrack();
    AR.listVer++; AR.dirtyInfo = true;
    libRatingsChanged(handles);
    if (STATE.view === "archive") window.Repaint();
}
onMessage("rating-store", () => { if (T.handle) loadTrack(); AR.listVer++; AR.dirtyInfo = true; libRatingStore(); window.Repaint(); });
// a heart given or taken (here or in another panel, lib/favourite.js): the card, the album file, the FAVOURITES group and
// the Favourites playlist (when there is one) follow; the MENU asks for the playlist with "fav-playlist"
FAV_LISTENERS.push(() => {
    if (T.handle) loadTrack();
    AR.listVer++; AR.tracks.key = ""; AR.dirtyInfo = dirty.card = true;
    if (LIB.groupBy === "favourites") groupAlbums();
    if (plman.FindPlaylist(FAV_PLAYLIST) >= 0) favPlaylist(libHandles, false);
    window.Repaint();
});
onMessage("fav-playlist", () => { favPlaylist(libHandles); send("view", "playlists"); });

// ----------------------------------------------------------------------------------------------- animation clock
let lastPaint = 0, lastLeft = 0, alertShown = false, lyrBar = null, specRect = null, LEFT_SPEC = null;   // lyrBar: the karaoke rule's rect, repainted every frame
const visible = () => (STATE.view === "lyrics" || STATE.view === "signal" || STATE.mini) && W > 0;
const clock = Clock((dt, now) => {
    if (W <= 0) return false;
    // the mini player: the meters every frame while playing, the rest (lyric line, progress) with them
    if (STATE.mini) {
        const playing = fb.IsPlaying && !fb.IsPaused;
        if (playing) { analyseAudio(dt); miniUpdate(dt); }
        if (playing || now - lastPaint > 500) { lastPaint = now; window.Repaint(); }
        return playing || MINI.level[0] > .01 || MINI.level[1] > .01;
    }
    if (STATE.view === "archive") {
        let more = archiveUpdate(dt);
        if (AR.layout === "grid") more = gridUpdate(dt) || more;
        else if (AR.layout === "room") more = roomUpdate(dt) || more;
        window.RepaintRect(0, 0, AR.dirtyInfo ? W : arrayW(), H);
        return more;
    }
    // 05 ONLINE: its now-playing column (the time) twice a second while playing
    if (STATE.view === "online") {
        const on = fb.IsPlaying && !fb.IsPaused;
        if (on && OV.nowRect && now - lastPaint > 500) { lastPaint = now; window.RepaintRect(...OV.nowRect); }
        return on;
    }
    if (!visible()) return false;
    const playing = fb.IsPlaying && !fb.IsPaused;
    if (playing) analyseAudio(dt);
    if (STATE.view === "signal") { ringUpdate(dt, playing); signalUpdate(dt, playing); window.Repaint(); return playing; }
    // lyrics: every frame while something moves, otherwise ten times a second while playing (line changes, read-outs)
    // or while a pop-up's dots cycle; the karaoke rule alone is repainted every frame
    if (LYR_SCROLL.n && now > LYR_SCROLL.until && lyrSynced() && !LYR_SCROLL.drag) { LYR_SCROLL.n = 0; window.Repaint(); }
    let anim = stepSpring(lyrOff, dt);
    if (stepSpring(heroClear, dt)) { anim = true; dirty.card = true; }
    if (T.title && !scrambleDone(T.title)) { anim = true; dirty.card = true; }
    if (playing && now - lastLeft > 250) { lastLeft = now; dirty.left = true; }
    if (anim || ((playing || alertShown) && now - lastPaint > 100)) { lastPaint = now; window.Repaint(); }
    else if (playing && (lyrBar || specRect)) { if (lyrBar) window.RepaintRect(...lyrBar); if (specRect) window.RepaintRect(...specRect); }
    return anim || playing || alertShown || (LYR_SCROLL.n !== 0 && lyrSynced());
});
let arrayScaleWas = STATE.arrayScale;
let halftoneWas = "", miniWas = false;
// the lyrics settings the current track's lyrics were read with (npChanged)
const lyricsKey = () => [STATE.lyricsSource, STATE.lyricsTrans, STATE.lyricsNeteaseAuto, STATE.lyricsRoma].join("|");
let lyricsWas = "";
onMessage("state", () => {
    if (stageSkin() !== CASE_SKIN && loadSkin(stageSkin())) dirty.card = true;
    // another halftone, title tag, font or case (06 STYLE): the album file and the card are drawn again
    const ht = [STATE.halftone, STATE.halftoneLevel, STATE.tag, STATE.tagShape, STATE.tagColours, JSON.stringify(STATE.tagCustom), STATE.tagOpacity, STATE.tagBody, STATE.tagFactory, STATE.font, stageSkin(), roomSet(), MODE].join("|");
    if (ht !== halftoneWas) { halftoneWas = ht; AR.dirtyInfo = dirty.card = true; }
    // the lyrics settings as the track's lyrics were read: when every panel reloads at once (a new interface language)
    // the track can be read before frame.js has sent them, so lyrics read with the defaults are read again
    if (T.handle && lyricsWas && lyricsKey() !== lyricsWas) { T.lyrics = null; npChanged(false, T.handle); }
    const on = STATE.view === "archive";
    const shown = on && !ARCHIVE_ON;
    if (on !== ARCHIVE_ON) { ARCHIVE_ON = on; if (on) requestVisibleThumbs(); else archiveHidden(); }
    // GROUP › ONLINE: the NetEase lists asked for again when the Archive is shown, and while it stays shown once it is
    // time (lib/onlarchive.js: every 30 minutes at most; a list not read yet is asked for only when it is shown again)
    if (on && LIB.groupBy === "online" && (shown || Date.now() >= ONLA.nextAt)) onlaEnsure();
    if (on) inspectPending();
    // a new Array scale: the shelves hold another number of cases, so the selection is placed again
    if (STATE.arrayScale !== arrayScaleWas) { arrayScaleWas = STATE.arrayScale; placeSelection(curAlbum() ? curAlbum().key : AR.selAlbum); requestVisibleThumbs(); }
    // the ring's image is kept only while the Signal view is shown
    if (STATE.view !== "signal" && Ring.img.mode) Ring.img = { mode: "", still: null, shadow: null };
    styleShown(STATE.view === "style");
    onlineShown(STATE.view === "online");
    if (on) clock.wake();
    if (STATE.view !== "lyrics" && LYR_PICK.open) closeLyricsPicker();
    if ((STATE.view !== "lyrics" || STATE.mini) && LYR_SCROLL.drag) lyrDragEnd();
    if (visible()) { loadTrack(); clock.wake(); }
    if (STATE.mini !== miniWas) { miniWas = STATE.mini; if (STATE.mini) { loadTrack(); clock.wake(); } }
    window.Repaint();
});
// (no transition watcher on STATE.lyricsSource: setLyricsSource above and the "lyrics-source" message cover every change,
// so watching the broadcast as well would read the track twice and start the same lookup a second time)
// the transport's cover and the Playlists view's profile card ask to inspect the playing album
onMessage("inspect", () => inspectRequest());
onMessage("library?", () => { if (LIB.live) send("library", { files: LIB.tracks, albums: LIB.albums.length }); });
window.DlgCode = 0x0004;   // DLGC_WANTALLKEYS: Enter and Esc reach the archive
helloFrame();   // lib/bus.js
window.SetTimeout(loadTrack, 0);
window.SetTimeout(libStart, 0);

// ------------------------------------------------------------------------------------------------------ layout
// Lyrics' left column and card (lib/bus.js side "left" and "card"), narrowed together when the window would leave the
// lyrics less than 360 dp. w: a width to try instead of the user's (an edge being dragged).
function lyricsSides(w = {}) {
    const l = w.left || side("left"), c = w.card || side("card"), room = W / SCALE - 24 - 360, k = l + c > room ? Math.max(.6, room / (l + c)) : 1;
    return { left: Math.round(dp(l * k)), card: Math.round(dp(c * k)) };
}
const cardX = (w = {}) => W - dp(24) - lyricsSides(w).card;
function lyricsGeom() {
    const x0 = lyricsSides().left, x1 = cardX() - dp(24), cx = Math.round((x0 + x1) / 2), cw = x1 - x0 - dp(160);   // room for the line index on the right, mirrored on the left
    return { x0, x1, cx, cw, cy: Math.round(H * .46) };
}

function on_size(w, h) { W = w; H = h; dirty.left = dirty.card = true; layers.left = layers.card = null; AR.dirtyInfo = true; AR.info = null; if (w > 0 && h > 0) archiveResize(); }

// layers: bitmaps of the left column and the card, rebuilt when dirty
const dirty = { left: true, card: true };
const layers = { left: null, card: null };
TOKEN_LISTENERS.push(() => { dirty.left = dirty.card = true; });

function on_paint(gr) {
    hits.clear();
    gr.FillSolidRect(0, 0, W, H, C.bg);
    // the wallpaper (lib/wallpaper.js) where it is on: LABEL_LIVE then also tells the views they draw over it
    LABEL_LIVE = STATE.view !== "style" && wallpaperOn(STATE.view) && drawWallpaper(gr, "stage", 0, 0, W, H);
    // (the track card's column plain where the wallpaper says so)
    if (LABEL_LIVE && STATE.view === "lyrics" && typeof wallpaperCard === "function" && !wallpaperCard()) gr.FillSolidRect(cardX() - dp(24), 0, W - cardX() + dp(24), H, C.bg);
    if (STATE.mini) { drawMini(gr); return; }
    try {
        if (STATE.view === "archive") AR.layout === "grid" ? drawGrid(gr) : roomOn() ? drawRoom(gr) : drawArchive(gr);
        else if (STATE.view === "signal") drawSignal(gr);
        else if (STATE.view === "lyrics") drawLyricsView(gr);
        else if (STATE.view === "style") drawStyle(gr);
        else if (STATE.view === "online") drawOnline(gr);
    } finally { LABEL_LIVE = false; }
    drawGrain(gr, 0, 0, W, H);
    drawSideEdges(gr);
}

// The side columns' edges (lib/bus.js): Lyrics' left column and card, the Archive's album file. While one is dragged
// a line shows where it will go; the columns (bitmaps) are laid out again once, when the button goes up.
function stageEdges() {
    if (STATE.view === "lyrics") return [{ key: "left", x: lyricsSides().left, dir: 1 }, { key: "card", x: cardX() - dp(12), dir: -1 }];
    if (STATE.view === "archive" && !AR.inspOn) return [{ key: "file", x: infoX() - dp(22), dir: -1 }];
    return [];
}
// where an edge would be with the column at w dp
function edgeX(key, w) {
    if (key === "left") return lyricsSides({ left: w }).left;
    if (key === "card") return cardX({ card: w }) - dp(12);
    return W - dp(24) - fileW(w) - dp(22);
}
let EDGE_HOT = null;
function drawSideEdges(gr) {
    SIDE_EDGES = stageEdges();
    const e = SIDE_DRAG ? { x: edgeX(SIDE_DRAG.key, SIDE_DRAG.w || side(SIDE_DRAG.key)) } : EDGE_HOT && SIDE_EDGES.find(s => s.key === EDGE_HOT);
    if (!e) return;
    gr.FillSolidRect(Math.round(e.x - dp(1)), 0, dp(2), H, C.accent);
    if (SIDE_DRAG) {
        const t = `${SIDE_DRAG.w || side(SIDE_DRAG.key)} DP`, s = st(ST.key, C["on-accent"], C.accent), lw = labelWidth(t, s) + dp(12);
        const lx = Math.round(clamp(e.x - lw / 2, 0, W - lw)), ly = Math.round(H / 2 - dp(9));
        gr.FillSolidRect(lx, ly, lw, dp(18), C.accent);
        label(gr, t, s, lx + dp(6), ly + Math.round((dp(18) - labelHeight(ST.key)) / 2));
    }
}
// a column's new width: the layers that hold it are drawn again
function sidesChanged() {
    dirty.left = dirty.card = true; layers.left = layers.card = null;
    AR.dirtyInfo = true; AR.info = null;
    if (W > 0 && H > 0) archiveResize();
    window.Repaint();
}
let SIDES_WAS = "";
onMessage("state", () => { const s = JSON.stringify(STATE.sides); if (s !== SIDES_WAS) { const first = !SIDES_WAS; SIDES_WAS = s; if (!first) sidesChanged(); } });
function sideMove(x, mask) {
    if (SIDE_DRAG) {
        if (!(mask & 1)) { sideEnd(x); return true; }
        const w = sideDragTo(x);
        if (w !== SIDE_DRAG.w) { SIDE_DRAG.w = w; window.Repaint(); }
        window.SetCursor(32644);
        return true;
    }
    const e = STATE.view === "lyrics" || STATE.view === "archive" ? sideEdgeAt(x) : null, k = e ? e.key : null;
    if (k !== EDGE_HOT) { EDGE_HOT = k; window.Repaint(); }
    if (e) window.SetCursor(32644);   // IDC_SIZEWE
    return !!e;
}
function sideEnd(x) {
    const d = SIDE_DRAG, w = d.w || side(d.key);
    SIDE_DRAG = null;
    STATE.sides = pickSides(Object.assign({}, STATE.sides, { [d.key]: w }));   // at once here; the frame keeps it and tells the others
    sidesChanged();
    sendSide(d.key, w, true);
}

function drawLyricsView(gr) {
    // left column
    const wp = LABEL_LIVE ? WP.comp : null;   // the wallpaper's bitmap under the column (it is part of the layer)
    if (dirty.left || !layers.left || layers.left.wp !== wp) { layers.left = renderLayer(lyricsSides().left, H, drawLeft, layers.left); layers.left.wp = wp; dirty.left = false; }
    gr.DrawImage(layers.left.img, 0, 0, layers.left.w, layers.left.h, 0, 0, layers.left.w, layers.left.h);
    gr.FillSolidRect(lyricsSides().left, 0, HAIR, H, withAlpha(C["line-dim"], .6));
    drawSpectrumBox(gr);
    // card, as tall as the view
    const ch = Math.max(cardHeight(), H - 2 * dp(24));
    if (dirty.card || !layers.card || layers.card.h !== ch || layers.card.pv !== panelPicVer()) {   // (pv: a pack's picture under it came in, lib/wallpaper.js)
        layers.card = renderLayer(lyricsSides().card, ch, (g, w, h) => drawCard(g, w, h, "queue", tr("INFO")), layers.card);
        layers.card.pv = panelPicVer();
        dirty.card = false;
    }
    gr.DrawImage(layers.card.img, cardX(), dp(24), layers.card.w, layers.card.h, 0, 0, layers.card.w, layers.card.h);
    hitsCard(cardX(), dp(24));
    if (hover && (hover.id === "profile" || hover.id === "folder")) box(gr, hover.x, hover.y, hover.w, hover.h, C.accent);
    // centre
    const g = lyricsGeom();
    // a character pack's operator (lib/operator.js), under the lyrics: right of their centre, below the sung line
    drawOperator(gr, "lyrics", { x0: g.cx, x1: g.x1 + dp(8), y0: g.cy + dp(90), y1: H });
    drawLyricsFrame(gr, g);
    alertShown = false;
    if (T.missing) drawAlert(gr, g, { head: [tr("SYSTEM WARNING"), tr("PLAYBACK · 03")], title: tr("WARNING"), wait: tr("ADVANCING"),
        lines: [[tr("FILE NOT FOUND"), 0], [tr("DECODER · NO INPUT"), 0], [tr("ADVANCING TO NEXT TRACK"), 1]] });
    else if (!T.info) drawAlert(gr, g, { head: [tr("SYSTEM NOTICE"), tr("PLAYBACK · 03")], title: tr("STANDBY"), wait: tr("AWAITING SIGNAL"),
        lines: [[tr("NO TRACK LOADED"), 0], [tr("OUTPUT · IDLE"), 0]], tone: C["fg-soft"] });
    else if (LYR_PICK.open) drawLyricsPicker(gr, g);
    else if (T.lyrics) drawLyrics(gr, g);
    else {
        // the source actually being asked, not the configured one: under AUTO it moves LRCLIB -> NetEase -> QQ
        const srcName = tr(LYR.src === "NETEASE" ? "NETEASE" : LYR.src === "QQ" ? "QQ" : "LRCLIB");
        const online = tr(!lyrOnline() ? "OFF" : LYR.state || "NOT FOUND"), searching = LYR.state === "SEARCHING";
        const mt = lyricsMissingTags(T.handle);
        const file = [[tr("LRC FILE · NOT FOUND"), 0], [tr("LYRICS TAG · NOT FOUND"), 0]];
        const remote = [[`${srcName} · ${online}`, searching ? 1 : 0]], done = [[tr("PLAYBACK CONTINUES"), 1]];
        if (mt.any) {
            const missKey = mt.missingArtist && mt.missingTitle ? "MISSING TAGS · TITLE & ARTIST"
                          : mt.missingArtist ? "MISSING TAGS · NO ARTIST TAG" : "MISSING TAGS · NO TITLE TAG";
            remote.unshift([tr(missKey), 0]);
        }
        if (STATE.lyricsSource === "auto" && !STATE.lyricsNeteaseAuto && LYR.state === "NOT FOUND") remote.push([tr("NETEASE / QQ · OFF IN AUTO · CLICK TO ALLOW"), 0, "lyr-ne-auto"]);
        if (T.handle) remote.push([tr("SEARCH & CHOOSE LYRICS…"), 0, "lyr-pick"]);
        const lines = lyrFixed() ? [...remote, ...done] : lyrOnline() ? [...file, ...remote, ...done] : [...file, ...done];
        drawAlert(gr, g, { head: [tr("SYSTEM NOTICE"), tr("LYRICS · 03")], title: tr(searching ? "SEARCHING" : "NO LYRICS"), wait: tr(searching ? "QUERYING {0}" : "AWAITING INPUT", srcName), lines,
            tone: C["fg-soft"], mark: C.fg });   // a notice, not a fault: the accent stays with WARNING
    }
}

// Inline Swiss-styled Lyrics Search & Picker overlay inside the center frame
const LYR_PICK = { open: false, focus: false, caret: true, caretTimer: 0, F: makeField(""), src: "all",
                   loading: false, picking: false, items: [], scroll: 0, maxScroll: 0, ctl: null, handle: null };
const LYR_PICK_SRCS = [["all", "ALL"], ["lrclib", "LRCLIB"], ["netease", "NETEASE"], ["qq", "QQ"]];
function focusLyricsPickField(on) {
    if (LYR_PICK.focus === !!on) return;
    LYR_PICK.focus = !!on;
    fieldFocus(LYR_PICK.focus);
    window.ClearInterval(LYR_PICK.caretTimer);
    LYR_PICK.caretTimer = 0;
    LYR_PICK.caret = true;
    if (LYR_PICK.focus) LYR_PICK.caretTimer = window.SetInterval(() => { LYR_PICK.caret = !LYR_PICK.caret; window.Repaint(); }, 530);
}
function openLyricsPicker() {
    if (!T.handle) return;
    if (LYR_PICK.ctl) LYR_PICK.ctl.cancel();
    const mt = lyricsMissingTags(T.handle);
    LYR_PICK.open = true; LYR_PICK.handle = T.handle; LYR_PICK.picking = false; LYR_PICK.scroll = 0;
    fieldSetText(LYR_PICK.F, mt.query || "");
    focusLyricsPickField(true);
    if (LYR_PICK.F.text) runLyricsPickSearch(); else { LYR_PICK.items = []; LYR_PICK.loading = false; }
    window.Repaint();
}
function closeLyricsPicker() {
    if (!LYR_PICK.open) return;
    if (LYR_PICK.ctl) { LYR_PICK.ctl.cancel(); LYR_PICK.ctl = null; }
    focusLyricsPickField(false);
    LYR_PICK.open = false; LYR_PICK.loading = false; LYR_PICK.picking = false;
    window.Repaint();
}
function runLyricsPickSearch() {
    if (LYR_PICK.ctl) { LYR_PICK.ctl.cancel(); LYR_PICK.ctl = null; }
    const q = LYR_PICK.F.text.trim();
    LYR_PICK.scroll = 0;
    if (!q) { LYR_PICK.items = []; LYR_PICK.loading = false; window.Repaint(); return; }
    LYR_PICK.loading = true; LYR_PICK.items = [];
    window.Repaint();
    LYR_PICK.ctl = lyricsManualSearch(q, LYR_PICK.src, (items, pending) => {
        if (!LYR_PICK.open) return;
        LYR_PICK.items = items;
        LYR_PICK.loading = pending;
        window.Repaint();
    });
}
function applyPickedCandidate(cand) {
    const h = T.handle;
    if (!h || !cand || LYR_PICK.picking) return;
    LYR_PICK.picking = true;
    window.Repaint();
    lyricsPickFetch(cand, data => {
        LYR_PICK.picking = false;
        if (!sameHandle(h)) return;
        if (!data || (!data.lrc && !data.plain)) { window.Repaint(); return; }
        savePickedLyrics(h, data);
        if (lyrFixed()) {
            STATE.lyricsSource = "auto";
            send("lyrics-source", "auto");
        }
        const S = trSettings();
        const L = loadPickedLyrics(h, S.community && S.target.startsWith("zh"));
        if (L) {
            T.lyrics = L; lyrIdx = -1; lyrScrollReset(); dirty.left = true;
            LYR.state = ""; trLyrics(h); clock.wake();
        }
        closeLyricsPicker();
    });
}
function drawLyricsPicker(gr, g) {
    const px = g.x0 + dp(32), pw = Math.max(dp(240), g.x1 - g.x0 - dp(64)), py = dp(80), ph = Math.max(dp(180), H - dp(24) - py);
    gr.FillSolidRect(px, py, pw, ph, C.bg);
    box(gr, px, py, pw, ph, C.fg, HAIR);
    const barH = dp(26);
    gr.FillSolidRect(px, py, pw, barH, C.fg);
    const ts = st(ST.anaL, C.bg, C.fg), hy = py + Math.round((barH - labelHeight(ST.anaL)) / 2);
    gr.FillSolidRect(px + dp(10), py + Math.round(barH / 2 - dp(2.5)), dp(5), dp(5), C.accent);
    label(gr, tr("SEARCH LYRICS"), ts, px + dp(22), hy);
    const closeW = dp(18) + labelWidth(tr("CLOSE"), ts), closeX = px + pw - closeW;
    const chov = hover && hover.id === "lyr-pick-close";
    if (chov) gr.FillSolidRect(closeX, py, closeW, barH, C.accent);
    label(gr, tr("CLOSE"), st(ST.anaL, chov ? C["on-accent"] : C.bg, chov ? C.accent : C.fg), px + pw - dp(10), hy, 2);
    hits.add("lyr-pick-close", closeX, py, closeW, barH);

    // Source tabs
    let sx = px + dp(14);
    const sy = py + barH + dp(10), sh = dp(20), sst = st(ST.tiny, 0);
    for (const [k, nm] of LYR_PICK_SRCS) {
        const lbl = tr(nm), on = LYR_PICK.src === k, sw = dp(16) + labelWidth(lbl, sst);
        const hov = hover && hover.id === "lyr-pick-src" && hover.data === k;
        if (on) gr.FillSolidRect(sx, sy, sw, sh, C.fg);
        else box(gr, sx, sy, sw, sh, hov ? C.accent : C["line-faint"], HAIR);
        label(gr, lbl, st(ST.tiny, on ? C.bg : hov ? C.fg : C["text-muted"], on ? C.fg : C.bg), sx + dp(8), sy + Math.round((sh - labelHeight(ST.tiny)) / 2));
        hits.add("lyr-pick-src", sx, sy, sw, sh, k);
        sx += sw + dp(6);
    }

    // Search input + SEARCH button
    const iy = sy + sh + dp(10), ih = dp(28), goLbl = tr("SEARCH"), goW = dp(20) + labelWidth(goLbl, st(ST.tiny, 0));
    const iw = Math.max(dp(80), pw - dp(28) - goW - dp(8)), ix = px + dp(14);
    box(gr, ix, iy, iw, ih, LYR_PICK.focus ? C.fg : C["line-faint"], HAIR);
    if (!LYR_PICK.F.text) {
        const phSt = st(ST.tiny, C["text-muted"], C.bg);
        label(gr, tr("Artist or track title…"), phSt, ix + dp(8), iy + Math.round((ih - labelHeight(ST.tiny)) / 2));
    }
    if (LYR_PICK.focus || LYR_PICK.F.text) fieldDraw(gr, LYR_PICK.F, ix + dp(8), iy, iw - dp(16), ih, fontFor(LYR_PICK.F.text || "x", 11, 400), C.fg, LYR_PICK.focus, LYR_PICK.caret);
    hits.add("lyr-pick-field", ix, iy, iw, ih);
    const gx = ix + iw + dp(8), ghov = hover && hover.id === "lyr-pick-go";
    gr.FillSolidRect(gx, iy, goW, ih, ghov ? C.accent : C.fg);
    label(gr, goLbl, st(ST.tiny, ghov ? C["on-accent"] : C.bg, ghov ? C.accent : C.fg), gx + goW / 2, iy + Math.round((ih - labelHeight(ST.tiny)) / 2), 1);
    hits.add("lyr-pick-go", gx, iy, goW, ih);

    // Optional missing-tag hint + status
    let ly = iy + ih + dp(8);
    const mt = lyricsMissingTags(T.handle);
    if (mt.any) {
        const hint = tr("Embedded tags are incomplete — edit the query above to search manually.");
        label(gr, fitLabel(hint, st(ST.tiny, C.accent), pw - dp(28)), st(ST.tiny, C.accent), px + dp(14), ly);
        ly += dp(18);
    }
    hline(gr, px + dp(14), ly, pw - dp(28));
    ly += dp(6);

    const listH = py + ph - dp(10) - ly, rowH = dp(46);
    if (LYR_PICK.picking) {
        label(gr, tr("LOADING LYRICS …"), st(ST.anaL, C.accent), px + dp(14), ly + dp(12));
        return;
    }
    if (!LYR_PICK.items.length) {
        const msg = LYR_PICK.loading ? tr("SEARCHING …") : LYR_PICK.F.text.trim() ? tr("NO RESULTS") : tr("Enter a query above and press Enter.");
        label(gr, msg, st(ST.anaL, C["text-muted"]), px + dp(14), ly + dp(12));
        return;
    }
    LYR_PICK.maxScroll = Math.max(0, LYR_PICK.items.length * rowH - listH);
    LYR_PICK.scroll = clamp(LYR_PICK.scroll, 0, LYR_PICK.maxScroll);
    const from = hits.size();
    gr.PushClip(px + HAIR, ly, pw - 2 * HAIR, Math.max(1, listH));
    LYR_PICK.items.forEach((c, idx) => {
        const ry = ly + idx * rowH - LYR_PICK.scroll;
        if (ry + rowH < ly || ry > ly + listH) return;
        const hov = hover && hover.id === "lyr-pick-item" && hover.data === idx;
        if (hov) gr.FillSolidRect(px + dp(6), ry, pw - dp(12), rowH - dp(2), withAlpha(C.fg, .06));
        const srcTag = tr(c.source), dur = c.duration > 0 ? fmtTime(c.duration) : "--:--";
        const tagW = labelWidth(srcTag, sst) + dp(12), durW = labelWidth(dur, sst) + dp(8);
        const rx = px + pw - dp(14), txMax = Math.max(dp(60), pw - dp(28) - tagW - durW - dp(16));
        text(gr, c.title || tr("UNTITLED"), 11.5, 600, C.fg, px + dp(14), ry + dp(4), txMax, dp(18));
        const sub = [c.artist, c.album, c.synced ? "" : tr("UNSYNCED")].filter(Boolean).join("  ·  ");
        text(gr, sub || "—", 9.5, 400, C["text-muted"], px + dp(14), ry + dp(23), txMax, dp(16));
        label(gr, dur, st(ST.tiny, C["text-muted"]), rx - tagW - dp(8), ry + dp(14), 2);
        const bx = rx - tagW, by = ry + dp(12), bh = dp(18);
        box(gr, bx, by, tagW, bh, hov ? C.accent : C["line-faint"], HAIR);
        label(gr, srcTag, st(ST.tiny, hov ? C.accent : C["fg-soft"]), bx + tagW / 2, by + Math.round((bh - labelHeight(ST.tiny)) / 2), 1);
        hits.add("lyr-pick-item", px + dp(6), ry, pw - dp(12), rowH - dp(2), idx);
    });
    gr.PopClip();
    hits.clipY(from, ly, ly + listH);
}

// the Swiss frame of the centre field (under the lyrics or the pop-up)
const LF_ST = { head: { size: 9, weight: 600, track: .16 }, tiny: { size: 8, weight: 500, track: .14 } };
function drawLyricsFrame(gr, g) {
    for (const [x, y] of [[g.x0 + dp(16), dp(16)], [g.x1 - dp(27), dp(16)], [g.x0 + dp(16), H - dp(27)], [g.x1 - dp(27), H - dp(27)]]) regCross(gr, x, y);
    // ■ LYRICS MONITOR · 03   [LRC · SYNCED]
    //                                                        SOURCE [AUTO | LOCAL | LRCLIB | NETEASE]
    const L = T.lyrics, playing = fb.IsPlaying && !fb.IsPaused, lx = g.x0 + dp(40), ty = dp(30);
    gr.FillSolidRect(lx, ty + dp(2), dp(5), dp(5), C.fg);
    const lw = label(gr, tr("LYRICS MONITOR  ·  03"), st(LF_ST.head, C.fg), lx + dp(15), ty - dp(2));
    const state = T.missing ? tr("FAULT") : !T.info ? tr("STANDBY") : L ? `${tr(L.source)} · ${tr(L.synced === false ? "UNSYNCED" : !L.translated ? "SYNCED" : L.translated === "netease" || L.translated === "qq" ? "TR" : "MT")}` : tr("NO LYRICS");
    const cx0 = lx + dp(15) + lw + dp(14), cw = chip(gr, state, cx0, dp(24), dp(18), L && playing ? "acc" : "inv", 8.5, C.bg);
    // The state chip opens the translation source menu (its TR / MT is that setting's doing); the lyrics source is the
    // switch below it. Both are drawn before the early return below, so they stay reachable while the panel reports
    // NO LYRICS too: that is when the source is most likely to be changed. The line / language count the row used to
    // carry sits on the status line under the lyrics now (drawLyrics).
    hits.add("lyr-trans", cx0, dp(24), cw, dp(18));
    if (hover && hover.id === "lyr-trans") box(gr, cx0, dp(24), cw, dp(18), C.accent);
    // A second line, not the head row: the four values are wider than the room left beside the chip, so on a narrow
    // window the switch and the chip would collide. At dp(46) its plate runs 42..72 — against the chip's bottom (42) and
    // just above the crop marks (dp(72)) — so the two only have to clear each other vertically.
    segToggle(gr, g.x1 - dp(40), dp(46), "SOURCE", LYR_SOURCES, STATE.lyricsSource, "lyr-source");
    if (!L || T.missing || !T.info) return;
    // crop marks around the lines
    const pitch = dp(58), bx0 = Math.round(g.cx - g.cw / 2 - dp(24)), bx1 = Math.round(g.cx + g.cw / 2 + dp(24));
    const by0 = Math.max(dp(72), Math.round(g.cy - 4.5 * pitch)), by1 = Math.min(H - dp(72), Math.round(g.cy + 5.5 * pitch + dp(26))), M = dp(18);
    for (const [x, y, sx, sy] of [[bx0, by0, 1, 1], [bx1, by0, -1, 1], [bx0, by1, 1, -1], [bx1, by1, -1, -1]]) {
        gr.FillSolidRect(sx > 0 ? x : x - M, y, M, HAIR, C["line-dim"]);
        gr.FillSolidRect(x, sy > 0 ? y : y - M, HAIR, M, C["line-dim"]);
    }
    // line index: one mark per lyric line (or per equal share of a long text), passed lines soft, the current one orange
    const lines = L.lines, cur = Math.max(0, lyricIndex(lines, fb.IsPlaying ? fb.PlaybackTime : 0));
    const avail = by1 - by0 - dp(40), n = Math.max(1, Math.min(lines.length, Math.floor(avail / dp(4))));
    const step = Math.min(dp(9), avail / n), rx = g.x1 - dp(58), ry0 = Math.round(g.cy + dp(26) - n * step / 2);
    label(gr, tr("LINE"), st(LF_ST.tiny, C["text-muted"]), rx, ry0 - dp(20));
    const curK = Math.min(n - 1, Math.floor(cur * n / lines.length));
    for (let k = 0; k < n; k++) {
        const y = Math.round(ry0 + k * step);
        gr.FillSolidRect(rx, y, dp(14), Math.max(HAIR, dp(1.5)), k === curK ? C.accent : k < curK ? C["fg-soft"] : C["line-dim"]);
    }
    // scrolled by hand (the wheel, a drag): a mark beside the rail stands at the line in the middle, so where one has
    // scrolled to stays in sight; the orange tick is still the sung line
    if (LYR_SCROLL.n || LYR_SCROLL.px) {
        const view = Math.min(lines.length - 1, Math.max(0, cur + LYR_SCROLL.n));
        const vk = Math.min(n - 1, Math.floor(view * n / lines.length)), th = Math.max(HAIR, dp(1.5));
        bullet(gr, rx - dp(9), Math.round(ry0 + vk * step - (dp(5) - th) / 2), dp(5), C.fg);
    }
}

// draws fn into a bitmap; the previous bitmap is reused when the size is the same (layers are redrawn every frame while
// a title scrambles or the hero case decrypts, and a new bitmap each time would pile up megabytes for the GC)
function renderLayer(w, h, fn, prev = null) {
    w = Math.max(1, w); h = Math.max(1, h);
    const img = prev && prev.w === w && prev.h === h ? prev.img : d2d.CreateImage(w, h), g = img.GetGraphics();
    try { fn(g, w, h); } finally { img.ReleaseGraphics(g); }
    return { img, w, h };
}

// ------------------------------------------------------------------------------------------------ left column
function drawLeft(gr, w, h) {
    gr.FillSolidRect(0, 0, w, h, C.bg);
    if (LABEL_LIVE) drawWallpaper(gr, "stage", 0, 0, w, h);
    const x = dp(24);
    let y = dp(26);
    gr.FillSolidRect(x, y + dp(2.5), dp(22), dp(6), C.fg);
    label(gr, tr("LYRICS SECTION · PLAYBACK"), st(ST.sbar, C.fg), x + dp(34), y);
    y += dp(29);
    const I = T.info, playing = fb.IsPlaying;
    const rows = [
        [tr("SPECTRUM"), tr("48 BANDS / LIVE")],
        [tr("PEAK"), playing ? fmtDb(AUDIO.peakDb) : "—"],
        [tr("RMS"), playing ? fmtDb(AUDIO.rmsDb) : "—"],
        [tr("STEREO"), playing ? tr("{0} CORR", AUDIO.corr.toFixed(2)) : "—"],
        [tr("RATE"), I && I.rate ? `${+(I.rate / 1000).toFixed(1)} KHZ${I.bits ? " / " + I.bits + " BIT" : ""}` : "—"],
        [tr("SESSION"), fmtTime((Date.now() - T.session0) / 1000).padStart(8, "00:")],
    ];
    for (const [k, v] of rows) {
        label(gr, k, st(ST.key, C["text-muted"]), x, y + dp(1));
        label(gr, v, st(ST.val, C.fg), x + dp(96), y);
        y += dp(18);
    }
    // analysis log
    y += dp(18);
    const tw = labelWidth(tr("ANALYSIS LOG"), st(ST.tag, 0)) + dp(12), th = dp(13);
    gr.FillSolidRect(x, y, tw, th, C.fg);
    label(gr, tr("ANALYSIS LOG"), st(ST.tag, C.bg, C.fg), x + dp(6), y + Math.round((th - labelHeight(ST.tag)) / 2));
    y += th + dp(10);
    const bw = w - dp(48), lines = analysisLines(), bh = dp(12 + 10 + 10) + HAIR + lines.length * dp(18) + dp(12);
    box(gr, x, y, bw, bh, C["line-faint"]);
    const fault = T.missing;
    label(gr, tr("ANALYSIS"), st(ST.anaH, C.fg), x + dp(14), y + dp(12));
    label(gr, tr(fault ? "FAULT" : fb.IsPlaying ? (fb.IsPaused ? "PAUSED" : "ACTIVE") : "STANDBY"), st(ST.anaH, fault || fb.IsPlaying ? C.accent : C["text-muted"]), x + bw - dp(14), y + dp(12), 2);
    hline(gr, x + dp(14), y + dp(32), bw - dp(28));
    let ly = y + dp(32) + HAIR + dp(10);
    lines.forEach(([text, on], i) => {
        const last = i === lines.length - 1;
        label(gr, fitLabel(text, st(ST.anaL, 0), bw - dp(60)), st(ST.anaL, C["fg-soft"]), x + dp(14), ly + dp(4));
        const s = dp(6), sx = x + bw - dp(14) - s, sy = ly + dp(5);
        if (last && on) gr.FillSolidRect(sx, sy, s, s, C.accent); else box(gr, sx, sy, s, s, C["fg-soft"]);
        ly += dp(18);
    });
    // the live spectrum takes the rest of the column, down to where the card ends (drawn every frame by drawSpectrumBox)
    const sy = y + bh + dp(22);
    LEFT_SPEC = { x, y: sy, w: bw, h: h - dp(24) - sy };
}

// A character pack's spectrum dog (pack.json "specDog": { img: "dogs/dog1-%d.png", sizes: [...] }): in place of the
// bars, the pack's dog dancing to the music, one new pose on every beat: a lean either way by a random angle, now and
// then a turn to face the other way (its width passes through nothing, so it turns round rather than snapping), and a
// new spot in the box; the loudness bounces it. Springs carry it from pose to pose.
// The beat: onsets from the spectral flux (how much the 48 bands rose since the last frame) over an adaptive threshold
// (its running mean + 1.4 deviations, so quiet passages still have onsets), the beat's period from the gaps between
// onsets (folded into .33 - .9 s, eased), and a beat grid kept by it: an onset near the next expected beat lands it (and
// pulls the grid onto it), and when none comes the grid beats on its own, so the dog keeps time through sustained
// passages instead of dancing in bursts and then freezing. While nothing plays (or with Reduce motion) it settles.
const SDOG = { img: null, key: "", last: 0, t: 0, lvl: 0, prev: new Float32Array(48),
               fm: 0, fv: .0004, lastOn: 0, period: .5, next: 0, posed: 0,
               spin: null, spinAt: 0,   // a spin in progress { t0, dur, turns, dir }, and when the last one ended
               r: 0, rv: 0, rt: 0, f: 1, fv2: 0, ft: 1, x: 0, xv: 0, xt: 0, y: 0, yv: 0, yt: 0 };
const SDOG_M = new Float32Array(6);
function specDogImg(px) {
    const part = packPart("specDog");
    if (!part || typeof part !== "object" || typeof part.img !== "string") return null;
    const sizes = (Array.isArray(part.sizes) ? part.sizes : [256]).map(Number).filter(v => v > 0 && v <= 4096).sort((a, b) => a - b);
    if (!sizes.length) return null;
    const size = sizes.find(v => v >= px) || sizes[sizes.length - 1], key = STATE.pack + "|" + size;
    if (SDOG.key !== key) {
        SDOG.key = key; SDOG.img = null;
        const f = packFile(part.img.replace("%d", size));
        if (f) try { SDOG.img = d2d.Image(f); } catch (e) { SDOG.img = null; }
    }
    return SDOG.img;
}
// a new pose, `k` (0 - 1) how strong the beat was
// Now and then a beat sets off a SPIN instead: round and round (1 - 3 whole turns, either way) while it keeps hopping
// on the beat, about two beats a turn, easing in and out; it ends where it started, so the lean carries on unbroken.
// Never twice within 6 s; a strong beat makes it likelier.
function specDogPose(k) {
    const now = performance.now() / 1000;
    SDOG.posed = now;
    if (!SDOG.spin && now - SDOG.spinAt > 6 && Math.random() < .05 + .07 * k) {
        const turns = 1 + Math.floor(Math.random() * 3);
        SDOG.spin = { t0: now, dur: turns * 2 * SDOG.period, turns, dir: Math.random() < .5 ? -1 : 1 };
    }
    const r = Math.random;
    SDOG.rt = SDOG.spin ? 0 : (r() < .5 ? -1 : 1) * (.08 + (.18 + .3 * r()) * k);   // (spinning: upright under the spin)
    if (r() < .22) SDOG.ft = -SDOG.ft;
    SDOG.xt = clamp(SDOG.xt * .3 + (r() * 2 - 1) * .2 * (.5 + .5 * k), -.2, .2);
    SDOG.yt = clamp((r() * 2 - 1) * .12 * (.5 + .5 * k), -.12, .12);
}
// one step: the beat tracker, then the springs (w: stiffness, z: damping; settled within about a beat, no rattle)
function specDogStep(live) {
    const now = performance.now() / 1000, dt = clamp(now - (SDOG.last || now), 0, .1);
    SDOG.last = now;
    const go = live && !REDUCE_MOTION;
    let level = 0, flux = 0;
    for (let i = 0; i < 48; i++) {
        const v = go ? clamp(AUDIO.bands[i] || 0, 0, 1) : 0;
        level += v; flux += Math.max(0, v - SDOG.prev[i]); SDOG.prev[i] = v;
    }
    level /= 48; flux /= 48;
    SDOG.lvl += (level - SDOG.lvl) * (1 - Math.exp(-dt * 12));
    if (go && dt > 0) {
        SDOG.t += dt;
        // the flux's running mean and spread (about 1.5 s): an onset stands out of them
        const a = 1 - Math.exp(-dt / 1.5), d = flux - SDOG.fm;
        SDOG.fm += a * d; SDOG.fv += a * (d * d - SDOG.fv);
        const sd = Math.sqrt(Math.max(SDOG.fv, 1e-8)), onset = flux > SDOG.fm + 1.4 * sd && flux > .004 && now - SDOG.lastOn > .2;
        if (onset) {
            // the period from the gap since the last onset, folded into one beat
            let gap = now - SDOG.lastOn;
            if (SDOG.lastOn && gap < 2.5) {
                while (gap < .33) gap *= 2;
                while (gap > .9) gap /= 2;
                SDOG.period += (gap - SDOG.period) * .2;
            }
            SDOG.lastOn = now;
        }
        const strength = clamp((flux - SDOG.fm) / (4 * sd + 1e-6), 0, 1);
        if (!SDOG.next || SDOG.next < now - SDOG.period) SDOG.next = now;   // (started, or long lost: beat now)
        if (onset && Math.abs(now - SDOG.next) < SDOG.period * .3) {
            // the expected beat, landed by an onset: it pulls the grid onto it
            specDogPose(.45 + .55 * strength);
            SDOG.next = now + SDOG.period;
        } else if (onset && now < SDOG.next - SDOG.period * .3 && strength > .7 && now - SDOG.posed > SDOG.period * .5) {
            // a strong off-beat accent: a pose as well, the grid kept
            specDogPose(strength);
        } else if (now >= SDOG.next + SDOG.period * .12) {
            // no onset at the beat: the grid beats on its own, a little smaller
            specDogPose(.35);
            SDOG.next += SDOG.period;
        }
    } else { SDOG.rt = 0; SDOG.xt = 0; SDOG.yt = 0; SDOG.next = 0; }
    if (SDOG.spin && (!go || now - SDOG.spin.t0 >= SDOG.spin.dur)) { SDOG.spin = null; SDOG.spinAt = now; }
    const spring = (p, v, t, w, z) => { v += ((t - p) * w * w - 2 * z * w * v) * dt; return [p + v * dt, v]; };
    [SDOG.r, SDOG.rv] = spring(SDOG.r, SDOG.rv, SDOG.rt, 10, .62);
    [SDOG.f, SDOG.fv2] = spring(SDOG.f, SDOG.fv2, SDOG.ft, 12, .85);
    [SDOG.x, SDOG.xv] = spring(SDOG.x, SDOG.xv, SDOG.xt, 8, .7);
    [SDOG.y, SDOG.yv] = spring(SDOG.y, SDOG.yv, SDOG.yt, 9, .65);
    for (const k of ["r", "rv", "f", "fv2", "x", "xv", "y", "yv", "lvl", "t", "fm", "fv", "period"]) if (!isFinite(SDOG[k])) SDOG[k] = k === "f" ? 1 : k === "period" ? .5 : k === "fv" ? .0004 : 0;
    SDOG.period = clamp(SDOG.period, .33, .9);
}
// the dog in the box (x, y, w, h); false when the pack has none
function drawSpecDog(gr, x, y, w, h, live) {
    if (!STATE.pack) return false;
    const size = Math.min(w, h) * .62, img = specDogImg(size * 1.2);
    if (!img) return false;
    specDogStep(live);
    const sway = live && !REDUCE_MOTION ? Math.sin(SDOG.t * 2.3) * .05 : 0;
    // a hop per beat: up as the beat lands, down by the next one
    const ph = live && SDOG.next ? clamp(1 - (SDOG.next - performance.now() / 1000) / SDOG.period, 0, 1) : 1;
    const bounce = SDOG.lvl * .16, hop = Math.sin(Math.PI * Math.min(1, ph * 1.6)) * (.25 + SDOG.lvl) * size * .1;
    const cx = x + w / 2 + SDOG.x * w, cy = y + h / 2 + SDOG.y * h - hop;
    let spin = 0;
    if (SDOG.spin) {
        const u = clamp((performance.now() / 1000 - SDOG.spin.t0) / SDOG.spin.dur, 0, 1), e = u < .5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u);
        spin = SDOG.spin.dir * SDOG.spin.turns * TAU * e;
    }
    const a = SDOG.r + sway + spin, c = Math.cos(a), sn = Math.sin(a), fx = SDOG.f * (1 + bounce * .5), sy = 1 + bounce;
    const dh = size * img.Height / Math.max(1, img.Width);
    SDOG_M[0] = c * fx; SDOG_M[1] = sn * fx; SDOG_M[2] = -sn * sy; SDOG_M[3] = c * sy; SDOG_M[4] = cx; SDOG_M[5] = cy;
    gr.PushClip(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    gr.SetTransform(SDOG_M);
    gr.DrawImage(img, -size / 2, -dh / 2, size, dh, 0, 0, img.Width, img.Height);
    gr.ResetTransform();
    gr.PopClip();
    return true;
}

// SPECTRUM: the 48 live bands as bars, the loudest in orange; a flat line while nothing plays. Hidden when the
// column has no room for it. (A character pack with a spectrum dog: the dog dancing instead, drawSpecDog.)
function drawSpectrumBox(gr) {
    const R = LEFT_SPEC;
    specRect = null;
    if (!R || R.h < dp(110)) return;
    const th = dp(13), ts = st(ST.tag, C.bg, C.fg), tw = labelWidth(tr("SPECTRUM"), ts) + dp(12);
    gr.FillSolidRect(R.x, R.y, tw, th, C.fg);
    label(gr, tr("SPECTRUM"), ts, R.x + dp(6), R.y + Math.round((th - labelHeight(ST.tag)) / 2));
    const by = R.y + th + dp(10), bh = R.h - th - dp(10), padX = dp(14);
    box(gr, R.x, by, R.w, bh, C["line-faint"]);
    if (!LABEL_LIVE) gr.FillSolidRect(R.x + 1, by + 1, R.w - 2, bh - 2, C.bg);
    const n = 48, gw = (R.w - 2 * padX) / n, top = by + dp(16), base = by + bh - dp(30), live = fb.IsPlaying;
    if (drawSpecDog(gr, R.x + 1, by + 1, R.w - 2, bh - 2, live && !fb.IsPaused)) { specRect = [R.x, by, R.w, bh]; return; }
    for (let i = 0; i < n; i++) {
        const v = live ? clamp(AUDIO.bands[i] || 0, 0, 1) : 0, hb = Math.max(HAIR, Math.round((base - top) * v));
        gr.FillSolidRect(Math.round(R.x + padX + i * gw), base - hb, Math.max(1, Math.round(gw * .55)), hb, v > .78 ? C.accent : withAlpha(C.fg, .3 + .6 * v));
    }
    gr.FillSolidRect(R.x + padX, base + dp(4), R.w - 2 * padX, HAIR, C["line-dim"]);
    label(gr, "20 HZ", st(ST.key, C["text-muted"]), R.x + padX, base + dp(10));
    label(gr, "20 KHZ", st(ST.key, C["text-muted"]), R.x + R.w - padX, base + dp(10), 2);
    specRect = [R.x, by, R.w, bh];
}

function analysisLines() {
    const I = T.info;
    if (!I) return [["DECODE · —", false], ["REPLAYGAIN · —", false], ["LYRICS · —", false], ["OUTPUT · —", false], ["NEXT · —", false]];
    const res = I.bits && I.rate ? ` ${I.bits}/${+(I.rate / 1000).toFixed(1)}` : I.bitrate ? ` ${I.bitrate} KBPS` : "";
    const L = T.lyrics;
    return [
        [`${tr("DECODE")} · ${I.codec.toUpperCase()}${res}`, true],
        [`${tr("REPLAYGAIN")} · ${I.gain ? tr("TRACK") + " " + I.gain.toUpperCase().replace("-", "−") : tr("NONE")}`, true],
        [`${tr("LYRICS")} · ${L ? `${tr(L.source)} · ${tr(L.langs > 1 ? "{0} LANGUAGES" : "{0} LANGUAGE", L.langs)}` : tr("NONE")}`, true],
        [tr("OUTPUT · {0} CH · VOLUME {1}", I.ch || 2, fb.Volume <= -100 ? tr("MUTED") : fmtDb(fb.Volume)), true],
        [`${tr("NEXT")} · ${T.next}`, true],
    ];
}

// ------------------------------------------------------------------------------------------------------ lyrics
// A lyric line in the column: on one line, shrunk (by `step`) down to `min` dp if need be; still too wide, it wraps onto
// up to `most` lines, shrinking further down to `floor` if it needs more (the last line ends in … when even that is not
// enough). { lines, f, lh }
function lyricFit(gr, text, size, min, step, weight, w, most = 2, floor = min) {
    let f = fontFor(text, size, weight);
    while (size > min && gr.CalcTextWidth(text, f) > w) f = fontFor(text, size = Math.max(min, size - step), weight);
    if (gr.CalcTextWidth(text, f) <= w) return { lines: [text], f, lh: Math.ceil(f.Height) };
    let lines = wrapLines(gr, text, f, w);
    while (lines.length > most && size > floor) { f = fontFor(text, size = Math.max(floor, size - step), weight); lines = wrapLines(gr, text, f, w); }
    if (lines.length > most) lines = [...lines.slice(0, most - 1), lines.slice(most - 1).join(isCJK(text) ? "" : " ")];
    return { lines, f, lh: Math.ceil(f.Height) };
}
// the lines `text` wraps into; none starts with closing punctuation (it stays at the end of the line before)
function wrapLines(gr, text, f, w) {
    const out = gr.EstimateLineWrap(text, f, w).filter((_, j) => j % 2 === 0);
    for (let j = 1; j < out.length; j++) {
        const m = out[j].match(/^[，。、！？：；）」』,.!?:;)]+/);
        if (m) { out[j - 1] += m[0]; out[j] = out[j].slice(m[0].length).trimStart(); }
    }
    return out.filter(Boolean);
}
function drawFit(gr, fit, colour, x, cy, w) {
    const n = fit.lines.length, y0 = Math.round(cy - n * fit.lh / 2);
    // only the last line may end in … (a line before it keeps the punctuation it was given, hanging at the edge)
    fit.lines.forEach((t, j) => gr.DrawText(t, fit.f, colour, x - dp(8), y0 + j * fit.lh, w + dp(16), fit.lh, j === n - 1 ? DT_CENTER_SINGLE | DT_ELLIPSIS : DT_CENTER_SINGLE));
}

// the current line large in the middle with its translation under it; earlier lines above and later ones below, fading
// with distance; the block slides up by one line when the next line starts
function drawLyrics(gr, g) {
    const L = T.lyrics.lines, el = fb.IsPlaying ? fb.PlaybackTime : 0, pitch = dp(58), synced = lyrSynced();
    const sung = Math.max(0, lyricIndex(L, el));
    // while the lines are held, the middle line stays the one under the pointer when the song moves on
    if (LYR_SCROLL.drag && LYR_SCROLL.drag.moved && LYR_SCROLL.drag.sung !== sung) { LYR_SCROLL.n -= sung - LYR_SCROLL.drag.sung; LYR_SCROLL.drag.sung = sung; }
    LYR_SCROLL.n = clamp(LYR_SCROLL.n, -sung, L.length - 1 - sung);
    // unsynced lyrics: the middle line is just where the wheel or the drag left them (no sung line, karaoke rule, time)
    const i = sung + LYR_SCROLL.n, scrolled = synced && LYR_SCROLL.n !== 0;
    if (i !== lyrIdx) {
        if (!LYR_SCROLL.drag && lyrIdx >= 0 && !REDUCE_MOTION && Math.abs(i - lyrIdx) <= 6) { lyrOff.x += pitch * (i - lyrIdx); clock.wake(); }
        lyrIdx = i;
    }
    const o = lyrOff.x + LYR_SCROLL.px, cx = g.cx, cy = g.cy, cur = L[i], hasTr = !!(cur && cur.a && cur.b), left = cx - g.cw / 2;
    // under the current line: its romanization (as written, lib/roman.js), then its translation (in capitals)
    const hasRo = !!(STATE.lyricsRoma && cur && cur.a && cur.r), subs = hasRo + hasTr;
    // the current line on two lines pushes the ones after it down
    const curFit = cur ? lyricFit(gr, cur.a || cur.b, 30, 22, 2, 700, g.cw, 3, 18) : null, extra = curFit ? (curFit.lines.length - 1) * curFit.lh : 0;
    lyrBar = null;
    // under the LYRICS MONITOR head and its SOURCE switch (whose plate ends at 72 dp); on a short window the lines that
    // come near the edges fade out there, and a row can be hit only where it shows
    const top = dp(76), bot = H - dp(70);
    gr.PushClip(g.x0 + HAIR, top, g.x1 - g.x0 - HAIR, bot - top);
    // (the block is ten lines; held or gliding between two of them, the ones sliding in at an edge are drawn too)
    const ext = Math.min(8, Math.ceil(Math.abs(o) / pitch));
    for (let k = -4 - (o > 0 ? ext : 0); k <= 5 + (o < 0 ? ext : 0); k++) {
        const line = L[i + k];
        if (!line) continue;
        const off = k * pitch + (k > 0 ? dp(8 + 26 * subs) + extra : 0), y = cy + off + o, a = line.a || line.b;
        const edge = k === 0 ? 1 : clamp((Math.min(y - top, bot - y) - dp(12)) / dp(22), 0, 1);
        if (!edge) continue;
        const hy0 = Math.max(top, Math.round(y - pitch / 2)), hy1 = Math.min(bot - dp(20), Math.round(y + pitch / 2));
        if (hy1 > hy0) hits.add("lyric", left, hy0, g.cw, hy1 - hy0, i + k);   // a whole row each
        // the sung line, when scrolled away from the middle: an orange mark to its left
        if (scrolled && i + k === sung && k !== 0) {
            const tw = Math.min(g.cw, gr.CalcTextWidth(a, fontFor(a, 17, 500)));
            gr.FillSolidRect(Math.round(cx - tw / 2 - dp(22)), Math.round(y - dp(3)), dp(6), dp(6), C.accent);
        }
        if (k === 0) {
            // the line shrinks (down to 22 dp) when it is wider than the column, then wraps onto a second line
            const fa = curFit.f;
            drawFit(gr, curFit, scrolled ? C["fg-soft"] : C.fg, left, y - dp(1) + extra / 2, g.cw);
            if (hasRo) text(gr, line.r, 13, 400, C["fg-soft"], left, y + dp(22) + extra, g.cw, dp(22), 1);
            if (hasTr) text(gr, line.b.toUpperCase(), 13, 500, C["fg-soft"], left, y + dp(22 + 22 * hasRo) + extra, g.cw, dp(22), 1);
            const wa = Math.min(g.cw, Math.max(...curFit.lines.map(t => gr.CalcTextWidth(t, fa))));
            if (!synced) continue;
            // karaoke rule under the line (and its translation): a hairline, filled in orange through the line's time
            const wb = hasTr ? gr.CalcTextWidth(line.b.toUpperCase(), fontFor(line.b, 13, 500)) : 0, wr = hasRo ? gr.CalcTextWidth(line.r, fontFor(line.r, 13, 400)) : 0;
            const rw = Math.min(g.cw - dp(40), Math.max(wa, wb, wr)), ry = Math.round(y + dp(30 + 22 * subs) + extra);
            const next = L[i + 1] ? L[i + 1].t : line.t + 8, prog = clamp((el - line.t) / Math.max(.1, next - line.t), 0, 1);
            gr.FillSolidRect(cx - rw / 2, ry, rw, HAIR, C.hair);
            if (!scrolled) {
                gr.FillSolidRect(cx - rw / 2, ry - dp(1), rw * prog, dp(3), C.accent);
                lyrBar = [Math.floor(cx - rw / 2) - 1, Math.floor(ry - dp(2)), Math.ceil(rw) + 2, Math.ceil(dp(5)) + 1];
            }
            // the line's time stamp and marker to its left, when there is room for them in the column
            if (cx - wa / 2 - dp(40) > g.x0 + dp(8)) gr.FillSolidRect(cx - wa / 2 - dp(40), y - dp(3), dp(6), dp(6), scrolled ? C["text-muted"] : C.accent);
            if (cx - wa / 2 - dp(170) > g.x0 + dp(8))
                gr.DrawText(`${fmtTime(line.t)}.${pad(Math.floor(line.t % 1 * 100), 2)}`, font(9, 500), C["text-muted"], cx - wa / 2 - dp(170), y - dp(9), dp(118), dp(16), DT_RIGHT_SINGLE);
        } else {
            const d = Math.abs(off + o) / pitch;
            drawFit(gr, lyricFit(gr, a, k < 0 ? 17 : 18, 14, 1, 500, g.cw, 2, 12), withAlpha(k < 0 ? C["text-muted"] : C["fg-soft"], clamp(1.05 - d * .19, .1, .85) * edge), left, y, g.cw);
        }
    }
    gr.PopClip();
    const trNote = TR.state ? `  ·  ${tr(TR_STATE_TEXT[TR.state] || TR.state)}` : T.lyrics.translated ? `  ·  ${tr("TRANSLATED")} · ${tr(T.lyrics.translated.toUpperCase())}` : "";
    const where = scrolled ? `  ·  ${tr("CLICK A LINE TO PLAY FROM IT")}` : "", plainNote = synced ? "" : `  ·  ${tr("UNSYNCED")}`;
    // the line count is already in "LINE {0} OF {1}", so only how many languages the text carries is added (it moved
    // here from the LYRICS MONITOR row, which needed the room for the source switch)
    // a single language is "1 LANGUAGE", as the Signal view's read-out already puts it
    const langNote = `  ·  ${tr(T.lyrics.langs > 1 ? "{0} LANGUAGES" : "{0} LANGUAGE", T.lyrics.langs)}`;
    label(gr, `${tr("LYRICS")} / ${tr(T.lyrics.source)}  ·  ${tr("LINE {0} OF {1}", pad(i + 1, 2), pad(L.length, 2))}${langNote}${scrolled ? where : plainNote + trNote}`, st(ST.key, C["text-muted"]), cx, H - dp(46), 1);
}

// a warning pop-up: a framed window with a filled title strip and a hatched drop shadow; inside, the triangle, the title
// in an outlined bar, a checklist and a last line that waits with cycling dots. `a`: { head: [left, right], title,
// lines: [[text, marked]], wait, tone, mark }. The dots need repaints, so the clock keeps ticking while one is shown.
// tone: the window's colour (the accent unless given); mark: the marked lines' and the switches' (the tone unless given)
function drawAlert(gr, g, a) {
    const tone = a.tone || C.accent, mark = a.mark || tone, pad = dp(28), w = Math.min(dp(440), g.cw - 2 * pad), cx = g.cx, x = Math.round(cx - w / 2);
    const headH = dp(24), barH = dp(58), lh = dp(24), t2 = Math.max(HAIR, dp(1.5));
    // It keeps clear of the head row and the SOURCE switch under it (down to dp(72)), which is what a NO LYRICS notice
    // sends one to: in a low view the window gives up its triangle first, then sits right under the switch instead of
    // in the middle.
    const top = dp(80), rest = headH + pad + barH + dp(22) + a.lines.length * lh + dp(14) + lh + dp(22);
    const triH = rest + dp(52) <= H - top - dp(12) ? dp(34) : 0, triGap = triH ? dp(18) : 0;
    const fx = x - pad, fw = w + 2 * pad, fh = rest + triH + triGap, fy = Math.max(top, Math.round(g.cy - fh / 2));
    // hatched shadow down and to the right, then the window
    const off = dp(8);
    gr.PushClip(fx + off, fy + off, fw, fh);
    for (let d = -fh; d < fw; d += dp(6)) gr.DrawLine(fx + off + d, fy + off + fh, fx + off + d + fh, fy + off, HAIR, withAlpha(tone, .35));
    gr.PopClip();
    gr.FillSolidRect(fx, fy, fw, fh, C.bg);
    box(gr, fx, fy, fw, fh, tone, t2);
    // title strip
    gr.FillSolidRect(fx, fy, fw, headH, tone);
    const hs = st(ST.anaL, C.bg, tone), hy = fy + Math.round((headH - labelHeight(ST.anaL)) / 2);
    gr.FillSolidRect(fx + dp(10), fy + Math.round(headH / 2 - dp(2.5)), dp(5), dp(5), C.bg);
    label(gr, a.head[0], hs, fx + dp(22), hy);
    label(gr, a.head[1], hs, fx + fw - dp(10), hy, 2);
    // triangle with "!"
    const ty = fy + headH + pad, tw = dp(19);
    if (triH) {
        gr.DrawPolygon(tone, dp(2), [cx, ty, cx + tw, ty + triH, cx - tw, ty + triH]);
        gr.FillSolidRect(Math.round(cx - dp(1)), ty + dp(11), dp(2), dp(12), tone);
        gr.FillSolidRect(Math.round(cx - dp(1)), ty + dp(26), dp(2), dp(3), tone);
    }
    // the title in an outlined bar
    const by = ty + triH + triGap;
    box(gr, x, by, w, barH, tone, t2);
    box(gr, x + dp(5), by + dp(5), w - dp(10), barH - dp(10), withAlpha(tone, .45), HAIR);
    const ts = { size: 26, weight: 300, track: .32, colour: tone, bg: C.bg };
    label(gr, a.title, ts, cx, by + Math.round((barH - labelHeight(ts)) / 2), 1);
    // checklist
    let ly = by + barH + dp(22);
    for (const [text, marked, id] of a.lines) {
        // a line with an id is a switch: it answers a click and lights up under the pointer
        const lit = id && hover && hover.id === id, col = marked || lit ? mark : C["fg-soft"], s = dp(7), sx = x + w - dp(4) - s;
        if (id) hits.add(id, x, ly, w, lh);
        if (lit) box(gr, x - dp(4), ly, w + dp(8), lh, mark);
        label(gr, fitLabel(text, st(ST.anaL, col), sx - dp(8) - x - dp(4)), st(ST.anaL, col), x + dp(4), ly + Math.round((lh - labelHeight(ST.anaL)) / 2));
        if (marked) gr.FillSolidRect(sx, ly + Math.round((lh - s) / 2), s, s, mark); else box(gr, sx, ly + Math.round((lh - s) / 2), s, s, C["fg-soft"]);
        ly += lh;
    }
    // waiting: a dashed rule, then the last line with dots that fill in one by one and a blinking block
    ly += dp(6);
    for (let dx = 0; dx < w; dx += dp(6)) gr.FillSolidRect(x + dx, ly, Math.min(dp(3), w - dx), HAIR, withAlpha(tone, .5));
    ly += dp(8);
    // (Reduce motion: three dots and the block, still)
    const now = performance.now(), n = REDUCE_MOTION ? 3 : Math.floor(now / 380) % 4, wy = ly + Math.round((lh - labelHeight(ST.anaL)) / 2);
    const ww = label(gr, a.wait, st(ST.anaL, tone), x + dp(4), wy);
    const dw = labelWidth(".", st(ST.anaL, 0)) + dp(3);
    for (let k = 0; k < 3; k++) if (k < n) label(gr, ".", st(ST.anaL, tone), x + dp(4) + ww + dp(3) + k * dw, wy);
    if (REDUCE_MOTION || Math.floor(now / 530) % 2 === 0) gr.FillSolidRect(x + w - dp(11), ly + Math.round(lh / 2 - dp(5)), dp(7), dp(10), tone);
    alertShown = !REDUCE_MOTION;
}

// ------------------------------------------------------------------------------------------------ lyrics by hand
// Scrolling the lyrics: the wheel (on_mouse_wheel) and a drag that holds the lines under the pointer, as on a touch
// screen. A drag adds pixels to `px` and, past half a line, the next line becomes the middle one (`n`), so the block
// stays under the pointer; the first and the last line hold. Let go and it settles on the nearest line, gliding a line
// or two on when the pointer was still moving; five seconds later it goes back to the sung line (synced lyrics).
function lyrScrollReset() { LYR_SCROLL.n = 0; LYR_SCROLL.px = 0; LYR_SCROLL.drag = null; lyrOff.x = lyrOff.v = 0; }
function lyrScrollFit(len, sung) {
    const S = LYR_SCROLL, pitch = dp(58), lo = -sung, hi = len - 1 - sung;
    while (S.px > pitch / 2 && S.n > lo) { S.px -= pitch; S.n -= 1; }
    while (S.px < -pitch / 2 && S.n < hi) { S.px += pitch; S.n += 1; }
    S.n = clamp(S.n, lo, hi);
    if (S.n === lo && S.px > 0) S.px = 0;
    if (S.n === hi && S.px < 0) S.px = 0;
}
const inLyricsBox = (x, y) => { const g = lyricsGeom(); return x >= g.x0 && x <= g.x1 && y >= dp(76) && y <= H - dp(70); };
const lyrSung = L => Math.max(0, lyricIndex(L, fb.IsPlaying ? fb.PlaybackTime : 0));
function lyrDragStart(y) { LYR_SCROLL.drag = { y0: y, y, t: performance.now(), v: 0, moved: false, sung: 0 }; }
// true while the drag lives; a press that has not moved yet only waits for the click on the line it began on
function lyrDragMove(y) {
    const d = LYR_SCROLL.drag, L = T.lyrics && T.lyrics.lines;
    if (!d) return false;
    if (!L) { LYR_SCROLL.drag = null; LYR_SCROLL.px = 0; return false; }
    const now = performance.now();
    let first = false;
    if (!d.moved) {
        if (Math.abs(y - d.y0) < dp(4)) return true;
        // a slide in progress (a line just changed) is taken into the drag, so the lines stay where they show
        d.moved = true; first = true; hover = null;
        LYR_SCROLL.px += lyrOff.x; lyrOff.x = lyrOff.v = 0;
        d.y = d.y0;
    }
    const dt = Math.max(1, now - d.t), dy = y - d.y, sung = lyrSung(L);
    if (!first) d.v = d.v * .6 + (dy / dt) * .4;   // px per ms, smoothed
    d.y = y; d.t = now; d.sung = sung;
    LYR_SCROLL.px += dy;
    lyrScrollFit(L.length, sung);
    LYR_SCROLL.until = now + LYR_BACK_MS;
    clock.wake(); window.Repaint();
    return true;
}
// button up: true when the press was a drag (so it is not a click on a line); a press that never moved leaves the click
function lyrDragEnd() {
    const d = LYR_SCROLL.drag;
    if (!d) return false;
    LYR_SCROLL.drag = null;
    if (!d.moved) { LYR_SCROLL.px = 0; return false; }
    const now = performance.now(), pitch = dp(58), L = T.lyrics && T.lyrics.lines;
    LYR_SCROLL.until = now + LYR_BACK_MS;
    let f = 0;
    if (L) {
        // a flick carries on: one line on from 9 lines/s of pointer speed, two from 20, none once the pointer stopped
        const lps = d.v * 1000 / pitch;
        f = REDUCE_MOTION || now - d.t > 90 ? 0 : lps >= 20 ? 2 : lps >= 9 ? 1 : lps <= -20 ? -2 : lps <= -9 ? -1 : 0;
        const sung = lyrSung(L), from = LYR_SCROLL.n;
        LYR_SCROLL.n = clamp(from - f, -sung, L.length - 1 - sung);
        f = from - LYR_SCROLL.n;   // the lines actually moved (the ends hold)
        lyrIdx = sung + LYR_SCROLL.n;   // the middle is already there: the slide below is not a line change
    }
    // the block glides on by those lines and settles the rest of the pixel offset: the spring takes lyrOff.x to 0
    lyrOff.x = REDUCE_MOTION || !L ? 0 : LYR_SCROLL.px - f * pitch; lyrOff.v = 0;
    LYR_SCROLL.px = 0;
    clock.wake(); window.Repaint();
    return true;
}

// ------------------------------------------------------------------------------------------------------- mouse
function on_mouse_lbtn_down(x, y, mask) {
    if (STATE.mini) { miniDown(x, y); return; }
    if ((STATE.view === "lyrics" || STATE.view === "archive") && sideDragStart(x)) return;
    const a = hits.at(x, y);
    if (STATE.view === "lyrics" && LYR_PICK.open && a && a.id === "lyr-pick-field") {
        focusLyricsPickField(true);
        fieldDown(LYR_PICK.F, x, !!(mask & 4));
        LYR_PICK.caret = true;
        window.Repaint();
        return;
    }
    if (LYR_PICK.focus && (!a || a.id !== "lyr-pick-field")) { focusLyricsPickField(false); window.Repaint(); }
    // the lyrics held: a drag scrolls them (a press that does not move is still the click on the line, in lbtn_up)
    if (STATE.view === "lyrics" && !LYR_PICK.open && T.lyrics && ((a && a.id === "lyric") || (!a && inLyricsBox(x, y)))) { lyrDragStart(y); return; }
    // a press on a control: no double-click on a case can follow from an earlier click (archiveDoubleClick)
    if (a && STATE.view === "archive") AR.lastClick = null;
    if (STATE.view === "style") styleDown(x, a, mask, y);
    if (STATE.view === "archive" && AR.layout === "grid" && a && a.id === "grid-bar") gridBarDown(y, a);
    if (STATE.view === "archive" && AR.layout !== "grid" && a && a.id === "ar-ruler") rulerDown(x);
    if (STATE.view === "archive" && a && a.id === "art-bar") artBarDown(y, a);
    if (STATE.view === "online" && a && a.id === "onl-bar") onlBarDown(y, a);
}
function on_mouse_move(x, y, mask) {
    if (STATE.mini) { miniMouseMove(x, mask, hits.at(x, y), y); return; }
    if (STATE.view === "lyrics" && LYR_PICK.open && LYR_PICK.F.drag) {
        if (mask & 1) { fieldDrag(LYR_PICK.F, x); LYR_PICK.caret = true; window.Repaint(); } else fieldUp(LYR_PICK.F);
        window.SetCursor(32513);
        return;
    }
    // (a drag whose button went up outside the panel ends at the next move)
    if (LYR_SCROLL.drag) {
        if (STATE.view === "lyrics" && (mask & 0x0001)) { lyrDragMove(y); window.SetCursor(32645); } else lyrDragEnd();
        return;
    }
    if (GRID.drag) { if (mask & 0x0001) gridBarMove(y); else gridBarUp(); return; }
    if (AR.rulerDrag) { if (mask & 0x0001) rulerMove(x); else rulerUp(); return; }
    if (AF.drag) { if (mask & 0x0001) artBarMove(y); else artBarUp(); return; }
    if (OV.drag) { if (mask & 0x0001) onlBarMove(y); else onlBarUp(); return; }
    if (STATE.view === "style" && styleDrag(x, mask, y)) return;
    if (sideMove(x, mask)) return;
    const a = hits.at(x, y), onCase = STATE.view === "archive" && archiveMouseMove(x, y, a);
    if (STATE.view === "style") styleMouseMove(a);
    if (STATE.view === "online") onlineMouseMove(a, x);
    window.SetCursor(a && a.id === "lyr-pick-field" ? 32513 : a || onCase ? 32649 : 32512);
    if (STATE.view === "lyrics" || STATE.view === "signal") {
        const key = a ? a.id + ":" + a.data : "", old = hover ? hover.id + ":" + hover.data : "";
        if (key !== old) { hover = a; window.Repaint(); }
    } else hover = a;
    // the card's RATING row: the rating its marks would give, previewed
    const n = a && a.id === "rate" ? ratingAt(x, a.x + a.data.pad, a.data.size) : 0;
    if (n !== NP_RATE.hover) { NP_RATE.hover = n; dirty.card = true; window.Repaint(); }
    const fh = !!(a && a.id === "fav");   // and its heart
    if (fh !== NP_FAV.hover) { NP_FAV.hover = fh; dirty.card = true; window.Repaint(); }
}
function on_mouse_leave() {
    if (LYR_SCROLL.drag) lyrDragEnd();
    if (NP_RATE.hover || NP_FAV.hover) { NP_RATE.hover = 0; NP_FAV.hover = false; dirty.card = true; }
    if (STATE.view === "archive") archiveMouseLeave();
    if (STATE.view === "style") styleMouseMove(null);
    if (EDGE_HOT && !SIDE_DRAG) { EDGE_HOT = null; window.Repaint(); }
    if (hover) { hover = null; if (STATE.view === "lyrics" || STATE.view === "signal") window.Repaint(); }
}
function on_mouse_lbtn_dblclk(x, y) {
    // the mini player: a double-click off its keys goes back to the full window
    if (STATE.mini) { if (!hits.at(x, y)) send("mini", false); return; }
    if (STATE.view === "lyrics" && LYR_PICK.open) {
        const a = hits.at(x, y);
        if (a && a.id === "lyr-pick-field") { fieldDblClick(LYR_PICK.F, x); window.Repaint(); }
        return;
    }
    // an edge: its column back to the width it came with
    const e = (STATE.view === "lyrics" || STATE.view === "archive") && sideEdgeAt(x);
    if (e) { STATE.sides = pickSides(Object.assign({}, STATE.sides, { [e.key]: SIDES_START[e.key] })); sidesChanged(); sendSide(e.key, SIDES_START[e.key], true); return; }
    if (STATE.view === "style") { styleDblClick(x, hits.at(x, y)); return; }
    // a cover (the grid) or a case (the array, the room): its album plays
    // (the array, the room: also over a control that came up under the mouse since the first click went to a case, as
    // the inspection's RETURN can)
    if (STATE.view === "archive" && AR.layout !== "grid" && (!hits.at(x, y) || AR.lastClick)) archiveDoubleClick();
    else if (STATE.view === "archive" && AR.layout === "grid" && !hits.at(x, y)) gridDblClick(x, y);
}
function on_mouse_wheel_h(step) { if (STATE.view === "archive") archiveWheelH(step); }   // a sideways wheel: shelves
function on_mouse_wheel(step) {
    if (STATE.mini) { miniWheel(step); return; }   // the mini player: the volume
    if (STATE.view === "archive") { archiveWheel(step); return; }
    if (STATE.view === "style") { styleWheel(step); return; }
    if (STATE.view === "online") { onlineWheel(step); return; }
    if (STATE.view === "lyrics" && LYR_PICK.open) {
        LYR_PICK.scroll = clamp(LYR_PICK.scroll - step * dp(46), 0, LYR_PICK.maxScroll);
        window.Repaint();
        return;
    }
    if (STATE.view === "lyrics" && T.lyrics) {
        if (LYR_SCROLL.drag) return;
        LYR_SCROLL.n -= step;
        LYR_SCROLL.until = performance.now() + LYR_BACK_MS;
        clock.wake(); window.Repaint();
    }
}
function on_mouse_rbtn_up(x, y, mask) {
    if (mask & 0x0004) return false;   // Shift: JSplitter's own menu
    if (STATE.mini) { miniMenu(x, y); return true; }
    if (STATE.view === "archive") { archiveMenu(x, y); return true; }
    if (STATE.view === "lyrics") {
        const a = LYR_PICK.open ? hits.at(x, y) : null;
        if (a && a.id === "lyr-pick-field") { focusLyricsPickField(true); if (fieldMenu(LYR_PICK.F, x, y)) window.Repaint(); return true; }
        lyricsTransMenu(x, y); return true;
    }
    if (STATE.view === "signal") { signalPanelsMenu(x, y); return true; }   // what shows under the ring and along the bottom
    if (STATE.view === "online" && onlineMenu(x, y, hits.at(x, y))) return true;   // a song's: its NetEase playlists
    return false;
}
function on_mouse_lbtn_up(x, y) {
    if (STATE.mini) { miniClick(x, hits.at(x, y)); return; }
    if (STATE.view === "lyrics" && LYR_PICK.F.drag) { fieldUp(LYR_PICK.F); return; }
    if (LYR_SCROLL.drag && lyrDragEnd()) return;   // a drag over the lines, not a click on one
    if (SIDE_DRAG) { sideEnd(x); return; }
    if (GRID.drag) { gridBarUp(); return; }
    if (AR.rulerDrag) { rulerUp(); return; }
    if (AF.drag) { artBarUp(); return; }
    if (OV.drag) { onlBarUp(); return; }
    const a = hits.at(x, y);
    if (STATE.view === "archive") { archiveClick(x, y, a); return; }
    if (STATE.view === "style") { styleClick(a); return; }
    if (STATE.view === "online") { onlineClick(a); return; }
    if (!a) return;
    if (a.id === "vis") visMenu(a.x, a.y + a.h);
    else if (a.id === "sig-panels") signalPanelsMenu(a.x, a.y + a.h);
    else if (a.id === "model" && a.data !== Ring.mode) { Ring.mode = a.data; setSetting("ringMode", a.data); window.Repaint(); }
    else if (a.id === "rate") setRating(T.handle, ratingAt(x, a.x + a.data.pad, a.data.size));
    else if (a.id === "fav") setFav(T.handle);
    else if (a.id === "profile") inspectRequest();
    else if (a.id === "folder") openFolder(T.handle);
    else if (a.id === "pager") { if (a.data === 0) fb.Prev(); else if (a.data === 2) fb.Next(); }
    else if (a.id === "queue") plman.ExecutePlaylistDefaultAction(a.data.pl, a.data.index);
    else if (a.id === "lyr-source") setLyricsSource(a.data);
    else if (a.id === "lyr-ne-auto") {
        // the same switch as MENU › Lyrics source › AUTO: ask NetEase / QQ…; frame.js saves it and tells the others
        send("lyrics-netease-auto", true);
        STATE.lyricsNeteaseAuto = true;
        if (T.handle) { T.lyrics = null; npChanged(false, T.handle); }
        clock.wake(); window.Repaint();
    }
    else if (a.id === "lyr-pick") openLyricsPicker();
    else if (a.id === "lyr-pick-close") closeLyricsPicker();
    else if (a.id === "lyr-pick-go") runLyricsPickSearch();
    else if (a.id === "lyr-pick-src" && a.data !== LYR_PICK.src) { LYR_PICK.src = a.data; runLyricsPickSearch(); }
    else if (a.id === "lyr-pick-item") applyPickedCandidate(LYR_PICK.items[a.data]);
    else if (a.id === "lyr-trans") lyricsTransMenu(a.x, a.y + a.h);
    else if (a.id === "lyric" && T.lyrics && T.lyrics.lines[a.data] && T.lyrics.lines[a.data].t != null && fb.IsPlaying) { LYR_SCROLL.n = 0; fb.PlaybackTime = T.lyrics.lines[a.data].t; }
    else if (a.id === "sig-lyric" && T.lyrics && T.lyrics.lines[a.data] && T.lyrics.lines[a.data].t != null && fb.IsPlaying) fb.PlaybackTime = T.lyrics.lines[a.data].t;   // (the Signal view's lyrics)
    else if (a.id === "trace" && fb.IsPlaying && fb.PlaybackLength > 0) fb.PlaybackTime = clamp((x - a.x) / a.w, 0, 1) * fb.PlaybackLength;
}
function on_char(code) {
    if (STATE.view === "lyrics" && LYR_PICK.open && LYR_PICK.focus) {
        if (fieldChar(LYR_PICK.F, code)) { LYR_PICK.caret = true; window.Repaint(); }
        return;
    }
    if (!styleChar(code)) searchChar(code);
}
// online lyrics (lib/lyrics.js) arrive as downloads
function on_download_file_done(path, success) { if (lyricsDownloaded(path, success)) window.Repaint(); else if (!onlineDownloaded(path, success)) artistDownloaded(path, success); }
function on_locations_added(task, handles) { libLocationsAdded(task, handles); }   // CUE sheets read for the archive (lib/library.js)
function on_key_down(vk) {
    if (STATE.mini) { if (vk === 0x20) fb.PlayOrPause(); else if (vk === 0x1B) send("mini", false); else globalKey(vk); return; }   // Space, Esc
    if (STATE.view === "lyrics" && LYR_PICK.open) {
        if (vk === 0x1B) { closeLyricsPicker(); return; }
        if (LYR_PICK.focus) {
            if (vk === 0x0D) { runLyricsPickSearch(); return; }
            if (fieldKey(LYR_PICK.F, vk)) { LYR_PICK.caret = true; window.Repaint(); return; }
            return;
        }
    }
    if (styleKey(vk)) return;   // the text size being typed (style.js)
    if (searchKey(vk)) return;
    if (STATE.view === "archive" && archiveKey(vk)) return;
    if (STATE.view === "signal" && vk === 0x52) { Ring.mode = MODELS[(MODELS.indexOf(Ring.mode) + 1) % MODELS.length]; setSetting("ringMode", Ring.mode); window.Repaint(); return; }   // R
    if ((STATE.view === "signal" || STATE.view === "lyrics") && (vk === 0x25 || vk === 0x27) && fb.IsPlaying) {
        fb.PlaybackTime = clamp(fb.PlaybackTime + (vk === 0x27 ? 5 : -5), 0, fb.PlaybackLength - 1);
        return;
    }
    if (vk === 0x20) { fb.PlayOrPause(); return; }
    globalKey(vk);
}

function on_colours_changed() { refreshTokens(); window.Repaint(); }
