"use strict";
// Header (all views, 73 dp): inverse plate with the live Möbius emblem, identity block, numbered navigation with a
// sliding inverse plate, search field (→ a "Search" autoplaylist), clock, PREFERENCES (foobar2000's) and MENU (the main
// menu, which the theme's layout has no menu bar for). Registration crosses in the corners, hairline at the bottom.

include(fb.ProfilePath + "themes\\audio-archive\\js\\lib\\core.js");
include(fb.ProfilePath + "themes\\audio-archive\\js\\lib\\emblem.js");
include(fb.ProfilePath + "themes\\audio-archive\\js\\lib\\translate.js");
include(fb.ProfilePath + "themes\\audio-archive\\js\\lib\\update.js");

const VIEWS = ["archive", "playlists", "lyrics", "signal", "online", "style"];
// the service 05 ONLINE shows (its SOURCE cards, lib/online.js): what the search box searches there
let ONLINE_SRC = String(getSetting("onlineSource", "ne"));
onMessage("online-source", v => { ONLINE_SRC = String(v); window.Repaint(); });
onMessage("online-search-set", t => { if (STATE.view === "online") { setSearchText(t); window.Repaint(); } });
const NAV = { archive: ["01", tr("ARCHIVE")], playlists: ["02", tr("PLAYLISTS")], lyrics: ["03", tr("LYRICS")], signal: ["04", tr("SIGNAL")], online: ["05", tr("ONLINE")], style: ["06", tr("STYLE")] };
const ST = {
    ident: { size: 18.5, weight: 700, track: -.02, fixed: true },   // the wordmark keeps its size at any text size
    spread: { size: 7.5, weight: 500, track: .04, fixed: true },
    term: { size: 13.4, weight: 400, track: -.01, fixed: true },
    termB: { size: 13.4, weight: 700, track: 0, fixed: true },
    navNo: { size: 9, weight: 400, track: .08 },
    nav: { size: 11, weight: 400, track: .08 },
    search: { size: 9.5, weight: 500, track: .14 },
    time: { size: 15, weight: 500, track: .04 },
    date: { size: 8, weight: 500, track: .14 },
    menu: { size: 10, weight: 500, track: .14 },
};
const st = (s, colour, bg = C.bg) => Object.assign({ colour, bg }, s);

let W = 0, H = 0;
const hits = Hits();
let hover = null;
// an error logged by any panel since the report menu was last opened (lib/report.js): a dark plate left of PREFERENCES
let errChip = errorPending();
function onErrorLogged() { errChip = errorPending(); window.Repaint(); }
onMessage("error-logged", onErrorLogged);
const REPORT_GREEN = argb("#1F9D55"), REPORT_GREEN_DARK = argb("#157A40"), REPORT_INK = argb("#FFFFFF");
const errChipW = () => errChip ? dp(10) + dp(8) + labelWidth(tr("ERROR · REPORT"), st(ST.menu, 0)) + dp(16) + dp(14) : 0;
const plate = { x: Spring(0, 14), w: Spring(0, 14), placed: false };
let navRects = {}, navKey = "";            // view -> [x, w]; the layout they were measured for
const search = { on: false, timer: 0, caret: true };
const SF = makeField("", { onChange: () => queueSearch() });   // the search field's text, caret and selection (lib/field.js)
let emblemT = 0;

// ------------------------------------------------------------------------------------------------ animation clock
// the nav plate's springs repaint the navigation strip; the emblem has its own 30 fps timer while music plays and
// repaints only the plate
const clock = Clock(dt => {
    const more = stepSpring(plate.x, dt) | stepSpring(plate.w, dt);
    window.RepaintRect(dp(340), 0, W - dp(340), dp(60));
    return more;
});
let emblemTimer = 0, emblemLast = 0;
function emblemRun() {
    const on = fb.IsPlaying && !fb.IsPaused && !REDUCE_MOTION;
    if (on && !emblemTimer) {
        emblemLast = performance.now();
        emblemTimer = window.SetInterval(() => {
            const now = performance.now();
            emblemT += (now - emblemLast) / 1000;
            emblemLast = now;
            window.RepaintRect(dp(24), dp(14), dp(92), dp(44));
        }, 33);
    } else if (!on && emblemTimer) { window.ClearInterval(emblemTimer); emblemTimer = 0; }
}
function on_playback_starting() { emblemRun(); }
function on_playback_pause() { emblemRun(); }
function on_playback_stop() { window.SetTimeout(emblemRun, 50); }
emblemRun();
onMessage("state", emblemRun);

// clock: repaint once a second, on the second
function tickClock() {
    const a = hits.get("clock");
    if (a) window.RepaintRect(a.x, a.y, a.w, a.h);
    window.SetTimeout(tickClock, 1000 - (Date.now() % 1000) + 5);
}
tickClock();

// -------------------------------------------------------------------------------------------------------- state
onMessage("state", () => { movePlate(plate.placed); window.Repaint(); });
// asked a moment after the script has run: a panel that reloads itself (a new language) misses an answer that comes
// back while its own script is still running
helloFrame();   // lib/bus.js

function movePlate(animate) {
    const r = navRects[STATE.view];
    if (!r) return;
    plate.x.to = r[0]; plate.w.to = r[1];
    if (!animate || !plate.placed) { plate.x.x = r[0]; plate.w.x = r[1]; plate.placed = true; window.Repaint(); return; }
    clock.wake();
}

// ------------------------------------------------------------------------------------------------------- layout
function on_size(w, h) { W = w; H = h; navRects = {}; plate.placed = false; }
// the navigation is measured from its labels: measure again after a text size change
TOKEN_LISTENERS.push(() => { navRects = {}; plate.placed = false; });

function on_paint(gr) {
    hits.clear();
    gr.FillSolidRect(0, 0, W, H, C.bg);
    regCross(gr, dp(8), dp(8));
    regCross(gr, W - dp(8 + 11), dp(8));
    drawPlate(gr);
    const L = headerLayout();
    if (L.ident) drawIdentity(gr);
    const navEnd = drawNav(gr, L);
    drawRight(gr, navEnd, L);
    hline(gr, dp(24), H - HAIR, W - dp(48));
    drawGrain(gr, 0, 0, W, H);
}

function drawPlate(gr) {
    const x = dp(24), y = dp(14), w = dp(92), h = dp(44);
    gr.FillSolidRect(x, y, w, h, C.fg);
    gr.PushClip(x, y, w, h);
    drawEmblem(gr, emblemT, x, y, w, h, dp(12.5), C.bg);
    gr.PopClip();
}

function drawIdentity(gr) {
    const x = dp(128), w = dp(152), top = dp(14);
    label(gr, "AUDIO ARCHIVE", st(ST.ident, C.fg), x, top - dp(3));
    // SIGNAL · LIBRARY · PLAYBACK spread across the measure
    const parts = ["SIGNAL", "·", "LIBRARY", "·", "PLAYBACK"], sp = st(ST.spread, C["fg-soft"]);
    const widths = parts.map(p => labelWidth(p, sp)), gap = (w - widths.reduce((a, b) => a + b, 0)) / (parts.length - 1);
    let cx = x;
    parts.forEach((p, i) => { label(gr, p, sp, cx, dp(33)); cx += widths[i] + gap; });
    label(gr, "LISTENING", st(ST.term, C.fg), x, dp(42));
    label(gr, "TERMINAL", st(ST.termB, C.fg), x + w, dp(42), 2);
}

// On a narrow window the header gives way instead of overlapping: first the navigation drops its numbers (01 …), then
// the clock goes, then the wordmark's text, and at last the navigation shows only the numbers (the plate marks the
// view open). The search field has already gone by then (drawRight), and PREFERENCES has become its gear.
const navItemW = (v, mode) => {
    const [n, name] = NAV[v], nw = labelWidth(n, st(ST.navNo, 0)), tw = labelWidth(name, st(ST.nav, 0));
    return dp(14) + (mode === "names" ? tw : mode === "numbers" ? labelWidth(n, st(ST.nav, 0)) : nw + dp(9) + tw) + dp(14);
};
const navWidth = mode => VIEWS.reduce((a, v) => a + navItemW(v, mode), 0) + dp(6) * (VIEWS.length - 1);
function headerLayout() {
    const mw = dp(14) + dp(8) + labelWidth(tr("MENU"), st(ST.menu, 0)), px = W - dp(24) - mw - dp(30) - dp(14) - errChipW();
    const steps = [[true, true, "full"], [true, true, "names"], [true, false, "names"], [false, false, "names"], [false, false, "numbers"]];
    for (const [ident, clk, mode] of steps) {
        const x0 = ident ? dp(352) : dp(140), end = clk ? px - dp(36) - clockWidth() : px - dp(8);
        if (x0 + navWidth(mode) + dp(24) <= end) return { ident, clock: clk, mode, x0 };
    }
    return { ident: false, clock: false, mode: "numbers", x0: dp(140) };
}
function clockWidth() {
    const now = new Date(), days = tr("SUN MON TUE WED THU FRI SAT").split(" "), months = tr("JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC").split(" ");
    return Math.max(labelWidth("00:00:00", st(ST.time, 0)), labelWidth(tr("{0} · {1} {2} {3}", days[now.getDay()], pad(now.getDate(), 2), months[now.getMonth()], now.getFullYear()), st(ST.date, 0)));
}

function drawNav(gr, L) {
    const y = dp(22), h = dp(28);
    let x = L.x0;
    const key = L.mode + "|" + L.x0, fresh = !navRects.archive || key !== navKey;
    if (fresh) { navRects = {}; navKey = key; }
    for (const v of VIEWS) {
        const w = navItemW(v, L.mode);
        if (fresh) navRects[v] = [x, w];
        hits.add("nav", x, y, w, h, v);
        x += w + dp(6);
    }
    if (fresh) movePlate(false);
    // labels on the page, then the sliding inverse plate, then the same labels inverted and clipped to the plate:
    // the text inverts exactly where the plate passes
    const px = Math.round(plate.x.x), pw = Math.round(plate.w.x);
    const ty = y + Math.round((h - labelHeight(ST.nav)) / 2);
    const drawLabels = inverse => {
        for (const v of VIEWS) {
            const [n, name] = NAV[v], [nx] = navRects[v], isHover = !inverse && hover && hover.id === "nav" && hover.data === v;
            const back = inverse ? C.fg : C.bg;
            const noCol = inverse ? mix(C.bg, C.fg, .3) : C["text-muted"], nameCol = inverse ? C.bg : isHover ? C.fg : C["fg-soft"];
            // a character pack's icon set may give each view its icon (lib/draw.js viewGlyph): it takes the number's place,
            // centred where the number stood (the tabs keep their widths)
            const iconAt = (sNo, col) => { const nw = labelWidth(n, st(sNo, 0)), s = Math.min(dp(12), Math.round(nw * 1.05)); return viewGlyph(gr, v, nx + dp(14) + nw / 2, y + h / 2, s, col) ? nw : -1; };
            if (L.mode === "numbers") { if (iconAt(ST.nav, nameCol) < 0) label(gr, n, st(ST.nav, nameCol, back), nx + dp(14), ty); continue; }   // (the number at the name's size)
            let nwid = L.mode === "names" ? -dp(9) : iconAt(ST.navNo, inverse ? C.bg : isHover ? C.fg : C["fg-soft"]);
            if (nwid < 0 && L.mode !== "names") nwid = label(gr, n, st(ST.navNo, noCol, back), nx + dp(14), ty + dp(1));
            label(gr, name, st(ST.nav, nameCol, back), nx + dp(14) + nwid + dp(9), ty);
        }
    };
    drawLabels(false);
    gr.FillSolidRect(px, y, pw, h, C.fg);
    gr.PushClip(px, y, pw, h);
    drawLabels(true);
    gr.PopClip();
    // the plate's corner: the accent square, or the pack's dog peeking over it
    if (!mark(gr, "dog", px + pw - dp(2), y - dp(1.5), dp(13), C.accent)) gr.FillSolidRect(px + pw - dp(3), y - dp(3), dp(6), dp(6), C.accent);
    return x;
}

function drawRight(gr, navEnd, L) {
    // MENU (right edge): three-line icon + label; hover inverts
    const mw = dp(14) + dp(8) + labelWidth(tr("MENU"), st(ST.menu, 0)), mx = W - dp(24) - mw, my = dp(22), mh = dp(28);
    const mHover = hover && hover.id === "menu";
    if (mHover) gr.FillSolidRect(mx - dp(8), my, mw + dp(16), mh, C.fg);
    const mc = mHover ? C.bg : C.fg;
    glyph("menu")(gr, mx, my + Math.round(mh / 2), mc);   // the glyphs come from the icon set in use (lib/draw.js ICON_SETS)
    label(gr, tr("MENU"), st(ST.menu, mc, mHover ? C.fg : C.bg), mx + dp(22), my + Math.round((mh - labelHeight(ST.menu)) / 2));
    hits.add("menu", mx - dp(8), my, mw + dp(16), mh);

    // PREFERENCES (foobar2000's Preferences): a small gear + label, left of MENU; just the gear when the label would
    // leave the search field no room
    const now = new Date();
    const days = tr("SUN MON TUE WED THU FRI SAT").split(" "), months = tr("JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC").split(" ");
    const dateText = tr("{0} · {1} {2} {3}", days[now.getDay()], pad(now.getDate(), 2), months[now.getMonth()], now.getFullYear());
    const cw = Math.max(labelWidth("00:00:00", st(ST.time, 0)), labelWidth(dateText, st(ST.date, 0)));
    const fullW = dp(14) + dp(8) + labelWidth(tr("PREFERENCES"), st(ST.menu, 0));
    const withLabel = mx - dp(30) - fullW - errChipW() - (L.clock ? dp(36) + cw : 0) - dp(26) - (navEnd + dp(24)) >= dp(170);
    const pw = withLabel ? fullW : dp(14), px = mx - dp(30) - pw;
    const pHover = hover && hover.id === "prefs";
    if (pHover) gr.FillSolidRect(px - dp(8), my, pw + dp(16), mh, C.fg);
    const pc = pHover ? C.bg : C.fg;
    glyph("gear")(gr, px + dp(7), my + mh / 2, pc);
    if (withLabel) label(gr, tr("PREFERENCES"), st(ST.menu, pc, pHover ? C.fg : C.bg), px + dp(22), my + Math.round((mh - labelHeight(ST.menu)) / 2));
    hits.add("prefs", px - dp(8), my, pw + dp(16), mh);

    // ERROR · REPORT: a green plate, its own colour on every scheme (none of them is green enough to hide it), white
    // text; hover darkens it
    let rx = px;
    if (errChip) {
        const ew = errChipW() - dp(14), ex = px - dp(8) - dp(14) - ew, eHover = hover && hover.id === "report";
        const fill = eHover ? REPORT_GREEN_DARK : REPORT_GREEN, ink = REPORT_INK;
        gr.FillSolidRect(ex, my, ew, mh, fill);
        glyph("report")(gr, ex + dp(10), my + Math.round(mh / 2), ink);
        label(gr, tr("ERROR · REPORT"), st(ST.menu, ink, fill), ex + dp(26), my + Math.round((mh - labelHeight(ST.menu)) / 2));
        hits.add("report", ex, my, ew, mh);
        rx = ex + dp(8);
    }

    // clock: time over date, right-aligned before PREFERENCES (gone when the navigation needs the room)
    const cx = L.clock ? Math.min(W - dp(284), rx - dp(36) - cw) : rx - dp(10);
    if (L.clock) {
        const tw = label(gr, `${pad(now.getHours(), 2)}:${pad(now.getMinutes(), 2)}:${pad(now.getSeconds(), 2)}`, st(ST.time, C.fg), cx, dp(18));
        // the date under the time, however large the text is set
        const dy = Math.max(dp(39), dp(18) + labelHeight(ST.time) - dp(2));
        const dw = label(gr, dateText, st(ST.date, C["text-muted"]), cx, dy);
        hits.add("clock", cx, dp(16), Math.max(tw, dw) + dp(4), dp(36));
    }

    // search field between the navigation and the clock; it shrinks, then hides, on narrow windows
    const sx = Math.max(navEnd + dp(24), cx - dp(26) - dp(230)), sw = Math.min(dp(230), cx - dp(26) - sx);
    if (sw < dp(110)) return;
    const sy = dp(24), sh = dp(24), focus = search.on, avail = sw - dp(22);
    hline(gr, sx, sy + sh - HAIR, sw, focus ? C.fg : C["line-faint"]);
    const ly = sy + Math.round((sh - labelHeight(ST.search)) / 2);
    // the placeholder while empty (also with the caret in it); the query itself is plain text (no tracking), so long
    // queries stay readable
    if (!SF.text) label(gr, tr(STATE.view !== "online" ? "SEARCH ARCHIVE" : ONLINE_SRC === "qq" ? "SEARCH QQ MUSIC" : "SEARCH NETEASE"), st(ST.search, C["text-muted"]), sx, ly);
    if (focus || SF.text) fieldDraw(gr, SF, sx, sy, avail, sh, fontFor(SF.text || "x", 11, 400), C.fg, focus, search.caret);
    hits.add("search", sx, sy - dp(4), avail + dp(4), sh + dp(8));
    // at the right end a magnifier, or with a query a cross that clears it
    const gx = sx + sw - dp(10), gy = sy + sh / 2 - dp(1), xh = hover && hover.id === "search-x";
    if (SF.text) {
        glyph("clear")(gr, gx, sy + sh / 2, xh ? C.accent : C.fg);
        hits.add("search-x", sx + avail + dp(4), sy - dp(4), sw - avail - dp(4), sh + dp(8));
    } else {
        glyph("search")(gr, gx, gy, focus ? C.fg : C["text-muted"]);
        hits.add("search", sx + avail + dp(4), sy - dp(4), sw - avail - dp(4), sh + dp(8));
    }
}

// -------------------------------------------------------------------------------------------------------- mouse
function on_mouse_move(x, y, mask) {
    // a drag in the search field selects (it goes on while the button is held, over the rest of the header too)
    if (SF.drag && (mask & 1)) { fieldDrag(SF, x); search.caret = true; repaintSearch(); window.SetCursor(32513); return; }
    if (SF.drag) fieldUp(SF);   // the button went up outside the panel
    const a = hits.at(x, y);
    window.SetCursor(a && a.id !== "clock" ? (a.id === "search" ? 32513 : 32649) : 32512);   // IDC_IBEAM / IDC_HAND / IDC_ARROW
    const key = a ? a.id + ":" + a.data : "", old = hover ? hover.id + ":" + hover.data : "";
    if (key !== old) { hover = a; window.Repaint(); }
}
function on_mouse_leave() { if (hover) { hover = null; window.Repaint(); } }

// the search field takes the mouse as it goes down (caret, Shift+click, the start of a drag)
function on_mouse_lbtn_down(x, y, mask) {
    const a = hits.at(x, y);
    if (!a || a.id !== "search") return;
    if (!search.on) focusSearch();
    fieldDown(SF, x, !!(mask & 4));   // MK_SHIFT
    search.caret = true;
    repaintSearch();
}
function on_mouse_lbtn_dblclk(x, y) {
    const a = hits.at(x, y);
    if (a && a.id === "search") { fieldDblClick(SF, x); repaintSearch(); }
}
function on_mouse_lbtn_up(x, y) {
    if (SF.drag) { fieldUp(SF); return; }
    const a = hits.at(x, y);
    if (!a) { if (search.on) blurSearch(); return; }
    if (a.id === "nav") send("view", a.data);
    else if (a.id === "menu") showMenu(a);
    else if (a.id === "prefs") fb.ShowPreferences();
    else if (a.id === "report") reportChipMenu(a);
    else if (a.id === "search-x") { clearSearch(); if (!search.on) focusSearch(); return; }
    if (a.id !== "search" && search.on) blurSearch();
}
// right-click in the search field: Undo, Cut, Copy, Paste, Delete, Select all
function on_mouse_rbtn_up(x, y) {
    const a = hits.at(x, y);
    if (!a || a.id !== "search") return false;
    if (!search.on) focusSearch();
    fieldMenu(SF, x, y);
    repaintSearch();
    return true;
}

// ------------------------------------------------------------------------------------------------------- search
// Typing updates a "Search" autoplaylist 300 ms after the last key; Enter applies at once; Esc clears and leaves.
let caretTimer = 0;
const repaintSearch = () => { const a = hits.get("search"); if (a) window.RepaintRect(a.x - dp(4), 0, a.w + dp(40), dp(60)); else window.Repaint(); };
// keys: whether the field was opened from the keyboard ("/": the query is selected, so typing replaces it)
function focusSearch(keys) {
    search.on = true;
    window.DlgCode = 0x0004 | 0x0080;   // DLGC_WANTALLKEYS | DLGC_WANTCHARS
    fieldFocus(true);                    // foobar2000's shortcuts (Ctrl+A, Ctrl+V …) are held back while typing
    if (keys) { SF.anchor = 0; SF.caret = SF.text.length; }
    search.caret = true;
    window.ClearInterval(caretTimer);
    caretTimer = window.SetInterval(() => { search.caret = !search.caret; repaintSearch(); }, 530);
    window.Repaint();
}
function blurSearch() {
    search.on = false;
    remote = false;
    send("search-end");
    window.DlgCode = 0;
    fieldFocus(false);
    fieldUp(SF);
    SF.anchor = SF.caret;
    window.ClearInterval(caretTimer);
    window.Repaint();
}
function on_focus(focused) { if (!focused && search.on && !remote) blurSearch(); }
// typing forwarded by another panel ("/" there; lib/bus.js)
let remote = false;
onMessage("search", () => { remote = true; focusSearch(true); });
onMessage("search-char", code => on_char(code));
onMessage("search-key", vk => { on_key_down(vk); if (!search.on) remote = false; });

let skipChar = 0;   // the "/" that opened the search arrives as a character next
function on_char(code) {
    if (code === skipChar) { skipChar = 0; return; }
    skipChar = 0;
    if (search.on && fieldChar(SF, code)) search.caret = true;
}

function on_key_down(vk) {
    if (search.on) {
        if (vk === 0x0D) { window.ClearTimeout(search.timer); applySearch(); }   // Enter
        else if (vk === 0x1B) { clearSearch(); blurSearch(); }                  // Esc
        else if (fieldKey(SF, vk)) { search.caret = true; repaintSearch(); }    // editing and moving (lib/field.js)
        return;
    }
    if (vk === 0xBF) { skipChar = 0x2F; focusSearch(true); return; }   // "/"
    globalKey(vk);
}

// the field's text set from outside (no step to undo, no search run)
function setSearchText(t) { SF.text = String(t || ""); SF.caret = SF.anchor = SF.text.length; SF.scroll = 0; }
// Esc or the cross: the query goes, and with it the Archive's filter or the "Search" playlist
function clearSearch() {
    fieldSetText(SF, "");
    window.ClearTimeout(search.timer);
    if (STATE.view === "online") send("online-search", "");
    else if (archiveFiltered) filterArchive(""); else leaveSearch();
    window.Repaint();
}

function queueSearch() {
    search.caret = true;
    repaintSearch();
    window.ClearTimeout(search.timer);
    search.timer = window.SetTimeout(applySearch, STATE.view === "archive" ? 150 : STATE.view === "online" ? 600 : 300);
}
// in the Archive the search filters the albums in place (lib/library.js) instead of filling the "Search" playlist
let archiveFiltered = false;
function filterArchive(text) { archiveFiltered = !!text; send("archive-filter", text); }
onMessage("search-clear", () => { setSearchText(""); filterArchive(""); window.Repaint(); });
// the Archive shows something by name (an artist file's related artist): the search box says what is filtered
onMessage("search-set", t => { setSearchText(t); filterArchive(SF.text); window.Repaint(); });

// every word must match one of the main fields
function searchQuery(text) {
    const words = text.replace(/["()]/g, " ").split(/\s+/).filter(Boolean);
    const fields = ["%title%", "%artist%", "%album artist%", "%album%", "%genre%", "%date%"];
    return words.map(w => "(" + fields.map(f => `${f} HAS ${w}`).join(" OR ") + ")").join(" AND ");
}

// Esc returns to the playlist that was active before the search
function leaveSearch() {
    const idx = plman.FindPlaylist("Search");
    if (search.prev !== undefined && idx >= 0 && plman.ActivePlaylist === idx && search.prev < plman.PlaylistCount && search.prev !== idx)
        plman.ActivePlaylist = search.prev;
    search.prev = undefined;
}

function applySearch() {
    if (STATE.view === "archive") { filterArchive(SF.text); return; }
    // in 05 ONLINE it searches NetEase (lib/online.js)
    if (STATE.view === "online") { send("online-search", SF.text); return; }
    const q = searchQuery(SF.text);
    if (!q) return;
    // removing and re-creating "Search" at the same index leaves every other playlist where it was
    if (search.prev === undefined) search.prev = plman.ActivePlaylist;
    // reuse the theme's own "Search" autoplaylist; never touch a normal playlist that happens to have that name
    let idx = plman.FindPlaylist("Search");
    if (idx >= 0 && plman.IsAutoPlaylist(idx)) plman.RemovePlaylist(idx);
    else idx = plman.PlaylistCount;
    plman.CreateAutoPlaylist(idx, "Search", q, "%album artist% | %date% | %album% | %discnumber% | %tracknumber%", 0);
    plman.ActivePlaylist = idx;
    if (STATE.view !== "playlists") send("view", "playlists");
}

// --------------------------------------------------------------------------------------------------------- menu
// foobar2000's own main menu (File … Help) plus the theme's commands
function showMenu(a) {
    const root = window.CreatePopupMenu(), managers = [];
    ["File", "Edit", "View", "Playback", "Library", "Help"].forEach((name, i) => {
        const sub = window.CreatePopupMenu(), mm = fb.CreateMainMenuManager();
        mm.Init(name);
        mm.BuildMenu(sub, 1000 * (i + 1), 999);
        sub.AppendTo(root, 0, name);
        managers.push(mm);
    });
    root.AppendMenuSeparator();
    const theme = window.CreatePopupMenu();
    ["Archive view", "Playlists view", "Lyrics view", "Signal view", "Online view", "Style view"].forEach((t, i) => theme.AppendMenuItem(0, 21 + i, `${tr(t)}\t${i + 1}`));
    theme.CheckMenuRadioItem(21, 26, 21 + VIEWS.indexOf(STATE.view));
    theme.AppendMenuSeparator();
    theme.AppendMenuItem(0, 4, tr(MODE === "dark" ? "Light mode" : "Dark mode") + "\tT");
    theme.AppendMenuItem(STATE.modeSystem ? 0x8 : 0, 17, tr("Follow Windows light / dark"));
    theme.AppendMenuItem(STATE.borderless ? 0x8 : 0, 16, tr("Borderless full screen") + "\tF11");
    // the mini player: open it, and its shape and colours, which can be picked here before it is open
    const mini = window.CreatePopupMenu(), msh = window.CreatePopupMenu(), msk = window.CreatePopupMenu();
    mini.AppendMenuItem(STATE.mini ? 0x8 : 0, 18, tr("Open the mini player") + "\tM");
    mini.AppendMenuSeparator();
    MINI_SHAPES.forEach(([, name], i) => msh.AppendMenuItem(0, 700 + i, tr(name)));
    msh.CheckMenuRadioItem(700, 700 + MINI_SHAPES.length - 1, 700 + Math.max(0, MINI_SHAPES.findIndex(s => s[0] === STATE.miniShape)));
    msh.AppendTo(mini, 0, tr("Shape"));
    MINI_SKINS.forEach(([, name], i) => msk.AppendMenuItem(0, 710 + i, tr(name)));
    msk.CheckMenuRadioItem(710, 710 + MINI_SKINS.length - 1, 710 + Math.max(0, MINI_SKINS.findIndex(s => s[0] === STATE.miniSkin)));
    msk.AppendTo(mini, 0, tr("Colour"));
    mini.AppendTo(theme, 0, tr("Mini player"));
    theme.AppendMenuItem(0, 5, tr("Playlist preset: {0}", tr(STATE.preset === "album" ? "Index" : "Album")) + "\tP");
    theme.AppendMenuItem(STATE.reduce ? 0x8 : 0, 6, tr("Reduce motion"));   // MF_CHECKED
    theme.AppendMenuItem(STATE.grain ? 0x8 : 0, 9, tr("Grain texture"));
    // where the lyrics come from (the same switch as the Lyrics view's LYRICS MONITOR row) and where the translation
    // under each line comes from: the two are independent, so the file's or LRCLIB's words can carry the NetEase one
    const lsm = window.CreatePopupMenu();
    LYR_SOURCES.forEach(([, name], i) => lsm.AppendMenuItem(0, 500 + i, tr(name)));
    lsm.CheckMenuRadioItem(500, 500 + LYR_SOURCES.length - 1, 500 + Math.max(0, LYR_SOURCES.findIndex(s => s[0] === STATE.lyricsSource)));
    // whether AUTO may fall back to NetEase (it sends the track's artist, title and length there); greyed under the others
    lsm.AppendMenuSeparator();
    lsm.AppendMenuItem((STATE.lyricsNeteaseAuto ? 0x8 : 0) | (STATE.lyricsSource === "auto" ? 0 : 0x1), 510, tr("AUTO: ask NetEase / QQ when LRCLIB has none"));   // MF_CHECKED, MF_GRAYED
    lsm.AppendTo(theme, 0, tr("Lyrics source"));
    const trm = window.CreatePopupMenu(), trs = trSettings();
    LYR_TRANS.forEach(([, name], i) => trm.AppendMenuItem(0, 400 + i, tr(name)));
    trm.CheckMenuRadioItem(400, 400 + LYR_TRANS.length - 1, 400 + Math.max(0, LYR_TRANS.findIndex(s => s[0] === trs.source)));
    trm.AppendMenuSeparator();
    const tgm = window.CreatePopupMenu();
    TR_TARGETS.forEach(([, name], i) => tgm.AppendMenuItem(0, 460 + i, name));
    tgm.CheckMenuRadioItem(460, 460 + TR_TARGETS.length - 1, 460 + Math.max(0, TR_TARGETS.findIndex(t => t[0] === trs.target)));
    tgm.AppendTo(trm, 0, tr("Target language"));
    const prov = window.CreatePopupMenu();
    TR_PROVIDERS.forEach(([, name], i) => prov.AppendMenuItem(0, 420 + i, tr(name)));
    prov.CheckMenuRadioItem(420, 420 + TR_PROVIDERS.length - 1, 420 + TR_PROVIDERS.findIndex(p => p[0] === trs.provider));
    prov.AppendMenuSeparator();
    prov.AppendMenuItem(0, 430, tr("Baidu Translate APP ID and key…"));
    prov.AppendMenuItem(0, 431, tr("DeepL API key…"));
    prov.AppendTo(trm, 0, tr("Machine translation service"));
    // romanized lyrics: Korean converted by the theme, Japanese romaji from NetEase (lib/roman.js)
    trm.AppendMenuSeparator();
    trm.AppendMenuItem(STATE.lyricsRoma ? 0x8 : 0, 511, tr("Romanized lyrics (Japanese, Korean)"));
    trm.AppendTo(theme, 0, tr("Translate lyrics"));
    theme.AppendMenuItem(STATE.boot ? 0x8 : 0, 7, tr("Intro film at start"));
    theme.AppendMenuItem(0, 8, tr("Play intro film") + "\tB");
    theme.AppendMenuItem(0, 10, tr("Shuffle entire library") + "\tS");
    theme.AppendMenuItem(0, 15, tr("Open favourites playlist"));   // made by the stage panel, which knows the albums
    theme.AppendMenuSeparator();
    const skins = appendSkinMenu(theme, 100);
    const schemes = Object.keys(TOKENS.schemes), sch = window.CreatePopupMenu();
    schemes.forEach((s, i) => sch.AppendMenuItem(0, 200 + i, TOKENS.schemes[s].name));
    sch.CheckMenuRadioItem(200, 200 + schemes.length - 1, 200 + Math.max(0, schemes.indexOf(SCHEME)));
    sch.AppendTo(theme, 0, tr("Colour scheme"));
    // text size and Array scale, in per cent
    const pct = v => `${Math.round(v * 100)} %`;
    const ts = window.CreatePopupMenu(), as = window.CreatePopupMenu();
    TEXT_SCALES.forEach((v, i) => ts.AppendMenuItem(0, 300 + i, pct(v)));
    if (TEXT_SCALES.includes(STATE.textScale)) ts.CheckMenuRadioItem(300, 300 + TEXT_SCALES.length - 1, 300 + TEXT_SCALES.indexOf(STATE.textScale));
    else { ts.AppendMenuSeparator(); ts.AppendMenuItem(0x1 | 0x8, 399, pct(STATE.textScale)); }   // a size typed in 06 STYLE
    ts.AppendTo(theme, 0, tr("Text size"));
    ARRAY_SCALES.forEach((v, i) => as.AppendMenuItem(0, 320 + i, pct(v)));
    as.CheckMenuRadioItem(320, 320 + ARRAY_SCALES.length - 1, 320 + Math.max(0, ARRAY_SCALES.indexOf(STATE.arrayScale)));
    as.AppendTo(theme, 0, tr("Archive array scale"));
    const is = window.CreatePopupMenu();
    INSPECT_SCALES.forEach((v, i) => is.AppendMenuItem(0, 340 + i, pct(v)));
    is.CheckMenuRadioItem(340, 340 + INSPECT_SCALES.length - 1, 340 + Math.max(0, INSPECT_SCALES.indexOf(STATE.inspectScale)));
    is.AppendTo(theme, 0, tr("Inspection size"));
    const fm = window.CreatePopupMenu();
    FLOOR_NAMES.forEach((t, i) => fm.AppendMenuItem(0, 360 + i, tr(t)));
    fm.CheckMenuRadioItem(360, 360 + FLOORS.length - 1, 360 + Math.max(0, FLOORS.findIndex(f => f[0] === STATE.floor)));
    fm.AppendTo(theme, 0, tr("Archive floor"));
    // interface language
    const lm = window.CreatePopupMenu();
    UI_LANGS.forEach(([, name], i) => lm.AppendMenuItem(0, 450 + i, name));
    lm.CheckMenuRadioItem(450, 450 + UI_LANGS.length - 1, 450 + Math.max(0, UI_LANGS.findIndex(l => l[0] === UI_LANG)));
    lm.AppendTo(theme, 0, "Language · 语言 · 語言 · 言語 · 언어 · Langue · Sprache");
    theme.AppendMenuSeparator();
    theme.AppendMenuItem(0, 12, `${tr("Check for updates…")}\tRhinE ${themeVersion()}`);
    theme.AppendMenuItem(getSetting("updateCheck", true) !== false ? 0x8 : 0, 13, tr("Check for updates daily"));
    const rep = window.CreatePopupMenu();   // problem reports and the error log (lib/report.js)
    appendReportMenu(rep, 600);
    rep.AppendTo(theme, 0, tr("Report a problem"));
    theme.AppendTo(root, 0, "Audio Archive");
    const id = root.TrackPopupMenu(a.x - dp(8), a.y + a.h, 0);
    const k = Math.floor(id / 1000) - 1;
    if (k >= 0 && managers[k]) managers[k].ExecuteByID(id - 1000 * (k + 1));
    else if (id >= 21 && id <= 26) send("view", VIEWS[id - 21]);
    else if (id === 4) send("mode");
    else if (id === 16) send("borderless");
    else if (id === 18) send("mini");
    else if (id >= 700 && id < 700 + MINI_SHAPES.length) send("mini-shape", MINI_SHAPES[id - 700][0]);
    else if (id >= 710 && id < 710 + MINI_SKINS.length) send("mini-skin", MINI_SKINS[id - 710][0]);
    else if (id === 17) send("mode-to", STATE.modeSystem ? MODE : "system");
    else if (id === 5) send("preset");
    else if (id === 6) send("reduce", !STATE.reduce);
    else if (id === 7) send("boot", !STATE.boot);
    else if (id === 9) send("grain", !STATE.grain);
    else if (id === 12) send("update-check");
    else if (id === 13) setSetting("updateCheck", getSetting("updateCheck", true) === false, true);
    else if (id >= 600 && id < 604) { reportMenuSeen(); onErrorLogged(); reportAction(id - 600); }
    else if (id >= 450 && id < 450 + UI_LANGS.length) { if (UI_LANGS[id - 450][0] !== UI_LANG) { setSetting("uiLang", UI_LANGS[id - 450][0]); send("ui-lang"); window.Reload(); } }
    else if (id >= 500 && id < 500 + LYR_SOURCES.length) send("lyrics-source", LYR_SOURCES[id - 500][0]);
    else if (id === 510) send("lyrics-netease-auto", !STATE.lyricsNeteaseAuto);
    else if (id === 511) send("lyrics-roma", !STATE.lyricsRoma);
    else if (id >= 400 && id < 400 + LYR_TRANS.length) send("lyrics-trans", LYR_TRANS[id - 400][0]);
    else if (id >= 460 && id < 460 + TR_TARGETS.length) { setSetting("lyricsTarget", TR_TARGETS[id - 460][0]); send("lyrics-translate"); }
    else if (id >= 420 && id < 420 + TR_PROVIDERS.length) { setSetting("trProvider", TR_PROVIDERS[id - 420][0]); send("lyrics-translate"); }
    else if (id === 430) askKeys("baidu", [["trBaiduId", tr("Baidu Translate APP ID (fanyi-api.baidu.com › 管理控制台 › APP ID)")], ["trBaiduKey", tr("Baidu Translate secret key (密钥)")]]);
    else if (id === 431) askKeys("deepl", [["trDeeplKey", tr("DeepL API key (deepl.com › Account › API keys; a Free key ends in :fx)")]]);
    else if (id === 8) send("boot-play");
    else if (id === 10) shuffleLibrary();
    else if (id === 15) send("fav-playlist");
    else if (id >= 340 && id < 340 + INSPECT_SCALES.length) send("inspect-scale", INSPECT_SCALES[id - 340]);
    else if (id >= 320 && id < 320 + ARRAY_SCALES.length) send("array-scale", ARRAY_SCALES[id - 320]);
    else if (id >= 360 && id < 360 + FLOORS.length) send("floor", FLOORS[id - 360][0]);
    else if (id >= 300 && id < 300 + TEXT_SCALES.length) send("text-scale", TEXT_SCALES[id - 300]);
    else if (id >= 200 && schemes[id - 200]) send("scheme", schemes[id - 200]);
    else if (id >= 100 && skins[id - 100]) send("skin", skins[id - 100].id);
}

// the ERROR · REPORT plate's menu: report it (lib/report.js) or dismiss it; either way it goes until the next error
function reportChipMenu(a) {
    const m = window.CreatePopupMenu();
    appendReportMenu(m, 1);
    m.AppendMenuSeparator();
    m.AppendMenuItem(0, 20, tr("Dismiss"));
    const id = m.TrackPopupMenu(a.x, a.y + a.h, 0);
    reportMenuSeen();
    onErrorLogged();   // (the message goes to the other panels only)
    if (id >= 1 && id <= 4) reportAction(id - 1);
}

// asks for a translation provider's key(s) and switches to that provider; kept in the settings file only
function askKeys(provider, fields) {
    const values = [];
    try {
        for (const [key, prompt] of fields) values.push(String(utils.InputBox(window.ID, prompt, `Audio Archive · ${tr("Translate lyrics")}`, String(getSetting(key, "")), true)).trim());
    } catch (e) { return; }   // cancelled
    fields.forEach(([key], i) => setSetting(key, values[i], true));
    setSetting("trProvider", provider);
    // a key is entered to be used: switch to machine translation unless the source already runs it (MACHINE or AUTO)
    if (trSettings().machine) send("lyrics-translate");
    else send("lyrics-trans", "machine");
}

function on_colours_changed() { refreshTokens(); window.Repaint(); }
