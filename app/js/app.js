/*
 * Afnon Launcher for LG webOS TV: the page. Home (the arch, today's six times, favourites and more apps, the
 * radio and network pills), All apps, Prayer day with the Qibla, Settings, and the call to prayer. Ported from
 * the Android app's MainActivity, AllAppsActivity, PrayerDayActivity, SettingsActivity and NowActivity. The
 * boot script (boot/90-afnon-launcher) gives it the permissions and icons a web app can't get by itself.
 *
 * Rules for this TV (webOS 5, Chromium 68, ~320 MB free): ES5 only; every screen is built once, while Home
 * rests or the first time it opens, and then waits outside the stage (css .screen); the countdown changes one text node a second; only transform and opacity
 * animate. Focus is a class ("f") moved by our own D-pad map, as on Android (FocusMap.dc.html, swapped in RTL).
 * The launcher's own service (tv.afnon.launcher.service) does everything that must happen while the page is closed.
 */
(function () {
  'use strict';

  var P = window.Prayer, Text = window.Text, DATA = window.AfnonData;
  var TV = typeof window.PalmServiceBridge === 'function' || typeof window.PalmServiceBridge === 'object';
  /** The launcher's own service (service/), which keeps the adhan and reminders on time while the page is away. */
  var SVC = 'luna://tv.afnon.launcher.service/';
  /**
   * Named to the service in every message, so it opens this app for the call to prayer (the service once served
   * the Afnon app too): the adhan voice and the call's other settings are the launcher's own.
   */
  var APP_ID = 'tv.afnon.launcher';
  var SVG = 'http://www.w3.org/2000/svg', XLINK = 'http://www.w3.org/1999/xlink';
  var KEY = { LEFT: 37, UP: 38, RIGHT: 39, DOWN: 40, OK: 13, BACK: 461 };
  var FAJR = 0, SUNRISE = 1, DHUHR = 2, ASR = 3, MAGHRIB = 4, ISHA = 5;
  /** Minutes before a prayer when the arch switches to its approaching outline (Tokens.APPROACH_MIN). */
  var APPROACH_S = 15 * 60;
  /** How long after a prayer time the call or announcement may still happen (Reminders.CALL_WINDOW_MS). */
  var CALL_WINDOW_MS = 120000;
  /** "When the adhan ends" with no adhan playing: close after this instead (NowActivity.NO_ADHAN_CLOSE_MS). */
  var NO_ADHAN_CLOSE_MS = 60000;

  var started = Date.now();
  var stage = document.getElementById('stage');
  var html = document.documentElement;

  // In a desktop browser: the TV's objects stubbed, launch params from the query string.
  var PS = window.PalmSystem || {
    launchParams: JSON.stringify(queryParams()), locale: navigator.language, timeFormat: '',
    activate: function () {}, deactivate: function () {}, platformBack: function () {}
  };

  function queryParams() {
    var o = {};
    location.search.replace(/^\?/, '').split('&').forEach(function (kv) {
      if (!kv) return;
      var i = kv.indexOf('=');
      o[decodeURIComponent(i < 0 ? kv : kv.slice(0, i))] = i < 0 ? '1' : decodeURIComponent(kv.slice(i + 1));
    });
    return o;
  }

  // ---------------------------------------------------------------- luna

  var bridges = [];
  function luna(uri, params, cb) {
    if (!TV) {
      if (window.console) console.log('luna', uri, JSON.stringify(params || {}).slice(0, 200));
      if (cb) setTimeout(function () { cb({ returnValue: true, stub: true }); }, 0);
      return;
    }
    var b = new PalmServiceBridge();
    bridges.push(b);
    b.onservicecallback = function (m) {
      var i = bridges.indexOf(b);
      if (i >= 0) bridges.splice(i, 1);
      var r;
      try { r = JSON.parse(m); } catch (e) { r = { returnValue: false }; }
      if (cb) cb(r);
    };
    b.call(uri, JSON.stringify(params || {}));
  }
  function note(s) { luna(SVC + 'note', { text: s }); }
  /** A script error goes to the service's log (a few per start: one that repeats every second must not fill it). */
  var faults = 0;
  window.addEventListener('error', function (e) {
    if (e.message && ++faults <= 10) note('error: ' + e.message + ' (' + String(e.filename || '').split('/').pop() + ':' + e.lineno + ':' + e.colno + ')');
  });

  // ---------------------------------------------------------------- settings (localStorage "afnon")

  var DEFAULTS = {
    locale: 'system', digits: '', clock: 'system', city: 'cairo', method: null, madhab: 'shafi', hijri: 0,
    facing: -1, remind: 15, remindVoice: true, announce: true, adhan: true, callClose: 10,
    bells: [1, 0, 1, 1, 1, 1], voice: 'alafasy', voiceFajr: 'chebae_fajr', station: 'nablus', radioResume: true,
    radioDark: 0, night: false, liveQuality: 480, favs: null, favIcons: false,
    // The mosque Live starts with: the one last switched to, Makkah (0) until then.
    livePlace: 0,
    // Settings → Display: the colour scheme (THEMES), what the dim screen shows (SAVERS), whether the time stands under
    // a verse, and the last verse shown in each order ("surah:ayah").
    theme: 'lapis', saver: 'prayer', saverTime: true, saverVerse: '1:1', saverRevelation: '96:1',
    // Minutes added to Fajr, Sunrise, Dhuhr, Asr, Maghrib and Isha (Settings → Adjust the times).
    adjust: [0, 0, 0, 0, 0, 0],
    // Minutes before the current prayer's time ends for «أوشك وقت صلاة … على الانتهاء»; 0 is off.
    endRemind: 15,
    // Which voluntary fasts remind the evening before: one bit per switch (Prayer.fastKind).
    fasts: 127,
    // The fast's card once per prayer: its Hijri date and the prayer ("1448-6-13:4"); the first card per fast is
    // the full one (fastFull, its date), the later ones short. Home's chip is gold until opened (fastOpened).
    fasted: '', fastFull: '', fastOpened: '',
    // The day in detail's look: 0 half circle, 1 one prayer at a time, 2 day band (OK turns through them).
    dayShape: 0,
    // The prayers whose call turns the TV on from standby: one bit each, Fajr, Dhuhr, Asr, Maghrib, Isha.
    wake: 0,
    // Settings → Display → Screen and text size: percent, inches (0: what the TV says, else 55) and metres.
    textSize: 100, screenIn: 0, distance: 3,
    // Updates: by itself or on OK, test versions too, the last look (ms), the version Home offers with its notes, the
    // one put off («لاحقًا»), and the one whose chip was opened.
    updAuto: false, updDev: false, updChecked: 0, updOffer: '', updNotes: '', updLater: '', updSeen: ''
  };
  /** The very first start: Home then opens the text size once. */
  var FRESH = false;
  try { FRESH = localStorage.getItem('afnon') === null; } catch (e) { /* no storage: never asked */ }
  var LOCALES = ['system', 'ar', 'en', 'id'];
  /** Colour schemes (css/afnon.css, .th-…), with each one's ground and raised colour for its sample (openColours). */
  var THEMES = ['lapis', 'emerald', 'deep-emerald', 'turquoise', 'burgundy', 'plum', 'kiswa'];
  var SAMPLES = [['#0C1B33', '#1A3360'], ['#003C1F', '#015C32'], ['#012213', '#004027'], ['#002A33', '#044754'],
    ['#3A0F16', '#671826'], ['#30142E', '#562253'], ['#1B1B1B', '#353535']];
  /** The dim screen: the next prayer, the Quran's verses in either order, or one verse a day. */
  var SAVERS = ['prayer', 'mushaf', 'revelation', 'day'];
  var S = loadSettings();

  function loadSettings() {
    var o = {}, s = {};
    try { o = JSON.parse(localStorage.getItem('afnon') || '{}') || {}; } catch (e) { o = {}; }
    for (var k in DEFAULTS) s[k] = o[k] !== undefined ? o[k] : DEFAULTS[k];
    if (LOCALES.indexOf(s.locale) < 0) s.locale = DEFAULTS.locale;
    if (THEMES.indexOf(s.theme) < 0) s.theme = DEFAULTS.theme;
    if (SAVERS.indexOf(s.saver) < 0) s.saver = DEFAULTS.saver;
    if (!s.bells || s.bells.length !== 6) s.bells = DEFAULTS.bells.slice();
    if (!s.adjust || s.adjust.length !== 6) s.adjust = DEFAULTS.adjust.slice();
    return s;
  }
  function saveSettings() {
    try { localStorage.setItem('afnon', JSON.stringify(S)); } catch (e) { /* private mode: this session only */ }
  }

  // ---------------------------------------------------------------- language, clock, place

  var t, rtl, h24, city, clock;
  /** The text sizes offered (percent); 115 is the most every screen was checked at. */
  var TEXT_STEPS = [100, 108, 115];
  /** A size under 60px in the viewer's text size (as the stylesheet's own). */
  function fs(px) { return 'calc(' + px + 'px * var(--ts))'; }
  var tvLocale = String(PS.locale || navigator.language || 'en');

  function tvH24() {
    var f = String(PS.timeFormat || '');
    if (/24/.test(f)) return true;
    if (/12/.test(f)) return false;
    // The engine's first answer takes 55 ms of the start on the TV: kept for this language and this engine.
    var key = tvLocale + '|' + navigator.userAgent + '|', kept = localGet('afnon-h24') || '';
    if (kept.slice(0, -1) === key) return kept.slice(-1) === '1';
    var h = false;
    try { h = new Intl.DateTimeFormat(tvLocale, { hour: 'numeric' }).resolvedOptions().hour12 === false; } catch (e) { return false; }
    localSet('afnon-h24', key + (h ? '1' : '0'));
    return h;
  }

  /** Everything that follows from the settings: Text, direction, 12/24 h, the city and its clock. */
  function derive() {
    // Indonesian is "id", or "in" in its old code.
    var lang = S.locale !== 'system' ? S.locale : /^ar/i.test(tvLocale) ? 'ar' : /^(id|in)\b/i.test(tvLocale) ? 'id' : 'en';
    var ar = lang === 'ar';
    var eastern = S.digits === '' ? ar : S.digits === 'eastern';
    rtl = ar;
    h24 = S.clock === 'system' ? tvH24() : S.clock === '24';
    city = P.cityById(S.city);
    // cityclock=1 (desktop previews and screenshots): the city's own clock even where the browser has another zone.
    clock = launchParams().cityclock ? new P.Clock(city, false) : P.clockFor(city);
    // English is spelled the American way for a city in the United States, the British way elsewhere.
    t = new Text(ar, eastern, lang, city.countryEn === 'United States');
    t.cityName = t.cityOf(city);
    html.lang = lang;
    html.dir = ar ? 'rtl' : 'ltr';
    html.className = (h24 ? 'h24' : 'h12') + ' th-' + S.theme + (S.night ? ' night' : '') + (ar && !eastern ? ' latn' : '');
    html.style.setProperty('--ts', TEXT_STEPS.indexOf(S.textSize) < 0 ? 1 : S.textSize / 100);
  }

  /** Night mode: one class on <html> swaps the colour set (css/afnon.css); nothing is rebuilt. */
  function setNight(on) {
    S.night = !!on;
    saveSettings();
    html.classList.toggle('night', S.night);
    if (home.nightIcon) {
      setIcon(home.nightIcon, S.night ? 'sun' : 'night');
      setText(home.nightName, S.night ? t.nightOff() : t.nightOn());
    }
    if (cur === home.night) home.night._focus();
    if (screen === set) refreshSettings();
  }

  function method() { return S.method || city.method; }

  // ---------------------------------------------------------------- the prayer day (PrayerDay.java)

  /** The Umm al-Qura date of a calendar day (month 0-based), as Android's ICU IslamicCalendar gives it. */
  var hijriOf = P.hijriOf;

  /** One moment's view of the day: the six times, the current and next prayer, Friday, Ramadan, the Qibla. */
  function dayAt(now) {
    var s = { method: method(), madhab: S.madhab, adjust: S.adjust };
    // In a northern summer (Zurich's June) Isha comes after midnight: until then it is still yesterday's day.
    var late = now < P.timesFor(s, clock, now, -1)[ISHA] ? -1 : 0;
    var today = P.timesFor(s, clock, now, late), tomorrow = P.timesFor(s, clock, now, late + 1);
    var times = today.slice(), latest = -1, next = -1, i;
    for (i = 0; i < 6; i++) if (times[i] <= now) latest = i;
    for (i = 0; i < 6; i++) if (i !== SUNRISE && times[i] > now) { next = i; break; }
    if (next < 0) { next = FAJR; times[FAJR] = tomorrow[FAJR]; }
    var wall = clock.wall(late ? clock.dayStart(now, -1) + 43200000 : now);
    // The Hijri day begins at Maghrib: from then until midnight the date and weekday are the next day's (Friday
    // evening is ليلة السبت). Ramadan follows it, so its first night has a suhoor and the night of Eid has none.
    var eve = now >= today[MAGHRIB] ? 1 : 0;
    var h = hijriOf(wall.getUTCFullYear(), wall.getUTCMonth(), wall.getUTCDate() + eve + (S.hijri | 0));
    var weekday = (wall.getUTCDay() + eve) % 7;
    // The calendar day itself is fasted (30 Sha'ban's Maghrib is no iftar), and so is the next one.
    function fasted(days) { return hijriOf(wall.getUTCFullYear(), wall.getUTCMonth(), wall.getUTCDate() + days + (S.hijri | 0)).month === 8; }
    var toRamadan = P.daysToRamadan(wall.getUTCFullYear(), wall.getUTCMonth(), wall.getUTCDate() + eve + (S.hijri | 0));
    return {
      times: times, nowIndex: latest === SUNRISE ? -1 : latest, nextIndex: next, nextTime: times[next],
      suhoorEnd: today[FAJR] > now ? today[FAJR] : tomorrow[FAJR],
      // Jumu'ah is the Friday noon prayer: it names Dhuhr on Friday until its Maghrib, when the Hijri Saturday
      // begins and the strip says الظهر again (Afnon's TCL build). Surat al-Kahf follows the Hijri Friday,
      // Thursday's Maghrib to Friday's.
      friday: wall.getUTCDay() === 5 && !eve, kahf: weekday === 5, weekday: weekday,
      hijriDay: h.day, hijriMonth: h.month, hijriYear: h.year, ramadan: h.month === 8, toRamadan: toRamadan,
      ramadanDay: fasted(0), ramadanTomorrow: fasted(1),
      qibla: P.qibla(city.lat, city.lng), wall: wall
    };
  }

  /** Whether a prayer's adhan comes: the adhan is on, and so is the prayer's own bell. */
  function adhanIsOn(i) { return !!(S.adhan && S.bells[i]); }

  function names(day) {
    var n = t.prayerNames();
    if (day.friday) n[DHUHR] = t.jumuah();
    return n;
  }
  /** The Hijri date with its weekday, which turns at Maghrib with it ("السبت 13 جمادى الأولى 1448 هـ"). */
  function hijriText(day) {
    return t.d(t.weekdays()[day.weekday] + ' ' + day.hijriDay + ' ' + t.hijriMonths()[day.hijriMonth] + ' ' +
      day.hijriYear + t.hijriSuffix());
  }

  // ---------------------------------------------------------------- DOM helpers

  function el(tag, cls, parent, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  /** Places at a design rect measured from the start edge, so Arabic mirrors it (Screen.place). */
  function place(e, x, y, w, h) {
    e.style.position = 'absolute';
    e.style.top = y + 'px';
    e.style[rtl ? 'right' : 'left'] = x + 'px';
    if (w != null) e.style.width = w + 'px';
    if (h != null) e.style.height = h + 'px';
    return e;
  }
  /** Measured from the end edge (Screen.placeEnd). */
  function placeEnd(e, inset, y, w, h) {
    e.style.position = 'absolute';
    e.style.top = y + 'px';
    e.style[rtl ? 'left' : 'right'] = inset + 'px';
    if (w != null) e.style.width = w + 'px';
    if (h != null) e.style.height = h + 'px';
    return e;
  }
  /** Changes a text only when it differs, as one text node. */
  function setText(e, s) {
    s = s == null ? '' : String(s);
    if (e._t === s) return;
    e._t = s;
    if (e.childNodes.length === 1 && e.firstChild.nodeType === 3) e.firstChild.nodeValue = s;
    else e.textContent = s;
  }
  function svgEl(tag, attrs, parent) {
    var e = document.createElementNS(SVG, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function icon(name, size, stroke, extra) {
    var s = svgEl('svg', { viewBox: '0 0 24 24', 'class': 'ic' + (extra ? ' ' + extra : ''), width: size, height: size });
    s.style.strokeWidth = stroke;
    var u = svgEl('use', {}, s);
    u.setAttributeNS(XLINK, 'href', '#i-' + name);
    return s;
  }
  function setIcon(s, name) {
    if (s._i === name) return;
    s._i = name;
    s.firstChild.setAttributeNS(XLINK, 'href', '#i-' + name);
  }
  /** A clock time: the digits and, in 12-hour, a smaller marker (ص/م, AM/PM). */
  function timeEl(parent, cls) {
    var e = el('span', cls, parent);
    e.appendChild(document.createTextNode(''));
    el('span', 'm', e).appendChild(document.createTextNode(''));
    return e;
  }
  function setTime(e, ms) {
    var p = t.clockParts(clock.wall(ms), h24);
    var key = p.hm + '|' + p.marker;
    if (e._t === key) return;
    e._t = key;
    e.firstChild.nodeValue = p.marker ? p.hm + ' ' : p.hm;
    e.lastChild.firstChild.nodeValue = p.marker;
  }
  function clockText(ms) { return t.clock(clock.wall(ms), h24); }

  /** The key hints along the bottom, 40px apart. */
  function hintsEl(parent, x, y) {
    var e = place(el('div', 'hints', parent), x, y);
    for (var i = 0; i < 3; i++) el('span', null, e);
    return e;
  }
  function setHints(e, list) {
    for (var i = 0; i < e.childNodes.length; i++) {
      var s = e.childNodes[i];
      setText(s, list[i] || '');
      s.style.display = list[i] ? '' : 'none';
    }
  }

  /**
   * One line at px (in the viewer's text size), or as much smaller as room asks, down to floor; only then is it cut.
   * Measured on a canvas, so nothing is laid out. font: "500 Xpx Alexandria". Until the font has loaded the widths are
   * the fallback's, so what is built before that is fitted again then (refit).
   */
  var fitted = [];
  function fit(e, px, floor, room, font) {
    var ts = TEXT_STEPS.indexOf(S.textSize) < 0 ? 1 : S.textSize / 100, size = px * ts, s = e.textContent;
    e._fit = [px, floor, room, font];
    if (fitted && fitted.indexOf(e) < 0) fitted.push(e);
    while (size > floor && fontWidth(s, size, font) > room - 1) size = Math.max(floor, size - 0.5);
    e.style.fontSize = size === px * ts ? '' : size + 'px';
  }
  function refit() {
    var list = fitted || [];
    fitted = null;
    list.forEach(function (e) { if (e._fit && document.body.contains(e)) fit(e, e._fit[0], e._fit[1], e._fit[2], e._fit[3]); });
  }
  function fontWidth(s, px, font) {
    textWidth('', px);   // makes the canvas
    measure.font = font.replace('X', px);
    return measure.measureText(s).width;
  }
  /** Time left without seconds, rounded up as on Home. */
  function leftText(whenMs, nowMs) { return Text.durationUp(Text.secondsUntil(whenMs, nowMs)); }
  /** The fast's weekday for fastHome: null once the Hijri date shown beside it has turned to that day. */
  function fastDay(d, f) { return d.weekday === f.weekday ? null : f.weekday; }

  // ---------------------------------------------------------------- focus

  var cur = null;
  function focus(e) {
    if (!e || cur === e) return;
    if (opening) { still(cur); still(e); }
    if (cur) cur.classList.remove('f');
    cur = e;
    e.classList.add('f');
    if (e._focus) e._focus();
  }
  function blur() {
    if (cur) cur.classList.remove('f');
    cur = null;
  }
  /** Whether focus can go back to e: still on the page and on screen (a card may have closed, a list or tile gone). */
  function usable(e) {
    return !!e && document.body.contains(e) && !e.closest('.screen:not(.on)') && !!e.offsetParent && e.style.visibility !== 'hidden';
  }

  // ---------------------------------------------------------------- what comes up by itself

  /**
   * The call to prayer, and Home's reminder and fasting cards, come up by themselves. For this long the keys do nothing there and
   * no button is lit: they were meant for what was on. An OK pressed just then stopped the adhan as it began, or closed a card
   * unread (Afnon's Screen.PAUSE_MS). For a call that opens before its screen is seen, it starts again then (reveal,
   * visibilitychange).
   */
  var PAUSE_MS = 2500;
  /** What gets the focus once the pause is over; null when there is no pause. */
  var pauseFor = null, pauseTimer = 0;
  function pauseKeys(e) {
    blur();
    pauseFor = e;
    clearTimeout(pauseTimer);
    pauseTimer = setTimeout(function () {
      var to = pauseFor;
      pauseFor = null;
      if (usable(to)) focus(to);
    }, PAUSE_MS);
  }

  /**
   * The second half of a double press: for this long after a screen, a list, a card, the call or a dark screen comes or goes, OK and
   * clicks do nothing, as they were meant for what was there. They installed an update from its chip, switched every adhan off, or
   * opened an app nobody had chosen. After something that went by itself it is longer: that press was on its way.
   */
  var DOUBLE_MS = 400, GONE_MS = 1000, settled = { at: 0, drawn: 0, n: 0, off: 0 };
  /** Counted from when it has been drawn once: on a TV that can take longer than the pause itself, and the press waits behind it. */
  function settle(ms) {
    var n = ++settled.n;
    function from() { settled.at = Math.max(settled.at, performance.now() + (ms || DOUBLE_MS)); }
    from();
    settled.drawn = performance.now() + 2000;   // at the latest
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        if (n <= settled.off) return;
        from();
        if (n === settled.n) settled.drawn = 0;
      });
    });
  }
  function settling() { return performance.now() < Math.max(settled.at, settled.drawn); }
  /** What an arrow brings is no half of a double press. */
  function unsettle() { settled.at = settled.drawn = 0; settled.off = settled.n; }

  // ---------------------------------------------------------------- screens

  var screens = {}, screen = null;
  /** Home is built but not laid out until its fonts are in (see reveal, at the start). */
  var waiting = false;
  /** Called when the first app list and its icons are in: the first screen waits for them too. */
  var listed = null;
  /** No transitions on e until it has been drawn once: a new screen appears as it is (css .still). */
  var opening = false;
  function still(e) {
    if (!e || e.classList.contains('still')) return;
    e.classList.add('still');
    requestAnimationFrame(function () { requestAnimationFrame(function () { e.classList.remove('still'); }); });
  }
  function show(name) {
    var s = screens[name];
    if (!s.built) { s.build(); s.built = true; }
    opening = screen !== s;
    if (opening) still(s.el);
    if (screen && screen !== s) {
      screen.el.classList.remove('on');
      if (screen.hide) screen.hide();
    }
    screen = s;
    s.el.classList.add('on');
    if (s.show) s.show();
    if (opening) settle();
    opening = false;
    tellService();
    tick(true);
  }

  // ---------------------------------------------------------------- the arch (Screen.buildArch)

  /** The mihrab: a 600×900 pointed arch at scale k (design/Home.dc.html path). */
  function archD(k) {
    function p(x, y) { return (x * k).toFixed(1) + ' ' + (y * k).toFixed(1); }
    return {
      outer: 'M' + p(0, 900) + 'L' + p(0, 330) + 'C' + p(0, 170) + ' ' + p(140, 70) + ' ' + p(300, 0) +
        'C' + p(460, 70) + ' ' + p(600, 170) + ' ' + p(600, 330) + 'L' + p(600, 900) + 'Z',
      inner: 'M' + p(18, 900) + 'L' + p(18, 334) + 'C' + p(18, 184) + ' ' + p(150, 92) + ' ' + p(300, 22) +
        'C' + p(450, 92) + ' ' + p(582, 184) + ' ' + p(582, 334) + 'L' + p(582, 900)
    };
  }
  function archSvg(parent, x, y, w, h, k, cls) {
    var s = svgEl('svg', { width: w, height: h, 'class': 'arch' + (cls ? ' ' + cls : '') }, parent);
    s.style.overflow = 'hidden';
    var d = archD(k);
    svgEl('path', { d: d.outer, 'class': 'fillp' }, s);
    svgEl('path', { d: d.inner, 'class': 'inner' }, s);
    svgEl('path', { d: d.outer, 'class': 'edge' }, s);
    place(s, x, y);
    return s;
  }

  function buildArch(parent, infoTop, subSize, subGap, sub2Color, sub2Gap) {
    var a = { state: '' };
    a.svg = archSvg(parent, 96, 120, 600, 900, 1, '');
    var verse = place(el('div', 'sacred verse center', parent), 156, 238, 480);
    verse.style.whiteSpace = 'pre-line';
    verse.textContent = 'إِنَّ الصَّلَاةَ كَانَتْ\nعَلَى الْمُؤْمِنِينَ\nكِتَابًا مَّوْقُوتًا';
    var ref = place(el('div', 'mist center', parent, t.ref()), 156, 410, 480);
    ref.style.fontSize = fs(20);
    var rule = place(el('div', null, parent), 336, 460, 120, 2);
    rule.style.background = 'var(--gold)';
    rule.style.opacity = '0.6';
    var info = place(el('div', 'archinfo', parent), 136, infoTop, 520);
    a.label = el('div', 'lbl caps mist', info);
    a.name = el('div', 'name dispb', info);
    a.count = el('div', 'count disp num tnum ltr', info);
    a.sub = el('div', 'sub', info);
    a.sub.style.fontSize = fs(subSize);
    a.sub.style.marginTop = subGap + 'px';
    a.sub2 = el('div', 'sub2', info);
    a.sub2.style.color = sub2Color;
    a.sub2.style.marginTop = sub2Gap + 'px';
    return a;
  }

  /** mm:ss under an hour at 150px, h:mm:ss above at 120px; gold-200 outline inside the last 15 minutes. */
  /**
   * calm (Home, a screen always on in the room): the seconds show only in the last APPROACH_S, when the arch turns
   * to its approaching gold; before that the count is h:mm (0:39 too), rounded up, so nothing moves every second
   * (Afnon's design review). Prayer day keeps its seconds.
   */
  function renderCountdown(a, day, now, focused, calm) {
    var left = Text.secondsUntil(day.nextTime, now);
    var seconds = !calm || left <= APPROACH_S, shown = seconds ? left : Math.ceil(left / 60) * 60;
    var count = t.d(seconds ? Text.duration(left, true)
      : Math.floor(shown / 3600) + ':' + ('0' + Math.floor((shown % 3600) / 60)).slice(-2));
    setText(a.count, count);
    var hours = shown >= 3600;
    if (a.hours !== hours) { a.hours = hours; a.count.classList.toggle('h', hours); a.head = null; }
    // Marcellus has no tabular digits (its 0 is nearly three 1s wide), so a centred countdown would sway every
    // second. It starts where the text is centred with average-width seconds, set again only when something
    // before the seconds changes: a digit that isn't changing never moves (Screen.renderCountdown).
    if (!marcellusDigits()) {
      if (a.head !== '') { a.head = ''; a.count.style.paddingLeft = ''; a.count.style.fontSize = ''; }
    } else {
      // Without seconds nothing moves, so its own width centres it (10:00 is much wider than the average).
      var head = seconds ? count.slice(0, -2) : count + ' ';
      if (head !== a.head) {
        // Ten hours or more ("10:00:00" is 575px at 120px) would overflow the 520px arch: a little smaller until it
        // fits (Afnon's TCL fix). Measured with the minutes and seconds as zeros, the widest digit in Marcellus, so
        // the size changes at most when the hour does, never every second.
        var px = hours ? 120 : 150, zeros = textWidth(count.replace(/[0-9]{2}:[0-9]{2}$/, '00:00'), px);
        if (zeros > 500) px = Math.floor(px * 500 / zeros);
        a.count.style.fontSize = px === (hours ? 120 : 150) ? '' : px + 'px';
        var w = seconds ? textWidth(head, px) + textWidth('0123456789', px) / 5 : textWidth(count, px);
        // Zeros are far wider than the average: 10:00 centred for the average would lose the end of its last one.
        var most = seconds ? textWidth(head + '00', px) : w;
        a.count.style.paddingLeft = Math.max(0, Math.round(Math.min((520 - w) / 2, 520 - most - 1))) + 'px';
        // Until the font has loaded, the width is the fallback's: measure again next second.
        a.head = document.fonts && document.fonts.status !== 'loaded' ? null : head;
      }
    }
    var st = left <= APPROACH_S ? 'near' : focused ? 'focused' : '';
    if (a.state !== st) { a.state = st; a.svg.setAttribute('class', 'arch ' + st); }
    return left;
  }

  /** Whether the big numbers are in Marcellus: English, or Arabic with Western digits (html.latn). */
  function marcellusDigits() { return !t.ar || !t.eastern; }

  var measure = null;
  /** The width of s in Marcellus (Amiri for what it lacks) at px, from a canvas: no layout. */
  function textWidth(s, px) {
    if (!measure) measure = document.createElement('canvas').getContext('2d');
    measure.font = px + 'px Marcellus, Amiri, serif';
    return measure.measureText(s).width;
  }

  // ---------------------------------------------------------------- sound: one radio player, one for the rest

  var radioA = document.getElementById('radioPlayer');
  var soundA = document.getElementById('soundPlayer');

  var Radio = { OFF: 0, CONNECTING: 1, PLAYING: 2, RETRYING: 3, PAUSED: 4, state: 0, wanted: false, failures: 0, timer: 0, since: 0, gen: 0, listeners: [] };

  function stationIndex() {
    for (var i = 0; i < DATA.STATIONS.length; i++) if (DATA.STATIONS[i].id === S.station) return i;
    return 0;
  }
  function station() { return DATA.STATIONS[stationIndex()]; }

  function radioSet(s) {
    if (Radio.state === s) return;
    Radio.state = s;
    for (var i = 0; i < Radio.listeners.length; i++) Radio.listeners[i](s);
  }
  function radioRelease() {
    clearTimeout(Radio.timer);
    Radio.gen++;
    if (radioA.getAttribute('src')) {
      radioA.pause();
      radioA.removeAttribute('src');
      radioA.load();
    }
  }
  function radioConnect() {
    clearTimeout(Radio.timer);
    if (!Radio.wanted) return;
    radioRelease();
    radioSet(Radio.failures ? Radio.RETRYING : Radio.CONNECTING);
    Radio.since = Date.now();
    Radio.moves = 0;
    radioA.src = station().url;
    // Only this connection's own failure: play() of the station before it is rejected too (AbortError) when another
    // is picked while it was still connecting, and that made the new one wait 3 s and connect again.
    var gen = Radio.gen, p = radioA.play();
    if (p && p.catch) p.catch(function (e) { if (Radio.wanted && gen === Radio.gen) radioRetry('play: ' + e.name); });
    // A stream that never starts counts as a drop.
    Radio.timer = setTimeout(function () { if (Radio.state !== Radio.PLAYING) radioRetry('no sound after 25 s'); }, 25000);
  }
  /** Waits a little longer each time (3 s, 6 s … up to 30 s) and tries again, for as long as it is wanted. */
  function radioRetry(why) {
    radioRelease();
    if (!Radio.wanted) return;
    Radio.failures++;
    note('radio ' + station().id + ' retry ' + Radio.failures + ': ' + why);
    radioSet(Radio.RETRYING);
    Radio.timer = setTimeout(radioConnect, Math.min(30000, 3000 * Radio.failures));
  }
  function radioStart() {
    if (Radio.wanted) return;
    liveStop();
    Radio.wanted = true;
    Radio.failures = 0;
    radioConnect();
  }
  function radioStop() {
    Radio.wanted = false;
    radioRelease();
    radioSet(Radio.OFF);
  }
  function radioToggle() { if (Radio.wanted) radioStop(); else radioStart(); }
  /** The adhan (or a preview) takes the sound: a live stream can't pause, so drop it and reconnect later. */
  function radioHold() {
    if (!Radio.wanted || Radio.state === Radio.PAUSED) return false;
    radioRelease();
    radioSet(Radio.PAUSED);
    return true;
  }
  function radioResume(resume) {
    if (Radio.state !== Radio.PAUSED) return;
    if (resume) { Radio.failures = 0; radioConnect(); } else radioStop();
  }
  function radioSwitch(i) {
    S.station = DATA.STATIONS[i].id;
    saveSettings();
    if (Radio.wanted) { Radio.failures = 0; radioConnect(); }
    for (var k = 0; k < Radio.listeners.length; k++) Radio.listeners[k](Radio.state);
  }
  radioA.addEventListener('playing', function () {
    if (!Radio.wanted) return;
    clearTimeout(Radio.timer);
    if (Radio.state !== Radio.PLAYING) note('radio ' + station().id + ' playing after ' + ((Date.now() - Radio.since) / 1000).toFixed(1) + ' s');
    Radio.failures = 0;
    radioSet(Radio.PLAYING);
  });
  radioA.addEventListener('error', function () {
    if (!Radio.wanted || !radioA.getAttribute('src') || !radioA.error) return;
    radioRetry('error ' + radioA.error.code);
  });
  // A live stream never ends; if it does, the connection dropped.
  radioA.addEventListener('ended', function () { if (Radio.wanted) radioRetry('ended'); });

  /**
   * A stream can stop without an error or an end (the network drops): the player just waits, and the radio stayed
   * silent with «على الهواء» on screen. Called once a second while w (Radio or Live) plays: true once its position has
   * stood still for STALL_S. Only after it was seen moving, for a stream whose position the TV doesn't report.
   */
  var STALL_S = 20;
  function stalled(w, media) {
    var at = media.currentTime;
    if (at !== w.at) { w.at = at; w.moves = (w.moves || 0) + 1; w.still = 0; return false; }
    return ++w.still >= STALL_S && w.moves > 5;
  }
  function streamWatch() {
    if (Radio.state === Radio.PLAYING && stalled(Radio, radioA)) radioRetry('stalled');
    if (Live.state === Live.PLAYING && Live.v) {
      if (stalled(Live, Live.v)) liveFail('stalled');
      else if (++Live.good === 30) Live.tries = 0;
    }
  }

  var Sound = { kind: null, onEnd: null, gen: 0 };
  /** The adhan, a voice preview or a spoken clip, on the second player. onEnd(ok) when it ends or fails. */
  function playSound(url, kind, onEnd) {
    stopSound();
    Sound.kind = kind;
    Sound.onEnd = onEnd || null;
    soundA.src = url;
    // This sound's own failure only: the one it replaced is rejected too (AbortError), after this one has started,
    // and stopped it (moving quickly down the adhan voices left silence).
    var gen = ++Sound.gen, p = soundA.play();
    if (p && p.catch) p.catch(function (e) { if (Sound.kind && gen === Sound.gen) { note('sound ' + kind + ' failed: ' + e.name); soundDone(false); } });
  }
  function stopSound() {
    if (!Sound.kind) return;
    Sound.kind = null;
    Sound.onEnd = null;
    soundA.pause();
    soundA.removeAttribute('src');
    soundA.load();
    soften(1);
  }
  /** The radio's or Live's volume, lowered under a spoken line. */
  function soften(v) {
    radioA.volume = v;
    if (Live.v) Live.v.volume = v;
  }
  function soundDone(ok) {
    var cb = Sound.onEnd;
    stopSound();
    if (cb) cb(ok);
  }
  soundA.addEventListener('ended', function () { if (Sound.kind) soundDone(true); });
  soundA.addEventListener('playing', function () {
    if (Sound.kind && Sound.kind !== 'clip') note('sound ' + Sound.kind + ' playing ' + String(soundA.getAttribute('src')).split('/').pop() + ' (' + Math.round(soundA.duration || 0) + ' s long)');
  });
  soundA.addEventListener('error', function () { if (Sound.kind && soundA.getAttribute('src') && soundA.error) soundDone(false); });

  /**
   * A spoken line (Announce.java): before_/now_/end_ + the prayer, jumuah for Friday Dhuhr. The radio or Live is lowered.
   * Jumu'ah is said with Dhuhr's recordings for now (JUMUAH_CLIPS, as in the service): Lutfi Khamis recorded
   * Dhuhr's lines, and Jumu'ah's own are still the old computer voice. There is no end_jumuah at all.
   */
  var CLIPS = ['fajr', null, 'dhuhr', 'asr', 'maghrib', 'isha'];
  var JUMUAH_CLIPS = false;
  // The reminder before the prayer says «حان الآن» in Lutfi Khamis's voice (BEFORE_AS_NOW, as in the service), the
  // maintainer's choice over «اقترب موعد» (the old computer voice).
  var BEFORE_AS_NOW = true;
  function speak(kind, prayer, friday) {
    var name = CLIPS[prayer];
    if (!name || (Sound.kind && Sound.kind !== 'clip')) return;
    if (kind === 'before_' && BEFORE_AS_NOW) kind = 'now_';
    if (JUMUAH_CLIPS && friday && prayer === DHUHR && kind !== 'end_') name = 'jumuah';
    // Lowered after it starts: a clip that replaces another first ends that one, which brings the radio back up.
    playSound('sounds/announce/' + kind + name + '.wav', 'clip');
    soften(0.3);
  }

  // ---------------------------------------------------------------- live from Makkah and Madinah (Live.java)

  /**
   * The live video from Makkah and Madinah for Home's panel: Aloula's (aloula.sba.sa, the Saudi Broadcasting
   * Authority) Quran channel (7) and Sunnah channel (6), H.264 and AAC over HLS, which webOS plays in a <video>.
   * Each start asks Aloula's player API for a fresh master playlist (its token lasts minutes, so it is never kept),
   * takes the rendition for the saved quality (S.liveQuality, else the nearest below) and, when it answers, that
   * rendition's live list (three segments) in place of its six-hour DVR list (~3600, 300 KB, read every few
   * seconds). The CDN ties each rendition to the User-Agent that read the master; here both are the page's own.
   * A failure or a drop connects again after 2, 5 and 10 s, then says so. The <video> exists only while one plays, so a stopped one holds no decoder.
   * Its picture is on Home; its sound goes on in the other screens and with the picture folded away (Live.folded). Its Stop button
   * ends it, and so does leaving Afnon or starting the radio; the call to prayer only pauses it.
   */
  var Live = {
    OFF: 0, CONNECTING: 1, PLAYING: 2, FAILED: 3, PAUSED: 4, CHANNELS: [7, 6],
    API: 'https://aloula.faulio.com/api/v1.1/channels/',
    state: 0, place: -1, gen: 0, renditions: [], height: 0, v: null, timer: 0, since: 0, full: false, folded: false,
    switching: false, refetched: false, tries: 0, had: false, good: 0, listeners: []
  };
  /** Seconds before each new try. */
  var LIVE_AGAIN = [2, 5, 10];

  /** own: one of the app's own files, which the TV answers with status 0 (file://). */
  function liveGet(url, cb, own) {
    var x = new XMLHttpRequest();
    x.open('GET', url);
    x.timeout = 8000;
    x.onload = function () { cb(x.status === 200 || own && x.status === 0 && x.responseText ? x.responseText : null); };
    x.onerror = x.ontimeout = function () { cb(null); };
    try { x.send(); } catch (e) { cb(null); }
  }
  function liveSet(s) {
    Live.state = s;
    for (var i = 0; i < Live.listeners.length; i++) Live.listeners[i](s);
  }
  /** The rendition of that height, or the nearest below it, or the lowest there is (renditions lowest first). */
  function liveChoose(h) {
    var pick = Live.renditions[0];
    Live.renditions.forEach(function (r) { if (r.height <= h && r.height > pick.height) pick = r; });
    return pick;
  }

  /** Which of the two is on (0 or 1), also while it connects or waits for the adhan; -1 for none. */
  function liveHeard() { return Live.state === Live.FAILED ? -1 : Live.place; }
  /** Its picture is on the screen: someone is watching it. */
  function liveShown() { return liveHeard() >= 0 && screen === home && !Live.folded; }

  /** Stops whatever plays (the radio too) and starts Makkah (0) or Madinah (1), with its picture. */
  function liveStart(which) {
    liveRelease();
    if (Radio.wanted) radioStop();
    Live.place = which;
    Live.folded = false;
    liveConnect();
  }
  /** The adhan (or a preview) takes the sound: a live stream can't pause, so it lets go and connects again after, as the radio. */
  function liveHold() {
    if (Live.state !== Live.CONNECTING && Live.state !== Live.PLAYING) return false;
    liveRelease();
    liveSet(Live.PAUSED);
    return true;
  }
  function liveResume(resume) {
    if (Live.state !== Live.PAUSED) return;
    if (resume) liveConnect(); else liveStop();
  }
  function liveConnect() {
    Live.renditions = [];
    Live.height = 0;
    Live.switching = Live.refetched = Live.had = false;
    Live.tries = 0;
    Live.since = Date.now();
    liveSet(Live.CONNECTING);
    liveFetch(S.liveQuality);
  }

  /** Reads a fresh master playlist and its renditions, then plays the one for quality. */
  function liveFetch(quality) {
    var gen = ++Live.gen, ch = Live.CHANNELS[Live.place];
    liveGet(Live.API + ch + '/player', function (body) {
      if (gen !== Live.gen) return;
      var master = null;
      try { master = JSON.parse(body).streams.hls; } catch (e) { /* below */ }
      if (!master) return liveFail('no address from Aloula');
      liveGet(master, function (m) {
        if (gen !== Live.gen) return;
        var list = [], lines = String(m || '').split('\n');
        for (var i = 0; i + 1 < lines.length; i++) {
          var info = lines[i], uri = lines[i + 1].trim();
          if (info.indexOf('#EXT-X-STREAM-INF:') !== 0 || !uri || uri.charAt(0) === '#') continue;
          var h = /RESOLUTION=\d+x(\d+)/.exec(info), b = /(?:^|[:,])BANDWIDTH=(\d+)/.exec(info);
          list.push({ height: h ? +h[1] : 0, bandwidth: b ? +b[1] : 0, url: new URL(uri, master).toString() });
        }
        if (!m) return liveFail('no master playlist');
        if (!list.length) list.push({ height: 0, bandwidth: 0, url: master });
        list.sort(function (x, y) { return x.height - y.height; });
        var dvr = '/chunks_dvr.m3u8', liveList = '/chunks.m3u8';
        function play() {
          Live.renditions = list;
          var r = liveChoose(quality);
          Live.height = r.height;
          liveLoad(r.url);
        }
        if (list[0].url.indexOf(dvr) < 0) return play();
        liveGet(list[0].url.replace(dvr, liveList), function (l) {
          if (gen !== Live.gen) return;
          if (l && l.indexOf('#EXTM3U') === 0) list.forEach(function (x) { x.url = x.url.replace(dvr, liveList); });
          play();
        });
      });
    });
  }

  /** Plays url on the panel's <video>, made now if there is none. */
  function liveLoad(url) {
    var gen = ++Live.gen, v = Live.v;
    if (!v) {
      // Under the panel's message and full-screen hint.
      v = Live.v = document.createElement('video');
      home.panel.insertBefore(v, home.panel.firstChild);
      v.addEventListener('playing', function () {
        if (Live.v !== v || Live.state === Live.PLAYING) return;
        clearTimeout(Live.timer);
        note('live ' + Live.CHANNELS[Live.place] + ' ' + Live.height + 'p playing after ' + ((Date.now() - Live.since) / 1000).toFixed(1) + ' s');
        Live.switching = Live.refetched = false;
        Live.had = true;
        Live.good = 0;
        liveSet(Live.PLAYING);
      });
      v.addEventListener('error', function () {
        if (Live.v !== v || !v.getAttribute('src')) return;
        // A rendition's token may have run out: a fresh master, once, for the quality just picked.
        if (Live.switching && !Live.refetched) { Live.refetched = true; liveFetch(Live.height); }
        else liveFail('error ' + (v.error ? v.error.code : '?'));
      });
      // A live stream never ends; if it does, the connection dropped.
      v.addEventListener('ended', function () { if (Live.v === v) liveFail('ended'); });
    }
    clearTimeout(Live.timer);
    Live.moves = 0;
    Live.timer = setTimeout(function () { if (gen === Live.gen && Live.state !== Live.PLAYING) liveFail('no picture after 20 s'); }, 20000);
    v.src = url;
    var p = v.play();
    if (p && p.catch) p.catch(function (e) { if (gen === Live.gen && e.name !== 'AbortError') liveFail('play: ' + e.name); });
  }

  /** Another quality (a picture height), saved for next time; a playing stream moves to it at once. */
  function liveQuality(h) {
    S.liveQuality = h;
    saveSettings();
    if (!Live.v || !Live.renditions.length) return;
    var r = liveChoose(h);
    if (r.height === Live.height) return;
    Live.height = r.height;
    Live.switching = true;
    Live.since = Date.now();
    liveSet(Live.CONNECTING);
    liveLoad(r.url);
  }

  function liveRelease() {
    Live.gen++;
    clearTimeout(Live.timer);
    var v = Live.v;
    if (!v) return;
    Live.v = null;
    v.pause();
    v.removeAttribute('src');
    v.load();
    if (v.parentNode) v.parentNode.removeChild(v);
  }
  /**
   * Couldn't play, or dropped: everything is released and a fresh address asked for after 2, 5 and 10 s; after the
   * third the panel says so until OK tries again or it is stopped. Half a minute of playing starts the count again.
   */
  function liveFail(why) {
    note('live ' + Live.CHANNELS[Live.place] + ' failed: ' + why + (Live.tries < LIVE_AGAIN.length ? ', again in ' + LIVE_AGAIN[Live.tries] + ' s' : ''));
    liveRelease();
    if (Live.tries >= LIVE_AGAIN.length) return liveSet(Live.FAILED);
    Live.switching = Live.refetched = false;
    liveSet(Live.CONNECTING);
    Live.timer = setTimeout(function () { Live.since = Date.now(); liveFetch(S.liveQuality); }, LIVE_AGAIN[Live.tries++] * 1000);
  }
  /** Stops and releases everything; Home's strip and apps come back. */
  function liveStop() {
    if (Live.place < 0) return;
    liveRelease();
    Live.place = -1;
    liveSet(Live.OFF);
  }

  // ---------------------------------------------------------------- Home (MainActivity)

  var home = screens.home = {
    lastMinute: -1, day: null, shift: 0, archFocused: false, lastRadio: null, card: null,
    build: buildHome,
    // Back from another screen: the focus where it was left (the gear, a tile, All apps), else the arch's button.
    show: function () {
      var from = home.from;
      home.from = null;
      focus(home.card ? home.cardOk : usable(from) ? from : home.foot);
    },
    hide: function () { home.from = home.card ? null : cur; }
  };

  function buildHome() {
    var e = home.el = el('div', 'screen', stage);
    e.id = 'home';
    home.arch = buildArch(e, 488, 26, 12, 'var(--gold2)', 8);

    var foot = home.foot = place(el('div', 't archfoot', e), 176, 904, 440, 72);
    foot.appendChild(icon('compass', 30, 1.8));
    home.footText = el('span', null, foot, t.today());
    foot._ok = function () { if (home.setClock) launchApp('com.palm.app.settings'); else openDay(); };

    var when = place(el('div', 'col when', e), 760, 56);
    home.clock = timeEl(when, 'clock disp num tnum');
    // Under the clock the Hijri date (with the city) first, then the Gregorian, smaller and in mist.
    home.date1 = el('div', null, when);
    home.date1.style.marginTop = '6px';
    home.date2 = el('div', 'mist gline', when);
    home.date2.style.cssText = 'margin-top:6px;font-size:' + fs(24) + ';min-height:48px';
    home.greg = el('span', null, home.date2);
    // From a fast's first card until its Fajr, a chip on the Gregorian date's line («غدًا الاثنين: ثاني الأيام
    // البيض»), gold until opened; OK shows the card again (Afnon's Home chip, DESIGN.md's Courtyard Order Rule). Up
    // from the favourites, Down from the header.
    var chip = home.fastChip = el('div', 't fchip', home.date2);
    home.fastChipIcon = chip.appendChild(icon('moon', 28, 1.8));
    home.fastChipText = el('span', null, chip);
    chip.style.display = 'none';
    chip._ok = function () {
      var f = home.fast;
      if (!f) return;
      // Under at= (a test) only until the page restarts, so the real fast's chip is still gold.
      if (S.fastOpened !== f.key) {
        S.fastOpened = f.key;
        if (home.shift === 0) saveSettings();
        chip.classList.remove('unread');
      }
      showFast(f, 'pinned');
    };
    chip._focus = function () { setArchFocused(false); setHints(home.hints, [t.hintOk(t.fastChip())]); };
    // A newer version, on the same line, gold until opened; OK shows what is new in it.
    var upd = home.updChip = el('div', 't fchip', home.date2);
    upd.appendChild(icon('update', 26, 2));
    home.updChipText = el('span', null, upd);
    upd.style.display = 'none';
    upd._ok = function () {
      if (S.updSeen !== S.updOffer) { S.updSeen = S.updOffer; saveSettings(); }
      styleUpdate();
      showUpdate();
    };
    upd._focus = function () { setArchFocused(false); setHints(home.hints, [t.hintOk(t.updateOffer(S.updOffer))]); };

    var gear = home.gear = placeEnd(el('div', 't gear', e), 96, 56, 72, 72);
    gear.appendChild(icon('gear', 34, 1.8));
    el('span', 'gname', gear, t.settings());
    gear._ok = function () { openSettings(); };
    // Night mode, beside Settings: a full moon with a star while it is off, a sun while it is on.
    var night = home.night = placeEnd(el('div', 't gear', e), 96 + 72 + 20, 56, 72, 72);
    home.nightIcon = icon(S.night ? 'sun' : 'night', 34, 1.8);
    night.appendChild(home.nightIcon);
    home.nightName = el('span', 'gname', night, S.night ? t.nightOff() : t.nightOn());
    night._ok = function () { setNight(!S.night); };
    night._focus = function () { setArchFocused(false); setHints(home.hints, [t.hintOk(S.night ? t.nightOff() : t.nightOn())]); };

    // Live, Radio and Wi-Fi side by side, ending 20px before the night button (MainActivity).
    var pills = home.pills = placeEnd(el('div', 'pills', e), 96 + 2 * (72 + 20), 56, null, 72);
    // Live from Makkah and Madinah: OK starts the one watched last. Gold outline while it is on; folded away, it names which is heard.
    var livePill = home.livePill = el('div', 't pill livepill', pills);
    livePill.appendChild(icon('live', 30, 1.8));
    el('span', 'gap', livePill);
    home.liveLabel = el('span', null, livePill, t.live());
    livePill._ok = chooseLive;
    livePill._focus = function () {
      setArchFocused(false);
      setHints(home.hints, [t.hintOk(Live.place < 0 ? t.livePlaces()[S.livePlace] : Live.folded ? t.livePlaces()[Live.place] : t.liveTitle())]);
    };
    // Radio: a broadcast icon and «الإذاعة» when off; level bars and its state (gold outline) when on. OK opens its card.
    var radioPill = home.radioPill = el('div', 't pill livepill', pills);
    home.pillIcon = icon('radio', 30, 1.8);
    radioPill.appendChild(home.pillIcon);
    home.pillBars = bars(radioPill, 3, 22, 22);
    home.pillBars.style.margin = '0 4px';
    home.pillBars.style.color = 'var(--gold)';
    home.radioGap = el('span', 'gap', radioPill);
    home.pillLabel = el('span', null, radioPill, t.radio());
    // Its name under it when the header has room for the icon only, as the network's (fitHeader).
    el('span', 'gname', radioPill, t.radio());
    radioPill._ok = openRadioCard;
    radioPill._focus = function () { setArchFocused(false); setHints(home.hints, [t.hintOk(t.station(station()))]); };
    // Wi-Fi: the network's name; OK opens the TV's network settings.
    var wifi = home.wifi = el('div', 't pill livepill', pills);
    wifi.appendChild(icon('wifi', 30, 1.8));
    home.wifiGap = el('span', 'gap', wifi);
    home.wifiName = el('span', 'ssid nowrap ltr', wifi, 'Wi-Fi');
    // Its name under it when the header has room for the icon only (fitHeader).
    home.wifiUnder = el('span', 'gname ltr', wifi, 'Wi-Fi');
    wifi._ok = function () { launchApp('com.palm.app.settings', { target: 'network' }); };
    wifi._focus = function () { setArchFocused(false); setHints(home.hints, [t.hintOk(t.network())]); };

    // The prayer strip: information only, never focusable.
    var cw = (1064 - 5 * 12) / 6;
    home.cells = [];
    for (var i = 0; i < 6; i++) {
      var c = place(el('div', 'cell', e), 760 + i * (cw + 12), 290, cw, 146);
      home.cells.push({ el: c, tag: el('div', 'tag caps', c), nm: el('div', 'nm', c), tm: timeEl(c, 'tm tnum'), cls: '' });
    }

    buildHomeApps(e);
    buildLivePanel(e);
    buildRadioCard(e);
    home.hints = hintsEl(e, 760, 962);

    foot._focus = function () {
      setArchFocused(true);
      setHints(home.hints, [t.hintOk(home.setClock ? t.clockSet() : t.today()), Live.place >= 0 && !Live.folded ? t.hintLive() : t.hintApps(),
        Live.folded ? t.hintBackLive() : t.hintOpenApps()]);
    };
    gear._focus = function () { setArchFocused(false); setHints(home.hints, [t.hintOk(t.settings())]); };
    home.header = [livePill, radioPill, wifi, night, gear];
    home.ready = true;
    styleRadio();
    updateWifi();
    styleUpdate();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitHome);
  }

  /** What Home measures, once its fonts are in (and it is laid out: see `waiting`). */
  function fitHome() {
    if (home.fitted || waiting) return;
    home.fitted = !document.fonts || document.fonts.status === 'loaded';
    refit();
    home.clockW = 0;
    fitHeader();
    home.cellsKey = '';
    fitCells();
  }

  /**
   * The clock and the header pills share a row 880px wide: with the radio connecting and a long network name the pills
   * ran over the clock (by 108px at 12:58, in both languages). The clock keeps the room of its widest time, so nothing
   * moves as the minutes pass; the network's name gives way: shorter, then only its icon; then the radio's word, when Live,
   * folded away, names its mosque (Afnon's fitHeader).
   */
  var HEADER_W = 1920 - 96 - 2 * (72 + 20) - 760, HEADER_GAP = 28, SSID_MIN = 70;
  function fitHeader() {
    if (!home.pills || !home.wifiName) return;
    if (!home.clockW) {
      var c = timeEl(home.el, 'clock disp num tnum');
      c.style.cssText = 'position:absolute;visibility:hidden';
      // 0 is Marcellus's widest digit; Amiri's Eastern ones vary too, and ص is wider than م.
      (h24 ? ['20:00', '20:58'] : ['10:00', '12:58']).forEach(function (s) {
        c.firstChild.nodeValue = t.d(s) + (h24 ? '' : ' ');
        [true, false].forEach(function (am) {
          c.lastChild.firstChild.nodeValue = h24 ? '' : t.ampm(am);
          home.clockW = Math.max(home.clockW || 0, c.offsetWidth);
        });
      });
      home.el.removeChild(c);
    }
    var name = home.wifiName;
    function iconOnly(pill, word, gap, on) {
      word.style.display = gap.style.display = on ? 'none' : '';
      pill.classList.toggle('iconly', on);
    }
    function tooWide() { return home.clockW + HEADER_GAP + home.pills.offsetWidth - HEADER_W; }
    iconOnly(home.wifi, name, home.wifiGap, false);
    iconOnly(home.radioPill, home.pillLabel, home.radioGap, false);
    name.style.maxWidth = '';
    var over = tooWide();
    if (over <= 0) return;
    var room = name.offsetWidth - over;
    if (room >= SSID_MIN) name.style.maxWidth = room + 'px';
    else {
      iconOnly(home.wifi, name, home.wifiGap, true);
      if (tooWide() > 0) iconOnly(home.radioPill, home.pillLabel, home.radioGap, true);
    }
  }

  function setArchFocused(f) {
    home.archFocused = f;
    if (home.day) renderCountdown(home.arch, home.day, Date.now() + home.shift, f, true);
  }

  /** Bars: rounded bars from a common baseline, resting as steps (RadioBars.REST), breathing while it plays. */
  function bars(parent, count, w, h) {
    var REST = [0.35, 0.6, 0.45, 0.75, 0.3];
    var b = el('div', 'bars', parent);
    b.style.width = w + 'px';
    b.style.height = h + 'px';
    var gap = w / (count * 3 - 1), bar = gap * 2;
    for (var i = 0; i < count; i++) {
      var x = el('i', null, b);
      x.style.width = bar.toFixed(1) + 'px';
      x.style.borderRadius = (bar / 2).toFixed(1) + 'px';
      if (i) x.style.marginLeft = gap.toFixed(1) + 'px';
      x._rest = REST[count >= 5 ? i : Math.min(4, i + 1)];
      x.style.transform = 'scaleY(' + x._rest + ')';
    }
    return b;
  }
  function setBarsLive(b, live) {
    if (b._live === live) return;
    b._live = live;
    b.classList.toggle('live', live);
    for (var i = 0; i < b.childNodes.length; i++) {
      var x = b.childNodes[i];
      x.style.transform = live ? '' : 'scaleY(' + x._rest + ')';
    }
  }

  /**
   * The card under the Radio pill (MainActivity.showRadioCard): the station, its state and live bars; Play/Stop
   * (focused), Station and Screen off. It hangs from the header, end-aligned with Settings, over the dates and the
   * prayer strip. Back closes it and the radio carries on.
   */
  function buildRadioCard(parent) {
    home.radioDim = el('div', 'homedim', parent);
    var r = home.radio = placeEnd(el('div', 'radio pop', parent), 96, 56 + 72 + 24, 720);
    var top = el('div', 'row', r);
    home.bars = bars(top, 5, 72, 64);
    var words = el('div', 'words col', top);
    el('div', 'lbl caps', words, t.radio());
    home.rTitle = el('div', 'title dispb nowrap', words);
    home.rStatus = el('div', 'status nowrap', words);
    var btns = el('div', 'btns', r);
    var play = home.play = el('div', 't rbtn', btns);
    home.playIcon = icon('play', 26, 2);
    play.appendChild(home.playIcon);
    el('span', 'gap', play);
    home.playLabel = el('span', 'plbl', play);
    play._ok = radioToggle;
    var pick = home.pick = el('div', 't rbtn', btns);
    pick.appendChild(icon('radio', 26, 2));
    el('span', 'gap', pick);
    el('span', null, pick, t.stationRow());
    pick._ok = function () { chooseStation(); };
    // Screen off while listening (ScreenOffActivity): it starts the radio if it isn't on.
    var dark = home.dark = el('div', 't rbtn', btns);
    dark.appendChild(icon('moon', 26, 2));
    el('span', 'gap', dark);
    el('span', null, dark, t.screenOff());
    dark._ok = function () { closeRadioCard(true); screenOff(true); };
    // Too long for one line: broken between its two sentences, not before the last word.
    var says = t.radioNoteLg();
    if (fontWidth(says, 20 * (S.textSize / 100), '400 Xpx Alexandria') > 640) says = says.replace(t.sep(), '\n');
    el('div', 'note', r, says);
    play._focus = pick._focus = dark._focus = function () { setArchFocused(false); radioHints(); };
    home.cardBtns = [play, pick, dark];
    Radio.listeners.push(styleRadio);
  }

  function openRadioCard() {
    if (home.rcOpen || home.card) return;
    home.rcOpen = true;
    home.radio.classList.add('open');
    home.radioDim.classList.add('on');
    fitRadioCard();
    styleRadio();
    focus(home.play);
    settle();
  }
  function closeRadioCard(focusPill) {
    if (!home.rcOpen) return;
    home.rcOpen = false;
    home.radio.classList.remove('open');
    home.radioDim.classList.remove('on');
    if (focusPill) focus(home.radioPill);
  }
  /** One size for the three buttons' words, as large as the card's width allows with the longer of Play and Stop. */
  function fitRadioCard() {
    var F = '400 Xpx Alexandria', px = 24 * (S.textSize / 100), words;
    do {
      words = Math.max(fontWidth(t.radioPlay(), px, F), fontWidth(t.radioStop(), px, F));
      home.playLabel.style.minWidth = Math.ceil(words) + 'px';
      words += fontWidth(t.stationRow(), px, F) + fontWidth(t.screenOff(), px, F);
      home.cardBtns.forEach(function (b) { b.style.fontSize = px + 'px'; });
      px -= 0.5;
      // Each button: 44 of padding, 4 of border, its icon and the gap (38); 24 between them.
    } while (px >= 20 && words + 3 * 86 + 2 * 24 > 720 - 2 * 38 - 4);
  }
  /** ◀▶ move along the three buttons (mirrored in Arabic); Back closes the card. */
  function radioCardKey(k) {
    if (k === KEY.BACK) return closeRadioCard(true);
    if (k === KEY.OK) { if (cur && cur._ok) cur._ok(); return; }
    var i = home.cardBtns.indexOf(cur);
    if (i < 0) return focus(home.play);
    var toEnd = (k === KEY.RIGHT) !== rtl, toStart = (k === KEY.LEFT) !== rtl;
    if (k !== KEY.LEFT && k !== KEY.RIGHT) return;
    if (toEnd && i < 2) focus(home.cardBtns[i + 1]);
    else if (toStart && i > 0) focus(home.cardBtns[i - 1]);
  }

  /**
   * The live panel: 16:9 across the courtyard where the prayer strip and the apps were (they come back when it stops or is folded
   * away); the clock, dates and arch stay. Under it, 24px below, the place and state, Full screen, the other mosque and Stop, whose
   * rings keep clear of the picture and the hint line. Full screen lays the same <video> over the whole screen.
   */
  function buildLivePanel(parent) {
    home.panel = place(el('div', 'livepanel', parent), 760, 264, 1064, 598);
    home.panelMsg = el('div', 'msg', home.panel);
    home.fullHint = el('div', 'fullhint', home.panel, t.fullScreenHint());
    var bar = home.liveBar = place(el('div', 'livebar', parent), 760, 886, 1064, 56);
    home.liveWords = el('div', 'words nowrap', bar);
    function btn(iconName, label, ok) {
      var b = el('div', 't rbtn', bar);
      b.appendChild(icon(iconName, 24, 2));
      el('span', 'gap', b);
      b._label = el('span', null, b, label);
      b._ok = ok;
      b._focus = function () { setArchFocused(false); setHints(home.hints, [t.hintOk(b._label.textContent), t.hintAppsDown()]); };
      return b;
    }
    home.lFull = btn('expand', t.fullScreen(), function () {
      if (Live.state === Live.FAILED) liveStart(Live.place); else liveFull(true);
    });
    home.lOther = btn('live', '', function () {
      S.livePlace = 1 - Live.place;
      saveSettings();
      liveStart(S.livePlace);
    });
    home.lStop = btn('stop', t.radioStop(), function () { liveStop(); focus(home.livePill); settle(); });
    Live.listeners.push(styleLive);
  }

  // ---------------------------------------------------------------- launcher: the apps (Apps.java)

  // early: the first screen's icons, held until it has used them.
  var Apps = { list: [], key: '', loaded: false, badIcon: {}, early: [] };
  /** Home's favourites row is never shorter than FAV_SLOTS (other apps fill it) nor longer than FAV_MAX. */
  var FAV_SLOTS = 4, FAV_MAX = 6;
  var DEFAULT_FAVS = ['youtube.leanback.v4', 'net.mbc.shahid-lgapp', 'com.webos.app.browser', 'com.webos.app.livetv'];
  /** Home's "More" row picks these first (minus favourites), then fills from the rest. */
  var MORE_FIRST = ['com.webos.app.hdmi1', 'com.webos.app.photovideo', 'com.webos.app.music', 'com.palm.app.settings',
    'com.webos.app.discovery'];
  /** Never listed: Afnon itself (both apps) and the TV's own Home. */
  var HIDDEN_IDS = { 'tv.afnon.launcher': 1, 'tv.afnon.lg': 1, 'com.webos.app.home': 1 };
  /** The TV's own apps its launch list leaves out (the boot script copies their icons too). */
  var EXTRA_APPS = [
    { id: 'com.webos.app.livetv', title: 'Live TV' }, { id: 'com.webos.app.hdmi1', title: 'HDMI 1' },
    { id: 'com.webos.app.hdmi2', title: 'HDMI 2' }, { id: 'com.palm.app.settings', title: 'Settings' }
  ];
  /** The browser preview's apps (and the website's demo): the TV's usual ones, with their real ids. */
  var STUB_APPS = [['youtube.leanback.v4', 'YouTube'], ['net.mbc.shahid-lgapp', 'MBC Shahid'],
    ['com.webos.app.browser', 'Web Browser'], ['com.webos.app.livetv', 'Live TV'], ['com.webos.app.hdmi1', 'HDMI 1'],
    ['com.webos.app.hdmi2', 'HDMI 2'], ['com.webos.app.photovideo', 'Photo & Video'], ['com.webos.app.music', 'Music'],
    ['com.palm.app.settings', 'Settings'], ['com.webos.app.discovery', 'LG Content Store'],
    ['org.webosbrew.hbchannel', 'Homebrew Channel'], ['de.2kit.castbrowserlg', 'TV Cast']];

  function launchApp(id, params) {
    luna('luna://com.webos.applicationManager/launch', params ? { id: id, params: params } : { id: id }, function (r) {
      if (!r.returnValue) note('launch failed: ' + id + ' ' + (r.errorText || ''));
    });
  }

  /**
   * Back on Home, a second time: the open apps, to close them (as LG's Home lists its recent apps; the idea is
   * cleanyourtv's). «Close all» first, then each app by name; OK closes, Back leaves. Only apps of the app list.
   */
  function openRunning() {
    var got = function (ids) {
      // The answer comes a moment later: not over a card, another list or another screen.
      if (screen !== home || home.card || ch.on) return;
      var apps = [];
      ids.forEach(function (id) { var a = appById(id); if (a && !HIDDEN_IDS[id]) apps.push(a); });
      if (!apps.length) { setHints(home.hints, [t.noOpenApps()]); return; }
      var names = [t.closeAll()].concat(apps.map(appName));
      openChooser(t.openApps(), names, -1, function (i) {
        var close = i === 0 ? apps : [apps[i - 1]];
        close.forEach(function (a) {
          luna('luna://com.webos.applicationManager/closeByAppId', { id: a.id }, function (r) {
            if (!r.returnValue) note('close failed: ' + a.id + ' ' + (r.errorText || ''));
          });
        });
        // One closed and others still open: the list again (the app manager's own list lags, so it is not reread).
        if (i > 0 && apps.length > 1) setTimeout(function () { got(ids.filter(function (id) { return id !== apps[i - 1].id; })); }, 300);
      });
    };
    if (!TV) return got(STUB_APPS.slice(0, 3).map(function (a) { return a[0]; }));
    luna('luna://com.webos.applicationManager/running', {}, function (r) {
      if (!r.returnValue) { note('running apps denied: ' + (r.errorText || '')); return; }
      got((r.running || []).map(function (x) { return x.id; }));
    });
  }

  /** "Favourites first, in their saved order; then the rest by name in the screen's language" (Apps.sorted). */
  function sortedApps() {
    var favs = savedFavs(), out = [], rest = [];
    // Asked for several times each time the rows are filled: sorted again only when something it depends on changed.
    var key = favs.join();
    if (sorted && sorted.list === Apps.list && sorted.t === t && sorted.key === key) return sorted.out.slice();
    favs.forEach(function (id) { var a = appById(id); if (a) out.push(a); });
    Apps.list.forEach(function (a) { if (favs.indexOf(a.id) < 0) rest.push(a); });
    var order = null;
    try { order = new Intl.Collator(t.lang); } catch (e) { /* code-point order below */ }
    rest.sort(function (a, b) {
      var x = appName(a), y = appName(b);
      return order ? order.compare(x, y) : x < y ? -1 : x > y ? 1 : 0;
    });
    sorted = { list: Apps.list, t: t, key: key, out: out.concat(rest) };
    return sorted.out.slice();
  }
  var sorted = null;
  function appById(id) {
    for (var i = 0; i < Apps.list.length; i++) if (Apps.list[i].id === id) return Apps.list[i];
    return null;
  }
  function appName(a) { return t.appName(a.id, a.title); }
  /**
   * In Home order. Uninstalled ones are kept, so a reinstall brings them back; with those there may be more than the FAV_MAX
   * Home shows (Apps.favourites).
   */
  function savedFavs() { return S.favs || DEFAULT_FAVS; }
  /** Four to six for Home: the saved favourites that are installed, topped up to four from the rest (Apps.slots). */
  function favSlots() {
    var out = [];
    savedFavs().forEach(function (id) { var a = appById(id); if (a && out.length < FAV_MAX) out.push(a); });
    sortedApps().forEach(function (a) { if (out.length < FAV_SLOTS && out.indexOf(a) < 0) out.push(a); });
    return out;
  }
  /** Home's More row: the preferred picks that are installed and not favourites, filled up from the rest. */
  function moreApps(favs, count) {
    var out = [];
    MORE_FIRST.forEach(function (id) { var a = appById(id); if (a && out.length < count && favs.indexOf(a) < 0) out.push(a); });
    sortedApps().forEach(function (a) { if (out.length < count && favs.indexOf(a) < 0 && out.indexOf(a) < 0) out.push(a); });
    return out;
  }

  /**
   * An app's icon, or the first letter of its name on a tile when there is none. The TV doesn't let a web app
   * read other apps' folders, so the boot script copies every icon into this app's own icons/ (on each boot and
   * whenever an app comes or goes). Night mode dims and warms it in CSS (Apps.showIcon).
   */
  function appIcon(parent, a, size, large) {
    var box = el('div', 'appicon', parent);
    box.style.width = box.style.height = size + 'px';
    if (TV && a && !Apps.badIcon[a.id]) {
      var img = el('img', null, box);
      loadIcon(img, a.id, large, function () {
        Apps.badIcon[a.id] = true;
        if (img.parentNode) img.parentNode.removeChild(img);
        letter(box, a);
      });
    } else letter(box, a);
    return box;
  }
  /** large: the app's larger file (Apps.largeIcon), or the usual one if it has none. none() when there is neither. */
  function loadIcon(img, id, large, none) {
    img.onerror = function () {
      if (!large) return none();
      large = false;
      img.src = 'icons/' + id + '.png';
    };
    img.src = 'icons/' + (large ? 'large/' : '') + id + '.png';
  }
  /**
   * Whether an icon fills its square, so it can be a tile by itself. A round one, one with a clear background or margins, or one that
   * isn't square doesn't: it is drawn small and looked at near its corners and sides. Corners as round as a tile's still count as
   * filled (Apps.fillsSquare).
   */
  function fillsSquare(img) {
    if (!img.naturalWidth || img.naturalWidth !== img.naturalHeight) return false;
    var n = 48, c = document.createElement('canvas'), g = c.getContext('2d'), px;
    c.width = c.height = n;
    g.drawImage(img, 0, 0, n, n);
    // An engine that doesn't let the page read its own files' pixels: the tile stays.
    try { px = g.getImageData(0, 0, n, n).data; } catch (e) { return false; }
    return [[5, 5], [42, 5], [5, 42], [42, 42], [2, 24], [45, 24], [24, 2], [24, 45]].every(function (p) { return px[(p[1] * n + p[0]) * 4 + 3] > 200; });
  }
  function letter(box, a) {
    box.classList.add('mono');
    // The name's first letter, after «ال» (التلفاز → ت).
    el('span', null, box, a ? appName(a).replace(/^ال(?=.)/, '').charAt(0).toUpperCase() : '');
  }

  // ---------------------------------------------------------------- Home's favourites and More rows

  /** The two rows under the prayer strip: four to six favourites, then five more apps and All apps (MainActivity). */
  function buildHomeApps(parent) {
    var lf = home.favLabel = place(el('div', 'rowlbl caps approw', parent, t.fav()), 760, 476);
    lf.style.lineHeight = '30px';
    var lm = home.moreLabel = place(el('div', 'rowlbl caps approw', parent, t.more()), 760, 720);
    lm.style.lineHeight = '30px';
    home.favs = [];
    home.more = [];
    var mw = (1064 - 5 * 20) / 6, i;
    for (i = 0; i < FAV_MAX; i++) {
      var f = el('div', 't r4 favtile approw', parent);
      f._i = i;
      f._focus = favFocus;
      home.favs.push(f);
    }
    for (i = 0; i < 6; i++) {
      var m = place(el('div', 't r4 moretile approw', parent), 760 + i * (mw + 20), 764, mw, 112);
      m._i = i;
      m._focus = moreFocus;
      home.more.push(m);
    }
    var all = home.more[5];
    all.classList.add('alltile');
    var atop = el('div', 'atop', all);
    atop.appendChild(icon('grid', 26, 2));
    all._count = el('span', null, atop);
    all._label = el('div', 'nm', all, t.allShort());
    fit(all._label, 20, 20, mw - 28, '400 Xpx Alexandria');
    all._ok = function () { show('apps'); };
    fillHomeApps();
  }

  /** Puts the apps in the two rows; called again when the list or the favourites change. */
  function fillHomeApps() {
    if (!home.favs || waiting) return;
    var favs = favSlots(), more = moreApps(favs, 5), i;
    // Every favourite in view: four are the design's 248px tiles, five and six share the same width, a step smaller each.
    var count = Math.max(FAV_SLOTS, favs.length), gap = 24, fw = (1064 - (count - 1) * gap) / count;
    // Six as icons only are squares as tall as the row, spread over the same width.
    if (S.favIcons && count === FAV_MAX) { fw = 150; gap = (1064 - count * fw) / (count - 1); }
    home.favCount = Math.min(count, favs.length);
    // A name too long for one line takes two, and then every icon in the row is a little smaller to make room.
    var step = count - FAV_SLOTS, nameRoom = fw - 2 * (24 - 4 * step);
    var two = !S.favIcons && favs.some(function (f) { return fontWidth(appName(f), 20, '500 Xpx Alexandria') > nameRoom - 1; });
    if (document.fonts && document.fonts.status !== 'loaded' && !home.refill) {
      home.refill = true;
      // Measured in the fallback's letters until then: every tile again.
      document.fonts.ready.then(function () {
        home.favs.concat(home.more.slice(0, 5)).forEach(function (e) { e._key = null; });
        fillHomeApps();
      });
    }
    for (i = 0; i < FAV_MAX; i++) {
      place(home.favs[i], 760 + Math.min(i, count - 1) * (fw + gap), 520, fw, 150);
      appTile(home.favs[i], favs[i], two ? 48 : 60, count);
    }
    for (i = 0; i < 5; i++) appTile(home.more[i], more[i], 28, 0);
    var all = home.more[5];
    setText(all._count, Apps.loaded ? t.d(Apps.list.length) : '…');
  }

  /** count: how many favourites share the row (0 for a More tile). */
  function appTile(e, a, size, count) {
    var icons = count > 0 && S.favIcons;
    var id = a ? [a.id, appName(a), !!Apps.badIcon[a.id], count, icons, size].join('|') : '';
    if (e._key === id) return;
    e._key = id;
    e.textContent = '';
    e._app = a || null;
    e.style.visibility = a ? '' : 'hidden';
    if (!a) { e._ok = null; return; }
    e.classList.toggle('icononly', icons);
    e.classList.remove('whole');
    var box = appIcon(e, a, icons ? 112 : size, icons), img = box.firstChild;
    // Six leave little room round the icon, so there one that fills its square is the tile, as tall as the row (MainActivity.favouriteTile).
    if (icons && count === FAV_MAX) img.onload = function () {
      if (box.parentNode !== e || !fillsSquare(img)) return;
      e.classList.add('whole');
      box.style.width = box.style.height = '150px';
    };
    var step = count - FAV_SLOTS, pad = 24 - 4 * step;
    if (count) e.style.paddingLeft = e.style.paddingRight = icons ? '0' : pad + 'px';
    // As icons only the name is in the hints.
    if (!icons) {
      var name = appName(a), room = (1064 - (count - 1) * 24) / count - 2 * pad;
      var lines = count && fontWidth(name, 20, '500 Xpx Alexandria') > room - 1;
      var n = nameEl(e, 'nm' + (lines ? ' two' : count ? ' nowrap' : ''), name);
      if (lines) fitWord(n, name, 20, room, '500 Xpx Alexandria');
      else if (count) {
        var px = (t.ar ? 30 : 28) - 2 * step;
        n.style.fontSize = '';
        e.style.setProperty('--fav', px + 'px');
        fit(n, px, 20, room, '500 Xpx Alexandria');
      } else fitWord(n, name, 20, (1064 - 5 * 20) / 6 - 28, '400 Xpx Alexandria');
    }
    e._ok = function () { launchApp(a.id); };
  }
  /** A name on two lines: a long word ("Downloader") gives up the text-size step rather than being cut in the middle. */
  function fitWord(n, name, px, room, font) {
    var ts = S.textSize / 100, size = px * ts;
    name.split(' ').forEach(function (w) { while (size > px && fontWidth(w, size, font) > room - 1) size = Math.max(px, size - 0.5); });
    n.style.fontSize = size === px * ts ? '' : size + 'px';
  }
  /**
   * An app's name, at the tile's start in either script («YouTube» sits right in Arabic, under its icon); a Latin one
   * reads left to right, so it is cut at its end (Apps.isLatin).
   */
  function nameEl(parent, cls, name) {
    var n = el('div', cls, parent, name);
    if (!/[؀-ۿ]/.test(name)) n.dir = 'ltr';
    n.style.textAlign = rtl ? 'right' : 'left';
    return n;
  }

  function favFocus() {
    home.lastFav = this._i;
    setArchFocused(false);
    if (this._app) setHints(home.hints, [t.hintOk(t.open(appName(this._app))), t.hintMore()]);
  }
  function moreFocus() {
    setArchFocused(false);
    var label = this._i === 5 ? t.allTitle() : this._app ? t.open(appName(this._app)) : '';
    setHints(home.hints, [t.hintOk(label), t.hintFavs()]);
  }

  /** The network's name for the Wi-Fi pill, as the TV reports it. */
  function updateWifi() {
    if (!home.wifiName) return;
    luna('luna://com.palm.connectionmanager/getStatus', {}, function (r) {
      var name = 'Wi-Fi';
      if (r.wifi && r.wifi.state === 'connected' && r.wifi.ssid) name = r.wifi.ssid;
      else if (r.wired && r.wired.state === 'connected') name = t.wired();
      setText(home.wifiName, name);
      setText(home.wifiUnder, name);
      fitHeader();
    });
  }

  /**
   * The app list, from the TV's application manager (the launcher's boot script lets it ask), plus the TV's own
   * Live TV, inputs and Settings, which the list leaves out. Read when Afnon starts and each time it comes back to
   * the front; the screens are rebuilt only if something changed.
   */
  function loadApps() {
    if (!TV) return setTimeout(function () { gotApps(STUB_APPS.map(function (a) { return { id: a[0], title: a[1], removable: !/^com\./.test(a[0]) }; })); }, 200);
    luna('luna://com.webos.applicationManager/listLaunchPoints', {}, function (r) {
      if (!r.returnValue || !r.launchPoints) {
        note('app list denied: ' + (r.errorText || JSON.stringify(r).slice(0, 120)));
        return gotApps([]);
      }
      gotApps(r.launchPoints);
    });
  }
  function gotApps(points) {
    var list = [], seen = {}, i;
    for (i = 0; i < points.length; i++) {
      var a = points[i];
      if (!a.id || HIDDEN_IDS[a.id] || seen[a.id]) continue;
      seen[a.id] = 1;
      list.push({ id: a.id, title: a.title || a.id, removable: a.removable === true && a.systemApp !== true });
    }
    if (TV) EXTRA_APPS.forEach(function (a) { if (!seen[a.id]) list.push(a); });
    var key = list.map(function (a) { return a.id + a.title; }).join('|');
    Apps.loaded = true;
    var ready = listed;
    listed = null;
    if (key === Apps.key) return void (ready && ready());
    Apps.key = key;
    Apps.list = list;
    if (ready) homeIcons(ready);
    var had = allCount(), app = cur && cur._app, at = cur && cur._i;
    fillHomeApps();
    if (screen === home && app) {
      // The focused tile may now hold another app (its hint says which), or none.
      if (cur._app) cur._focus(); else focus(home.favs.indexOf(cur) >= 0 ? home.favs[home.favCount - 1] : home.foot);
    }
    if (allv.built) {
      fillAllApps();
      if (screen !== allv || ch.on) return;
      // All apps opened before the list came: its first app. Otherwise the same app, wherever it is now, or the
      // place it had.
      if (!had) focusAllTile(0);
      else if (app) {
        allv.tiles.forEach(function (x) { if (x._app && x._app.id === app.id) at = x._i; });
        focusAllTile(at);
        cur._focus();
      }
    }
  }

  /** Loads the icons Home will show, then calls ready: they appear with the first screen, not after it. */
  function homeIcons(ready) {
    var favs = favSlots(), ids = favs.concat(moreApps(favs, 5)), left = ids.length;
    if (!left) return ready();
    ids.forEach(function (a, i) {
      var x = new Image(), done = x.onload = function () { if (--left === 0) ready(); };
      loadIcon(x, a.id, S.favIcons && i < favs.length, done);
      Apps.early.push(x);
    });
  }

  /** Puts Home in step with the live video: the panel or the strip and the apps, its pill and its words. */
  function styleLive() {
    var on = Live.place >= 0, heard = liveHeard() >= 0, places = t.livePlaces(), word = home.liveLabel._t;
    if (!on) Live.folded = false;
    home.el.classList.toggle('living', on && !Live.folded);
    home.livePill.classList.toggle('on', heard);
    setText(home.liveLabel, heard && Live.folded ? places[Live.place] : t.live());
    if (home.liveLabel._t !== word) fitHeader();
    if (cur === home.livePill || cur === home.foot) cur._focus();
    if (!on) {
      liveFull(false);
      if (cur === home.lFull || cur === home.lOther || cur === home.lStop) focus(home.livePill);
      return;
    }
    var failed = Live.state === Live.FAILED, status = t.liveStatus(Live.state, Live.had);
    setText(home.lFull._label, failed ? t.tryAgain() : t.fullScreen());
    if (cur === home.lFull) cur._focus();
    // While it doesn't play the panel itself says why: here, beside the buttons, the words were cut.
    setText(home.liveWords, places[Live.place] + (Live.state !== Live.PLAYING ? '' : t.sep() + status + (Live.height ? t.sep() + t.d(Live.height + 'p') : '')));
    setText(home.lOther._label, places[1 - Live.place]);
    if (cur === home.lOther) cur._focus();
    if (home.liveWords.clientWidth) fit(home.liveWords, 24, 20, home.liveWords.clientWidth, '400 Xpx Alexandria');
    setText(home.panelMsg, Live.state === Live.PLAYING ? '' : failed && Live.full ? status + t.sep() + t.hintOk(t.tryAgain()) : status);
    home.panelMsg.style.display = Live.state === Live.PLAYING ? 'none' : '';
  }

  /** Full screen on or off; its hint shows for 4 s. ▲▼ there open the quality list, Back comes out. */
  function liveFull(on) {
    if (on && Live.place < 0) return;
    if (Live.full === on) return;
    Live.full = on;
    home.panel.classList.toggle('full', on);
    clearTimeout(home.fullHintTimer);
    home.fullHint.classList.toggle('on', on);
    if (on) home.fullHintTimer = setTimeout(function () { home.fullHint.classList.remove('on'); }, 4000);
    else if (Live.place >= 0) focus(home.lFull);
    if (Live.state === Live.FAILED) styleLive();   // in full it names the key
  }

  /**
   * The Live pill (as Afnon's TCL build now does): with nothing on it plays the mosque watched last at once; with one on it goes
   * down to the buttons under the panel (Full screen, the other mosque, Stop), and shows a folded picture again. A failed stream is
   * tried again.
   */
  function chooseLive() {
    if (Live.place < 0 || Live.state === Live.FAILED) liveStart(Live.place < 0 ? S.livePlace : Live.place);
    liveFold(false);
    settle();
  }
  /** The picture folds away and the apps come back, with the sound still on; or it is shown again, on its buttons. */
  function liveFold(on) {
    Live.folded = on;
    styleLive();
    focus(on ? tileNear(home.favs, home.lastFav || 0) || home.more[5] : home.lFull);
  }

  /** Full screen's quality list: each rendition with what an hour costs, the one playing chosen. */
  function chooseQuality() {
    var list = Live.renditions.slice().reverse();
    if (!list.length) return;
    var sel = 0;
    list.forEach(function (r, i) { if (r.height === Live.height) sel = i; });
    openChooser(t.quality(), list.map(function (r) { return t.qualityItem(r.height, r.bandwidth); }), sel,
      function (i) { liveQuality(list[i].height); });
  }

  function radioHints() {
    if (cur === home.play) setHints(home.hints, [t.hintOk(Radio.wanted ? t.radioStop() : t.radioPlay())]);
    else if (cur === home.pick) setHints(home.hints, [t.hintOk(t.stationRow())]);
    // It starts the radio if it isn't on.
    else if (cur === home.dark) setHints(home.hints, [t.hintOk(Radio.wanted ? t.screenOff() : t.radioPlay() + t.sep() + t.screenOff())]);
  }

  /** Puts the pill and the card in step with the radio (MainActivity.styleRadio). */
  function styleRadio() {
    if (!home.radio) return;
    var st = Radio.state, on = Radio.wanted;
    // The pill keeps to a short word; "retrying" reads as connecting there, the card says more.
    setText(home.pillLabel, on ? t.radioStatus(st === Radio.RETRYING ? Radio.CONNECTING : st) : t.radio());
    home.pillIcon.style.display = on ? 'none' : '';
    home.pillBars.style.display = on ? '' : 'none';
    setBarsLive(home.pillBars, st === Radio.PLAYING);
    home.radioPill.classList.toggle('on', on);
    setText(home.rTitle, t.station(station()));
    setText(home.rStatus, t.stationWhere(station()) + t.sep() + t.radioStatus(st));
    setBarsLive(home.bars, st === Radio.PLAYING);
    home.radio.classList.toggle('on', on);
    setText(home.playLabel, on ? t.radioStop() : t.radioPlay());
    setIcon(home.playIcon, on ? 'stop' : 'play');
    radioHints();
    if (home.pillWords !== home.pillLabel._t) { home.pillWords = home.pillLabel._t; fitHeader(); }
  }

  /** Called every second: the countdown; once a minute (or when a prayer arrives) everything else. */
  function renderHome(force) {
    var now = Date.now() + home.shift;
    var minute = Math.floor(now / 60000);
    if (force || minute !== home.lastMinute || !home.day) {
      home.lastMinute = minute;
      home.day = dayAt(now);
      renderHomeMinute(now);
    }
    if (Text.secondsUntil(home.day.nextTime, now) === 0) {
      // The prayer time has arrived: move on to the next one at once.
      home.day = dayAt(now + 1000);
      renderHomeMinute(now);
    }
    renderCountdown(home.arch, home.day, now, home.archFocused, true);
  }

  function renderHomeMinute(now) {
    var day = home.day, a = home.arch, n = names(day);
    setTime(home.clock, now);
    setText(home.date1, hijriText(day) + t.sep() + t.city());
    setText(home.greg, t.gregorianDate(clock.wall(now)));
    var fast = home.fast = fastUpcoming(day, now);
    var chip = home.fastChip;
    if (fast) {
      setText(home.fastChipText, t.fastHome(fast.kind, fast.day, fastDay(day, fast), fast.tomorrow));
      setIcon(home.fastChipIcon, FAST_ICONS[fast.kind]);
      chip.classList.toggle('unread', S.fastOpened !== fast.key);
    }
    chip.style.display = fast ? '' : 'none';
    if (!fast && cur === chip) focus(home.foot);
    var nextTime = clockText(day.nextTime);
    var label = t.nextPrayer(), name = n[day.nextIndex];
    // When the next prayer's adhan is off (all of them, or its own bell), the arch says so instead of promising one:
    // «4:53 ص · الأذان متوقف · قلقيلية» (Afnon's design review).
    var sub = (adhanIsOn(day.nextIndex) ? t.adhanAt() + ' ' + nextTime : nextTime + t.sep() + t.bell(false)) + t.sep() + t.city(), sub2 = dayNote(day, now);
    if (day.friday && day.nextIndex === DHUHR) label = t.jumuahLabel();
    if (day.ramadan && day.nextIndex === MAGHRIB) {
      label = t.iftarIn();
      name = t.iftar();
      sub = t.prayerNames()[MAGHRIB] + ' ' + nextTime + t.sep() + t.city();
    }
    setText(a.label, label);
    setText(a.name, name);
    setText(a.sub, t.d(sub));
    setText(a.sub2, t.d(sub2));
    fit(a.sub2, 24, 20, 520, '400 Xpx Alexandria');
    a.sub2.style.display = sub2 ? '' : 'none';

    for (var i = 0; i < 6; i++) {
      var c = home.cells[i];
      var tag = i === day.nowIndex ? t.nowTag() : (i === day.nextIndex ? t.nextTag() : '');
      // After Isha the Fajr shown is tomorrow's; the Maghrib is always today's.
      if (i === FAJR && (day.times[FAJR] > day.times[MAGHRIB] ? day.ramadanTomorrow : day.ramadanDay)) tag = t.suhoorTag();
      if (day.ramadanDay && i === MAGHRIB) tag = t.iftarTag();
      var past = i !== day.nextIndex && day.times[i] <= now;
      var cls = i === day.nowIndex ? 'now' : i === day.nextIndex ? 'next' : past ? 'past' : '';
      if (c.cls !== cls) { c.cls = cls; c.el.className = 'cell ' + cls; }
      if (c.tag._t !== tag) { setText(c.tag, tag); fitTag(c.tag); }
      setText(c.nm, n[i]);
      setTime(c.tm, day.times[i]);
    }
    fitCells();
    if (home.cardTitle && day.nextTime === home.cardFor) reminderTitle(n[day.nextIndex]);
  }

  /**
   * The arch's second line: all that the day brings, side by side (one used to hide the other). Al-Kahf on a Friday, the days to
   * Ramadan from 1 Rajab, and in Ramadan the suhoor: tonight's at night, by day tomorrow's, and none on the last day.
   */
  function dayNote(day, now) {
    var notes = [], fasting = now >= day.times[FAJR] && now < day.times[MAGHRIB], until = clockText(day.suhoorEnd);
    if (day.toRamadan > 0) notes.push(t.ramadanIn(day.toRamadan));
    if (day.ramadan && !fasting) notes.push(t.suhoorEnds(until));
    else if (day.ramadan && day.ramadanTomorrow) notes.push(t.suhoorTomorrow(until));
    if (day.kahf) notes.unshift(notes.length ? t.kahfShort() : t.kahf());
    return notes.join(t.sep());
  }

  /**
   * A cell's tag keeps to one line (SUHOOR and BERBUKA are the longest): the text-size step goes first, down to 20px,
   * then the space between its capitals.
   */
  function fitTag(e) {
    e.style.fontSize = e.style.letterSpacing = '';
    for (var px = 20 * S.textSize / 100 - 0.5; px >= 20 && e.scrollWidth > e.clientWidth; px -= 0.5) e.style.fontSize = px + 'px';
    for (var gap = 0.18; !rtl && gap > 0 && e.scrollWidth > e.clientWidth; gap -= 0.02) e.style.letterSpacing = gap.toFixed(2) + 'em';
  }

  /** The six times share the largest size (44 to 30px) at which the widest of them, ص/م and all, fits its cell. away: also while Home isn't on. */
  function fitCells(away) {
    var key = home.cells.map(function (c) { return c.tm._t + c.cls; }).join();
    if (home.cellsKey === key || !away && !home.el.classList.contains('on') || !home.cells[0].el.offsetWidth) return;
    home.cellsKey = key;
    var px = 46, over;
    do {
      px -= 2;
      // On the times themselves: on Home, every element in it was styled again for each size.
      home.cells.forEach(function (c) { c.tm.style.setProperty('--cell', px + 'px'); });
      over = home.cells.some(function (c) { return c.tm.scrollWidth > c.tm.clientWidth; });
    } while (over && px > 30);
  }

  /** The tile in a row nearest to index i that has an app (the More row can be short); All apps always has one. */
  function tileNear(row, i) {
    for (var d = 0; d < row.length; d++) {
      if (row[i - d] && row[i - d].style.visibility !== 'hidden') return row[i - d];
      if (row[i + d] && row[i + d].style.visibility !== 'hidden') return row[i + d];
    }
    return null;
  }
  /** The next tile with an app along a row, or null at its end. */
  function stepRow(row, i, dir) {
    for (var j = i + dir; j >= 0 && j < row.length; j += dir) if (row[j].style.visibility !== 'hidden') return row[j];
    return null;
  }

  /** Home's focus map (MainActivity), written for LTR; in Arabic Left/Right swap. */
  function homeKey(k) {
    if (home.card) return cardKey(k);
    if (home.rcOpen) return radioCardKey(k);
    // Full screen: ▲▼ or OK open the quality list, Back comes out.
    if (Live.full) {
      if (k === KEY.BACK) { liveFull(false); settle(); }
      else if (k === KEY.OK && Live.state === Live.FAILED) liveStart(Live.place);
      else if (k === KEY.UP || k === KEY.DOWN || k === KEY.OK) chooseQuality();
      return;
    }
    if (k === KEY.BACK) {
      // Back shows a folded picture again, then returns focus to the arch, then lists the open apps to close them. It never
      // stops the live video, which ended by accident that way: its Stop button does. Afnon is the Home screen: it never leaves.
      // Just after another screen or a card has closed it doesn't list the apps: it was the second of two presses.
      if (Live.folded) liveFold(false);
      else if (cur !== home.foot) focus(home.foot);
      else if (!settling()) openRunning();
      return;
    }
    if (k === KEY.OK) { if (cur && cur._ok) cur._ok(); return; }
    var toEnd = (k === KEY.RIGHT) !== rtl, toStart = (k === KEY.LEFT) !== rtl;
    if (k !== KEY.LEFT && k !== KEY.RIGHT) toEnd = toStart = false;
    var up = k === KEY.UP, down = k === KEY.DOWN, to = null;
    // While the live panel shows, its buttons stand where the two rows of apps were. Down from them folds it away.
    var living = Live.place >= 0 && !Live.folded;
    if (down && (cur === home.lFull || cur === home.lOther || cur === home.lStop)) return liveFold(true);
    var head = home.header, hi = head.indexOf(cur), fi = home.favs.indexOf(cur), mi = home.more.indexOf(cur);
    // The header reaches the favourites' second, next-to-last and last tile, however many there are (four to six), and
    // the way back up from each of those lands on the button it came down from.
    var n = home.favCount || 1, last = n - 1, end = Math.max(3, last);
    var lastFav = Math.min(last, home.lastFav || 0);
    var under = [0, 1, n > 4 ? last - 1 : 2, last, last];
    var chips = living ? [] : [home.fastChip, home.updChip].filter(function (c) { return c.style.display !== 'none'; });
    var chip = chips[0] || null, ci = chips.indexOf(cur);
    if (ci >= 0) to = toStart ? chips[ci - 1] || home.foot : toEnd ? chips[ci + 1] || null : up ? head[0] : down ? tileNear(home.favs, lastFav) : null;
    else if (chip && hi >= 0 && down) to = chip;
    else if (chip && fi >= 0 && up) to = chip;
    else if (cur === home.foot) to = toEnd || down ? (living ? home.lFull : tileNear(home.favs, lastFav)) : up ? head[0] : null;
    else if (hi >= 0) {
      to = toStart ? (hi > 0 ? head[hi - 1] : home.foot) : toEnd ? head[hi + 1] || null
        : down ? (living ? home.lFull : tileNear(home.favs, under[hi])) : null;
    } else if (cur === home.lFull) to = toStart ? home.foot : toEnd ? home.lOther : up ? home.livePill : null;
    else if (cur === home.lOther) to = toStart ? home.lFull : toEnd ? home.lStop : up ? home.livePill : null;
    else if (cur === home.lStop) to = toStart ? home.lOther : up ? home.livePill : null;
    else if (fi >= 0) {
      to = toStart ? (fi > 0 ? home.favs[fi - 1] : home.foot) : toEnd ? home.favs[fi + 1] || null
        : up ? head[fi === end ? 4 : fi === end - 1 ? 2 : fi > 0 ? 1 : 0] : down ? tileNear(home.more, Math.round(fi * 5 / end)) : null;
    } else if (mi >= 0) {
      to = toStart ? (stepRow(home.more, mi, -1) || home.foot) : toEnd ? stepRow(home.more, mi, 1)
        : up ? tileNear(home.favs, Math.round(mi * end / 5)) : null;
    } else to = home.foot;
    if (to && to.style.visibility !== 'hidden') focus(to);
  }

  // ---------------------------------------------------------------- All apps (AllAppsActivity)

  /**
   * Five columns, three rows in view, paging a row at a time. The info bar names the focused app and its place in
   * favourites. Hold OK arranges favourites (moved, added up to six, removed down to four, or put in another's place) and
   * uninstalls apps the viewer installed. The chip shows the next prayer and opens Prayer day; Back returns Home.
   */
  var ALL_COLS = 5, ALL_ROWS = 3, ALL_TOP = 200, ALL_H = 168, ALL_GAP = 32;
  var allv = screens.apps = {
    tiles: [], topRow: 0, focusId: null,
    build: buildAllApps,
    show: function () {
      fillAllApps();
      var i = -1;
      allv.tiles.forEach(function (x, j) { if (x._app && x._app.id === allv.focusId) i = j; });
      allv.focusId = null;
      focusAllTile(Math.max(0, i));
    }
  };

  function buildAllApps() {
    var e = allv.el = el('div', 'screen', stage);
    e.id = 'apps';
    var back = allv.back = place(el('div', 't gear', e), 96, 56, 72, 72);
    back.appendChild(icon('back', 32, 2, 'flip'));
    back._ok = function () { show('home'); };
    back._focus = function () { allInfo(t.back(), ''); allKeys(false); };
    var head = place(el('div', 'row allhead', e), 96 + 72 + 28, 56, null, 72);
    el('div', 'dispb', head, t.allTitle());
    allv.count = el('div', 'mist count', head);
    var chip = allv.chip = placeEnd(el('div', 't pill clear chip', e), 96, 56, null, 72);
    chip.appendChild(icon('mihrab', 26, 2));
    allv.chipLabel = el('span', 'lbl', chip);
    allv.chipTime = el('span', 'disp tm ltr num', chip);
    chip._ok = function () { openDay(); };
    chip._focus = function () { allInfo(t.today(), ''); allKeys(false); };
    // The grid's window: three rows in view; the rows inside move a row at a time.
    // 16px wider all round than the tiles, so a focused tile's ring is not cut off.
    allv.view = place(el('div', 'allview', e), 96 - 16, ALL_TOP - 16, 1728 + 32, ALL_ROWS * (ALL_H + ALL_GAP) - ALL_GAP + 32);
    allv.grid = el('div', 'allgrid', allv.view);
    var bar = place(el('div', 'infobar', e), 96, 830, 1728);
    var who = el('div', 'col who', bar);
    allv.infoName = el('div', 'name nowrap', who);
    allv.infoNote = el('div', 'note mist', who);
    allv.keys = el('div', 'hints', bar);
    for (var i = 0; i < 3; i++) el('span', null, allv.keys);
    allKeys(true);
    allv.built = true;
  }

  function fillAllApps() {
    if (!allv.el) return;
    var apps = sortedApps(), favs = favSlots(), w = (1728 - (ALL_COLS - 1) * ALL_GAP) / ALL_COLS;
    setText(allv.count, t.d(String(apps.length)));
    while (allv.tiles.length < apps.length) {
      var x = el('div', 't r4 alltile', allv.grid);
      x._focus = allTileFocus;
      allv.tiles.push(x);
    }
    allv.tiles.forEach(function (x, i) {
      var a = apps[i];
      if (!a) { x.style.display = 'none'; x._app = null; x._key = null; return; }
      x.style.display = '';
      x._i = i;
      x._fav = favs.indexOf(a);
      place(x, 16 + (i % ALL_COLS) * (w + ALL_GAP), 16 +Math.floor(i / ALL_COLS) * (ALL_H + ALL_GAP), w, ALL_H);
      var key = a.id + '|' + appName(a) + '|' + x._fav + '|' + !!Apps.badIcon[a.id];
      if (x._key === key) return;
      x._key = key;
      x._app = a;
      x.textContent = '';
      var top = el('div', 'top', x);
      appIcon(top, a, 56);
      if (x._fav >= 0) top.appendChild(icon('star', 26, 2, 'star'));
      fit(nameEl(x, 'nm nowrap', appName(a)), 26, 22, w - 48, '500 Xpx Alexandria');
      x._ok = function () { launchApp(a.id); };
    });
    allv.count._n = apps.length;
  }

  /** The bar's keys: an app opens, and is arranged by holding OK; Back and the chip only open. */
  function allKeys(app) { setHints(allv.keys, app ? [t.hintOpen(), t.hintHold(), t.hintBackHome()] : [t.hintOpen(), t.hintBackHome()]); }
  function allInfo(name, note) {
    setText(allv.infoName, name);
    allv.infoName.style.direction = /[؀-ۿ]/.test(name) ? 'rtl' : 'ltr';
    allv.infoName.style.textAlign = rtl ? 'right' : 'left';
    setText(allv.infoNote, note);
    allv.infoNote.style.display = note ? '' : 'none';
  }
  function allTileFocus() {
    if (!this._app) return;
    allInfo(appName(this._app), this._fav >= 0 ? t.favNote(this._fav + 1) : t.notFav());
    allKeys(true);
  }

  function allCount() { return allv.count && allv.count._n || 0; }
  function focusAllTile(i) {
    var n = allCount();
    if (!n) return focus(allv.back);
    i = Math.max(0, Math.min(n - 1, i));
    var row = Math.floor(i / ALL_COLS);
    if (row < allv.topRow) allv.topRow = row;
    else if (row >= allv.topRow + ALL_ROWS) allv.topRow = row - ALL_ROWS + 1;
    allv.grid.style.transform = allv.topRow ? 'translateY(' + (-allv.topRow * (ALL_H + ALL_GAP)) + 'px)' : '';
    focus(allv.tiles[i]);
  }

  /** The wheel turns the grid by a row; the focus stays at its place on the screen, under the pointer. */
  function allWheel(d) {
    var n = allCount(), to = Math.max(0, Math.min(Math.ceil(n / ALL_COLS) - ALL_ROWS, allv.topRow + d));
    if (!n || to === allv.topRow) return;
    var i = cur && cur._app && cur.classList.contains('alltile') ? cur._i : allv.topRow * ALL_COLS;
    i += (to - allv.topRow) * ALL_COLS;
    allv.topRow = to;
    focusAllTile(i);
  }

  function allKey(k) {
    if (k === KEY.BACK) return show('home');
    if (k === KEY.OK) { if (cur && cur._ok) cur._ok(); return; }
    var toEnd = (k === KEY.RIGHT) !== rtl, toStart = (k === KEY.LEFT) !== rtl;
    if (k !== KEY.LEFT && k !== KEY.RIGHT) toEnd = toStart = false;
    var n = allCount(), from = cur && cur._app && cur.classList.contains('alltile') ? cur._i : -1;
    if (cur === allv.back) {
      if (toEnd) focus(allv.chip);
      else if (k === KEY.DOWN) focusAllTile(allv.topRow * ALL_COLS);
    } else if (cur === allv.chip) {
      if (toStart) focus(allv.back);
      else if (k === KEY.DOWN) focusAllTile(Math.min(n - 1, allv.topRow * ALL_COLS + ALL_COLS - 1));
    } else if (from < 0) focusAllTile(0);
    else {
      var col = from % ALL_COLS;
      if (toStart && col > 0) focusAllTile(from - 1);
      else if (toEnd && col < ALL_COLS - 1 && from + 1 < n) focusAllTile(from + 1);
      else if (k === KEY.DOWN && from + ALL_COLS < n) focusAllTile(from + ALL_COLS);
      else if (k === KEY.DOWN && Math.floor(from / ALL_COLS) < Math.floor((n - 1) / ALL_COLS)) focusAllTile(n - 1);
      else if (k === KEY.UP && from >= ALL_COLS) focusAllTile(from - ALL_COLS);
      else if (k === KEY.UP) focus(col < 3 ? allv.back : allv.chip);
    }
  }

  /** The chip's prayer and countdown, every second while All apps is in front. */
  function renderAll() {
    var now = Date.now() + home.shift;
    if (!home.day || Text.secondsUntil(home.day.nextTime, now) === 0) home.day = dayAt(now + 1000);
    setText(allv.chipLabel, t.chip(names(home.day)[home.day.nextIndex]));
    setText(allv.chipTime, t.d(leftText(home.day.nextTime, now)));
  }

  /** Hold OK on an app: the arrange list (AllAppsActivity.openMenu), over the grid. */
  function arrange(x) {
    var a = x._app, favs = favSlots().map(function (f) { return f.id; }), at = favs.indexOf(a.id);
    var labels = [], acts = [];
    if (at >= 0) {
      if (at > 0) { labels.push(t.moveEarlier()); acts.push(function () { swapFav(favs, at, at - 1); }); }
      if (at < favs.length - 1) { labels.push(t.moveLater()); acts.push(function () { swapFav(favs, at, at + 1); }); }
      // At four, another app would only take its place on Home's row.
      if (favs.length > FAV_SLOTS) { labels.push(t.removeFav()); acts.push(function () { favs.splice(at, 1); saveFavs(favs); }); }
    } else {
      // At the end of Home's row; «تقديمه» brings it forward.
      if (favs.length < FAV_MAX) { labels.push(t.addFav()); acts.push(function () { favs.push(a.id); saveFavs(favs); }); }
      favs.forEach(function (id, j) {
        var f = appById(id);
        labels.push(t.putInPlaceOf(f ? appName(f) : id));
        acts.push(function () { favs[j] = a.id; saveFavs(favs); });
      });
    }
    if (removable(a)) { labels.push(t.uninstall()); acts.push('uninstall'); }
    labels.push(t.cancel());
    acts.push(null);
    openChooser(appName(a), labels, -1, function (i) {
      if (!acts[i]) return;
      if (acts[i] === 'uninstall') return setTimeout(function () { askUninstall(a); }, 0);
      acts[i]();
      allv.focusId = a.id;
      allv.show();
    });
  }
  /** Apps the viewer installed; never Afnon, nor the Homebrew Channel, whose root everything here runs on. */
  function removable(a) { return !!a.removable && !HIDDEN_IDS[a.id] && a.id !== 'org.webosbrew.hbchannel'; }
  /** Asked once more, with keeping it first: an app's own data goes with it. */
  function askUninstall(a) {
    openChooser(t.uninstallAsk(appName(a)), t.uninstallAnswers(), -1, function (i) { if (i === 1) uninstall(a); });
  }
  /**
   * The boot script removes it (the page may not); the list is read again until the app is gone, 30 s at most. The focus
   * stays the viewer's: gotApps keeps it where it is, and the bar speaks of this app only while it has the focus.
   */
  function uninstall(a) {
    var name = appName(a), looks = 0;
    function say(s) { if (screen === allv && !ch.on && cur && cur._app && cur._app.id === a.id) allInfo(name, s); }
    say(t.uninstalling(name));
    luna(SVC + 'uninstall', { id: a.id }, function (r) {
      if (r.stub) STUB_APPS = STUB_APPS.filter(function (x) { return x[0] !== a.id; });
      else if (!r.listening) { note('uninstall ' + a.id + ': the boot script is not listening'); return say(t.restartOnce()); }
      (function look() {
        setTimeout(function () {
          if (!appById(a.id)) return;
          if (++looks > 15) return say(t.uninstallFailed(name));
          loadApps();
          look();
        }, 2000);
      })();
    });
  }
  function swapFav(favs, i, j) {
    var x = favs[i];
    favs[i] = favs[j];
    favs[j] = x;
    saveFavs(favs);
  }
  /**
   * Home's row as it was arranged. A saved app that isn't installed just now was never on the row to be taken off it, so it keeps its
   * place; the defaults are nobody's choice, so only what was saved is kept (Apps.saveFavourites).
   */
  function saveFavs(favs) {
    (S.favs || []).forEach(function (id, i) { if (!appById(id) && favs.indexOf(id) < 0) favs.splice(i, 0, id); });
    S.favs = favs;
    saveSettings();
    fillHomeApps();
  }

  // ---------------------------------------------------------------- the reminder card (mode "approach")

  /** "Asr in 13 minutes" at the bottom end; after a short pause (PAUSE_MS) it takes focus until Got it, Today's prayers or Back. */
  function showReminder() {
    if (!home.ready) return;
    if (home.card) dismissReminder();
    var now = Date.now() + home.shift, day = dayAt(now), n = names(day);
    var card = home.card = el('div', 'card', home.el);
    placeEnd(card, 96, 1080 - 56 - 300);
    card.style.top = '';
    card.style.bottom = '56px';
    el('div', 'lbl caps', card, t.apLabel());
    home.cardFor = day.nextTime;
    home.cardTitle = el('div', 'title dispb', card);
    reminderTitle(n[day.nextIndex]);
    fit(el('div', 'sub', card, t.apSub(clockText(day.nextTime), !adhanIsOn(day.nextIndex))), 24, 24, 680 - 2 * (36 + 6), '400 Xpx Alexandria');
    var btns = el('div', 'btns', card);
    var ok = el('div', 't cbtn fill', btns, t.apOk());
    var go = el('div', 't cbtn line', btns, t.dayTitle());
    ok._ok = dismissReminder;
    go._ok = function () { dismissReminder(); openDay(); };
    ok._focus = go._focus = cardHints;
    home.cardOk = ok;
    home.cardDay = go;
    home.cardReturn = cur;
    pauseKeys(ok);
    setHints(home.hints, [t.hintOk(t.apOk()), t.hintClose()]);
  }
  /** Its minutes, now and each minute that it stays. */
  function reminderTitle(name) {
    var left = Text.secondsUntil(home.cardFor, Date.now() + home.shift);
    setText(home.cardTitle, t.apTitle(name, Math.floor((left + 59) / 60), Text.durationUp(left)));
    home.cardTitle.style.fontSize = '';
    fitTitle(home.card);
  }
  /** A card's two buttons, each with its own words in the hint; none while an update is under way, when OK does nothing. */
  function cardHints() { setHints(home.hints, [home.card._state && this === home.cardOk && busy() ? '' : t.hintOk(this.textContent), t.hintClose()]); }
  /** A card's title a little smaller if that keeps it to one line, rather than one word alone on a second. */
  function fitTitle(card) {
    var e = card.querySelector('.title'), px = parseFloat(getComputedStyle(e).fontSize), size = px;
    e.style.whiteSpace = 'nowrap';
    while (size > 34 && e.scrollWidth > e.clientWidth) e.style.fontSize = (size -= 1) + 'px';
    if (e.scrollWidth > e.clientWidth) e.style.fontSize = '';
    e.style.whiteSpace = '';
  }
  function dismissReminder() {
    if (!home.card) return;
    home.el.removeChild(home.card);
    home.card = null;
    home.cardAsked = false;
    if (pauseFor === home.cardOk) pauseFor = null;
    // Back to what had the focus: the fasting cards come and go by themselves, up to five times a day.
    if (screen === home) focus(usable(home.cardReturn) ? home.cardReturn : home.foot);
    home.cardReturn = home.cardTitle = null;
    settle();
  }
  // ---------------------------------------------------------------- the fasting card (Afnon's TCL build)

  /**
   * The fast this moment comes before (Afnon's Fasts.upcoming): the one whose card is due after the latest prayer, so
   * from 10 minutes after Fajr of the day before; else, from midnight until its Fajr, the fast that is today.
   * Prayer.fastInfo plus tomorrow and suhoor (its Fajr), or null.
   */
  function fastUpcoming(d, nowMs) {
    var f = P.fastDue(clock, d.times[DHUHR], P.fastSlot(d.times, nowMs), S.hijri, S.fasts);
    if (f) f.tomorrow = true;
    // After midnight, before Fajr (Sunrise is still today's: after Isha the day's Fajr is tomorrow's).
    else if (nowMs < d.times[FAJR] && nowMs < d.times[SUNRISE]) {
      var kind = P.fastKind(d.hijriMonth, d.hijriDay, d.weekday, S.fasts);
      if (kind < 0) return null;
      f = P.fastInfo(kind, { day: d.hijriDay, month: d.hijriMonth, year: d.hijriYear }, d.weekday, 'today');
      f.tomorrow = false;
    } else return null;
    f.suhoor = d.suhoorEnd;
    return f;
  }

  var FAST_CARD_MS = 20000, QUIET_CARD_MS = 8000, PINNED_CARD_MS = 120000;
  /** Each kind's icon (Fasts.icon): the full moon, the Kaaba, Arafah's hill, the moon, and a calendar for Mon/Thu. */
  var FAST_ICONS = ['fullmoon', 'kaaba', 'mountain', 'moon', 'moon', 'moon', 'calendar', 'calendar'];
  /**
   * A voluntary fast (f: fastUpcoming): its icon, its day among its days as dots, the hadith on its virtue with the
   * source, and the fast's weekday and date with suhoor's end as a pill; at the bottom end like the reminder card,
   * with Got it. Monday and Thursday are quiet (a smaller title and icon, as they come every week), but their first
   * card has its hadith too, like every other fast (Afnon has none for them). A fast on a Monday or Thursday
   * adds «يوافق يوم الاثنين، فاجمع فيه بين النيتين» and Ibn Baz's words. mode 'short' (the prayers after its first
   * card): no hadith or source, 8 s; 'pinned' (from Home's chip): until OK, Back or the remote moves on, 2 minutes at most.
   */
  function showFast(f, mode) {
    if (!home.ready) return;
    if (home.card) dismissReminder();
    var kind = f.kind, quiet = P.fastQuiet(kind), short = mode === 'short';
    var card = home.card = el('div', 'card fastcard' + (kind === P.ARAFAH ? ' arafah' : '') + (quiet ? ' quiet' : ''), home.el);
    placeEnd(card, 96, 0);
    card.style.top = '';
    card.style.bottom = '56px';
    var row = el('div', 'frow', card);
    row.appendChild(icon(FAST_ICONS[kind], quiet ? 52 : 64, 1.6, 'ficon'));
    var words = el('div', 'fwords', row);
    el('div', 'lbl caps', words, t.fastLabel());
    // One wording with Home's chip, without the weekday: the last row names it.
    el('div', 'title dispb', words, quiet || (!t.ar && f.tomorrow) ? t.fastTitle(kind, f.day)
      : t.fastHome(kind, f.day, null, f.tomorrow));
    fitTitle(card);
    var detail = t.fastDetail(kind, f.day);
    if (detail) el('div', 'sub', words, detail);
    var dots = P.fastDots(kind, f.day);
    if (dots) {
      var dr = el('div', 'fdots', words);
      for (var i = 0; i < dots[0]; i++) el('i', i === dots[1] ? 'on' : null, dr);
    }
    if (f.also) {
      el('div', 'fboth', words, t.fastBoth(f.weekday));
      if (!short) el('div', 'fbothsrc', words, t.fastBothSource());
    }
    var virtue = short ? null : t.fastVirtue(kind);
    if (virtue) {
      el('div', 'frule', card);
      el('div', 'fquote', card, virtue);
      el('div', 'fsrc', card, t.fastSource(kind));
    }
    var last = el('div', 'flast', card);
    el('span', 'fdate', last, t.fastDate(f.weekday, f.day, f.month));
    el('span', 'fpill', last, t.suhoorEnds(clockText(f.suhoor)));
    var btns = el('div', 'btns', card);
    var ok = el('div', 't cbtn fill', btns, t.apOk());
    ok._ok = dismissReminder;
    home.cardFor = f.suhoor;
    home.cardOk = home.cardDay = ok;
    home.cardReturn = cur;
    home.cardAsked = mode === 'pinned';
    if (home.cardAsked) { focus(ok); settle(); } else pauseKeys(ok);
    setHints(home.hints, [t.hintOk(t.apOk()), t.hintClose()]);
    clearTimeout(home.cardTimer);
    home.cardTimer = setTimeout(function () { if (home.card === card) { dismissReminder(); settle(GONE_MS); } },
      mode === 'pinned' ? PINNED_CARD_MS : short ? QUIET_CARD_MS : FAST_CARD_MS);
  }
  /**
   * The fast's card, once per prayer before it, when it is due and Home is in front; the first for a fast is the full
   * one. With at= (a test) it runs at Home's moved clock and remembers only until the page restarts, so the real
   * day still has its cards.
   */
  var testFasted = '', testFull = '';
  function fastTick(nowMs) {
    if (screen !== home || home.card || dream.on || offv.on || ch.on) return;
    var test = home.shift !== 0;
    if (test) nowMs += home.shift;
    var d = test ? dayAt(nowMs) : watch.day, f = fastUpcoming(d, nowMs);
    if (!f || !f.tomorrow) return;
    if (f.slotKey === (test ? testFasted : S.fasted)) return;
    var full = f.key !== (test ? testFull : S.fastFull);
    if (test) { testFasted = f.slotKey; testFull = f.key; }
    else {
      S.fasted = f.slotKey;
      S.fastFull = f.key;
      saveSettings();
    }
    showFast(f, full ? null : 'short');
  }

  function cardKey(k) {
    if (k === KEY.BACK) return dismissReminder();
    if (k === KEY.OK) return cur && cur._ok && cur._ok();
    // A fast's card opened from its chip: the remote moving on closes it, or it stays over Home until OK or Back.
    if (home.cardAsked && home.cardDay === home.cardOk) { dismissReminder(); unsettle(); return homeKey(k); }
    if (k === KEY.LEFT || k === KEY.RIGHT) focus(((k === KEY.RIGHT) !== rtl) ? home.cardDay : home.cardOk);
  }

  // ---------------------------------------------------------------- Prayer day (PrayerDayActivity)

  var day = screens.day = {
    lastMinute: -1, d: null, lastRow: 0, fromSettings: false, picker: null,
    build: buildDay,
    show: function () {
      day.lastMinute = -1;
      renderDay(true);
      focus(day.rows[day.d.nextIndex].el);
      if (day.fromSettings) openPicker();
    },
    hide: function () { closePickerView(); }
  };

  function openDay(fromSettings) {
    day.fromSettings = !!fromSettings;
    show('day');
  }

  function buildDay() {
    var e = day.el = el('div', 'screen', stage);
    e.id = 'day';
    // The arch's words and the hint line sit where Home has them, so nothing shifts when this screen opens over it.
    day.arch = buildArch(e, 488, 24, 16, 'var(--mist)', 0);
    var head = place(el('div', 'col', e), 760, 56);
    var title = el('div', 'dispb', head, t.dayTitle());
    title.style.cssText = 'font-size:64px;line-height:1.1';
    day.dates = el('div', 'mist', head);
    day.dates.style.marginTop = '8px';

    var pill = day.homePill = placeEnd(el('div', 't pill clear', e), 96, 56, null, 72);
    pill.style.padding = '0 28px';
    pill.appendChild(icon('back', 28, 2, 'flip'));
    var hl = el('span', null, pill, t.home());
    hl.style.cssText = 'font-size:' + fs(24) + ';margin:0 12px';
    pill._ok = function () { show('home'); };
    pill._focus = function () { setHints(day.hints, [t.hintOk(t.home())]); };

    // The day in detail, beside the Home pill (on its start side), once the Home pill has its width.
    var dp = day.detailsPill = placeEnd(el('div', 't pill clear', e), 96, 56, null, 72);
    dp.style.padding = '0 28px';
    var dl = el('span', null, dp, t.day('open'));
    dl.style.cssText = 'font-size:' + fs(24);
    dp._ok = openDayTimes;
    dp._focus = function () { setHints(day.hints, [t.hintOk(t.day('open')), t.day('hintDetails')]); };
    setTimeout(function () { dp.style[rtl ? 'left' : 'right'] = (96 + pill.offsetWidth + 28) + 'px'; }, 0);

    day.rows = [];
    for (var i = 0; i < 6; i++) day.rows.push(dayRow(e, i));
    buildQibla(e);
    day.hints = hintsEl(e, 760, 962);
  }

  function dayRow(parent, i) {
    var r = { state: -1 };
    var b = r.el = place(el('div', 't r4 dayrow', parent), 760, 236 + i * 116, 620, 104);
    r.nm = el('div', 'nm', b);
    r.st = el('div', 'st', b);
    r.tm = timeEl(b, 'tm disp num');
    r.bell = el('div', 'bell', b);
    r.bell.appendChild(icon('bell', 26, 2));
    // Sunrise has no adhan, so no bell promises one; its place stays, and the times keep their column.
    if (i === SUNRISE) r.bell.style.visibility = 'hidden';
    else b._ok = function () { openBell(i); };
    b._focus = function () {
      day.lastRow = i;
      setHints(day.hints, (i === SUNRISE ? [] : [t.hintOk(t.bellToggle())]).concat(t.hintQibla(), t.hintBackHome()));
    };
    return r;
  }
  /**
   * A prayer's adhan, on or off: a list that opens on what it is now, so pressing OK again and again changes nothing. One OK used
   * to turn it off at once, and this screen opens on the next prayer: a double press on Home's button cost its adhan.
   */
  function openBell(i) {
    openChooser(day.rows[i].nm._t, [t.bell(true), t.bell(false)], adhanIsOn(i) ? 0 : 1, function (k) {
      if ((k === 0) === adhanIsOn(i)) return;
      // With the adhan off as a whole (Settings) every bell here is off: this one alone comes on.
      if (!S.adhan) { S.adhan = true; S.bells = S.bells.map(function () { return 0; }); }
      S.bells[i] = k === 0 ? 1 : 0;
      saveSettings();
      for (var j = 0; j < 6; j++) paintBell(j);
      watchRearm(Date.now());
      configureService();
    });
  }

  function paintBell(i) {
    var on = adhanIsOn(i), r = day.rows[i];
    r.bell.className = 'bell ' + (on ? 'on' : 'off');
  }

  function buildQibla(parent) {
    var q = place(el('div', 'qpanel', parent), 1424, 236);
    el('div', 'lbl caps', q, t.qibla());
    day.dial = dial(q, 260);
    day.dial.svg.style.marginTop = '14px';
    day.northLabel = el('div', 'mist', q);
    day.northLabel.style.cssText = 'font-size:' + fs(20) + ';margin-top:8px';
    day.degrees = el('div', 'deg disp num ltr', q);
    day.direction = el('div', 'dir', q);
    day.qHint = el('div', 'hint', q);
    var b = day.room = place(el('div', 't roombtn', parent), 1424 + 32, 236 + 698 - 28 - 64, 400 - 64, 64);
    day.roomLabel = el('span', null, b);
    b._ok = openPicker;
    b._focus = function () { setHints(day.hints, [t.hintOk(day.roomLabel._t || ''), t.hintTimes()]); };
  }

  /** The Qibla dial (QiblaView, 360 viewBox): north up, a gold needle at the bearing, the Kaaba at its tip. */
  function dial(parent, size) {
    var d = {};
    var s = d.svg = svgEl('svg', { viewBox: '0 0 360 360', width: size, height: size, 'class': 'dial' }, parent);
    svgEl('circle', { cx: 180, cy: 180, r: 160, 'class': 'ring' }, s);
    svgEl('circle', { cx: 180, cy: 180, r: 120, 'class': 'ring2' }, s);
    svgEl('path', { d: 'M180 20V38M180 322V340M20 180H38M322 180H340', 'class': 'tick' }, s);
    svgEl('path', { d: 'M180 34L170 56H190Z', 'class': 'n' }, s);
    d.tv = svgEl('path', { d: 'M180 66L173 82H187Z', 'class': 'tvn' }, s);
    d.needle = svgEl('g', {}, s);
    svgEl('line', { x1: 180, y1: 180, x2: 180, y2: 30, 'class': 'needle' }, d.needle);
    svgEl('rect', { x: 167, y: 14, width: 26, height: 26, rx: 3, 'class': 'kaaba' }, d.needle);
    svgEl('circle', { cx: 180, cy: 180, r: 10, 'class': 'hub' }, s);
    return d;
  }
  function setDial(d, bearing, north) {
    d.needle.setAttribute('transform', 'rotate(' + bearing.toFixed(1) + ' 180 180)');
    if (north == null) d.tv.style.display = 'none';
    else { d.tv.style.display = ''; d.tv.setAttribute('transform', 'rotate(' + north.toFixed(1) + ' 180 180)'); }
  }

  /** Every second: countdown and row statuses. Once a minute, or when a prayer time arrives: everything else. */
  function renderDay(force) {
    var now = Date.now() + home.shift;
    var minute = Math.floor(now / 60000);
    var arrived = day.d && Text.secondsUntil(day.d.nextTime, now) === 0;
    if (force || arrived || minute !== day.lastMinute || !day.d) {
      day.lastMinute = minute;
      day.d = dayAt(arrived ? now + 1000 : now);
      renderDayMinute(now);
    }
    renderCountdown(day.arch, day.d, now, false);
    for (var i = 0; i < 6; i++) {
      var r = day.rows[i], s = r.state;
      setText(r.st, s === 1 ? t.rowNow() : s === 0 ? t.passed(i === SUNRISE) : t.in(leftText(day.d.times[i], now)));
    }
  }

  function renderDayMinute(now) {
    var d = day.d, a = day.arch, n = names(d);
    setText(day.dates, hijriText(d) + t.sep() + t.gregorianDate(clock.wall(now)) + t.sep() + t.city());
    setText(a.label, d.friday && d.nextIndex === DHUHR ? t.jumuahLabel() : t.nextPrayer());
    setText(a.name, n[d.nextIndex]);
    setText(a.sub, t.methodName(method()));
    setText(a.sub2, t.school(S.madhab));
    for (var i = 0; i < 6; i++) {
      var r = day.rows[i];
      var st = i === d.nowIndex ? 1 : (i !== d.nextIndex && d.times[i] <= now ? 0 : 2);
      if (r.state !== st) {
        r.state = st;
        r.el.classList.toggle('now', st === 1);
        r.el.classList.toggle('past', st === 0);
      }
      setText(r.nm, n[i]);
      setTime(r.tm, d.times[i]);
      paintBell(i);
    }
    // One column for the times, so the words beside them line up.
    var widest = 120;
    // All cleared, then all measured: one layout, not six.
    day.rows.forEach(function (r) { r.tm.style.minWidth = ''; });
    day.rows.forEach(function (r) { widest = Math.max(widest, Math.ceil(r.tm.offsetWidth)); });
    day.rows.forEach(function (r) { r.tm.style.minWidth = widest + 'px'; });
    var facing = S.facing;
    setText(day.roomLabel, t.roomButton(facing >= 0));
    if (facing < 0) {
      // Room direction unknown: north-up, as in the design.
      setDial(day.dial, d.qibla, null);
      setText(day.degrees, t.d(Math.round(d.qibla) + '°'));
      setText(day.northLabel, t.north());
      setText(day.direction, t.qiblaDirection(d.qibla));
      setText(day.qHint, t.qiblaHint());
    } else {
      // The top of the dial is the TV, so the needle points the way to turn from the sofa.
      var rel = (((d.qibla - facing) % 360) + 360) % 360;
      setDial(day.dial, rel, (360 - facing) % 360);
      // How far to turn from the TV, as the needle and the words say; not the compass bearing.
      setText(day.degrees, t.d(Math.round(Math.min(rel, 360 - rel)) + '°'));
      setText(day.northLabel, t.tvMarker());
      setText(day.direction, t.qiblaRelative(rel));
      setText(day.qHint, t.facingLine(facing));
    }
    // One line, or it pushes the hint onto the button.
    fit(day.direction, 24, 20, 400 - 2 * 32, '400 Xpx Alexandria');
  }

  function dayKey(k) {
    if (day.picker && day.picker.on) return pickerKey(k);
    if (k === KEY.BACK) return leaveDay();
    if (k === KEY.OK) return cur && cur._ok && cur._ok();
    // Written for LTR, where the Qibla side is to the right; in Arabic Left/Right swap.
    if (rtl && k === KEY.LEFT) k = KEY.RIGHT;
    else if (rtl && k === KEY.RIGHT) k = KEY.LEFT;
    var rows = day.rows, from = -1, i;
    for (i = 0; i < 6; i++) if (rows[i].el === cur) from = i;
    var to = null;
    if (cur === day.room) to = k === KEY.LEFT ? rows[day.lastRow].el : k === KEY.UP ? day.homePill : null;
    else if (cur === day.homePill) to = k === KEY.DOWN ? rows[0].el : k === KEY.LEFT ? day.detailsPill : null;
    else if (cur === day.detailsPill) to = k === KEY.RIGHT ? day.homePill : k === KEY.DOWN ? rows[0].el : null;
    else if (from < 0) to = rows[day.d.nextIndex].el;
    else if (k === KEY.RIGHT) to = day.room;
    else if (k === KEY.UP) to = from === 0 ? day.homePill : rows[from - 1].el;
    else if (k === KEY.DOWN) to = rows[Math.min(5, from + 1)].el;
    if (to) focus(to);
  }

  function leaveDay() {
    if (day.fromSettings) { day.fromSettings = false; show('settings'); }
    else show('home');
  }

  // The room-direction picker: a dimmed screen with the tip, the value and a preview dial.
  function openPicker() {
    if (!day.picker) {
      var p = day.picker = { scrim: el('div', 'scrim', day.el) };
      var box = el('div', 'box', p.scrim);
      box.style.cssText = 'width:1100px;left:410px;top:170px;padding:48px 56px';
      var title = el('div', 'dispb gold', box, t.roomTitle());
      title.style.cssText = 'font-size:' + fs(52) + ';line-height:1.2';
      var tip = el('div', null, box, t.roomTip());
      tip.style.cssText = 'font-size:' + fs(26) + ';line-height:1.6;margin-top:20px';
      var body = el('div', 'row', box);
      body.style.marginTop = '32px';
      p.dial = dial(body, 240);
      var vals = el('div', 'col', body);
      vals.style[rtl ? 'marginRight' : 'marginLeft'] = '48px';
      p.value = el('div', 'disp', vals);
      p.value.style.cssText = 'font-size:64px;line-height:1.1';
      p.where = el('div', null, vals);
      // Amiri's tails (لم, جنوب) reach below their line.
      p.where.style.cssText = 'font-size:' + fs(28) + ';color:var(--gold2)' + (rtl ? ';margin-top:16px' : '');
      var keys = el('div', 'mist', box, t.roomKeys());
      keys.style.cssText = 'font-size:' + fs(22) + ';margin-top:32px;white-space:pre';
    }
    // Not set (-1) stays so until an arrow is pressed: OK on the untouched panel saved north for a room nobody had measured.
    day.picker.facing = S.facing;
    day.picker.on = true;
    day.picker.scrim.classList.add('on');
    blur();
    renderPicker();
    settle();
  }
  function renderPicker() {
    var p = day.picker, rel = (((day.d.qibla - p.facing) % 360) + 360) % 360;
    if (p.facing < 0) {
      setDial(p.dial, day.d.qibla, null);
      setText(p.value, t.notSet());
      return setText(p.where, t.qiblaDirection(day.d.qibla));
    }
    setDial(p.dial, rel, (360 - p.facing) % 360);
    setText(p.value, t.bearingLabel(p.facing));
    setText(p.where, t.qiblaRelative(rel));
  }
  function closePickerView() {
    if (!day.picker || !day.picker.on) return;
    day.picker.on = false;
    day.picker.scrim.classList.remove('on');
  }
  function closePicker(saveIt) {
    if (saveIt) { S.facing = day.picker.facing; saveSettings(); }
    closePickerView();
    settle();
    if (day.fromSettings) return leaveDay();
    renderDayMinute(Date.now() + home.shift);
    focus(day.room);
    day.room._focus();
  }
  /** Right/Left turn by 5° (clockwise is always Right), Up/Down by 45° to the next whole direction. */
  function pickerKey(k) {
    var p = day.picker, v = p.facing;
    if (k === KEY.BACK || k === KEY.OK) return closePicker(k === KEY.OK);
    if (v < 0) v = 0;
    else if (k === KEY.RIGHT) v += 5;
    else if (k === KEY.LEFT) v -= 5;
    else if (k === KEY.UP) v = (Math.floor(v / 45) + 1) * 45;
    else if (k === KEY.DOWN) v = (Math.floor((v + 44) / 45) - 1) * 45;
    p.facing = ((v % 360) + 360) % 360;
    renderPicker();
  }

  // ---------------------------------------------------------------- The day in detail (Afnon's DayTimesActivity)

  /*
   * Opened from Today's prayers: the prayer times with the five forbidden times, and the chosen and necessity times
   * of Asr (until the sun yellows) and Isha (until the middle of the night). Three looks, drawn on one canvas: OK
   * turns to the next look and remembers it (S.dayShape); the arrows move between the windows (or the prayers, in
   * the one prayer at a time look); Back returns to now, then to Today's prayers.
   *
   * The forbidden times by the sun are estimates: 15 minutes after sunrise, 10 before Dhuhr, 15 before Maghrib,
   * after Ibn Uthaymeen (Fatawa Nur ala al-Darb); they show with a ≈. Every window shows its hadith, word for word
   * as Afnon checked it in Shamela (Text.day "q.<id>" and "src.<id>"): Muslim 612, 681, 831, 832; al-Bukhari 586,
   * 1145. Drawn in the Arabic layout's coordinates; English mirrors them, as in Afnon.
   */
  var DT_HALF = 0, DT_TURN = 1, DT_BAND = 2, DT_LOOKS = 3;
  var W_PRAYER = 0, W_NEED = 1, W_FREE = 2, W_STRICT = 3, W_SOFT = 4;
  var SUNRISE_MIN = 15, ZENITH_MIN = 10, YELLOW_MIN = 15;

  function Win(id, a, b, kind, strict) {
    this.id = id; this.a = a; this.b = b; this.kind = kind; this.strict = !!strict;
  }
  Win.prototype.isStrict = function () { return this.kind === W_STRICT || this.strict; };
  Win.prototype.has = function (x) { return x >= this.a && x < this.b; };

  var dt = screens.daytimes = {
    look: 0, focus: -1, page: -1, nowPage: 0, lastMinute: -1, m: null, tr: null, anim: 0,
    build: buildDayTimes,
    show: function () {
      blur();
      dt.look = Math.max(0, Math.min(DT_LOOKS - 1, S.dayShape | 0));
      dt.lastMinute = -1;
      dtCompute(dtNow());
      dtDefaults();
      dtHeader();
      dtHints();
      dtDraw();
      // The faces the canvas uses may still be loading the first time: draw again once they are in.
      if (document.fonts && document.fonts.load && !dt.fontsAsked) {
        dt.fontsAsked = true;
        var faces = ['400 26px Alexandria', '500 26px Alexandria', '600 26px Alexandria', '400 26px Amiri',
          '700 26px Amiri', '400 26px Marcellus'];
        var left = faces.length;
        var done = function () { if (--left === 0 && screen === dt) { dtHeader(); dtDraw(); } };
        faces.forEach(function (f) { document.fonts.load(f).then(done, done); });
      }
    }
  };

  function openDayTimes() { show('daytimes'); }

  /** Home's moved clock (at=) moves this screen too, so its looks can be checked at any time of day. */
  function dtNow() { return Date.now() + home.shift; }

  function buildDayTimes() {
    var e = dt.el = el('div', 'screen', stage);
    e.id = 'daytimes';
    var c = dt.canvas = el('canvas', null, e);
    c.width = 1920;
    c.height = 1080;
    c.style.cssText = 'position:absolute;left:0;top:0;width:1920px;height:1080px';
    dt.ctx = c.getContext('2d');
    var head = dt.head = place(el('div', 'col', e), 96, 56);
    var title = el('div', 'dispb', head, t.day('title'));
    title.style.cssText = 'font-size:' + fs(52) + ';line-height:1.1';
    dt.dates = el('div', 'mist', head);
    dt.dates.style.cssText = 'font-size:' + fs(26) + ';margin-top:8px';
    dt.hints = hintsEl(e, 96, 984);
  }

  function dtHeader() {
    var m = dt.m, d = dayAt(dtNow());
    setText(dt.dates, hijriText(d) + t.sep() + t.gregorianDate(clock.wall(dtNow())) + t.sep() + t.city());
    dt.headW = dt.head.offsetWidth || 720;
    dt.headH = dt.head.offsetHeight || 120;
    return m;
  }

  /** The hint line; while a window is picked, Back goes back to now. */
  function dtHints() {
    setHints(dt.hints, [
      t.day(dt.look === DT_TURN ? 'hintPrayer' : 'hintMoveLR'),
      t.day('hintLook', t.day('look' + (dt.look + 1) % DT_LOOKS)),
      t.day(dt.focus >= 0 ? 'hintNow' : 'hintBack')
    ]);
  }

  /**
   * At rest nothing is picked (gold means focus, and the screen opens on now, not on a choice); the first arrow
   * picks what is happening now. The one prayer at a time look opens on the current prayer's page.
   */
  function dtDefaults() {
    if (dt.look === DT_TURN) dt.page = dt.m.nowPage;
    else dt.focus = -1;
  }

  // ---- the model, in minutes from the day's origin (its Fajr); refreshed each minute

  function dtCompute(nowMs) {
    var s = { method: method(), madhab: S.madhab, adjust: S.adjust };
    // The day runs from Fajr to the next Fajr: before today's Fajr, it is still yesterday's.
    var today = P.timesFor(s, clock, nowMs, 0);
    var back = nowMs < today[FAJR] ? -1 : 0;
    var base = back === 0 ? today : P.timesFor(s, clock, nowMs, -1);
    var next = P.timesFor(s, clock, nowMs, back + 1);
    var m = { origin: base[FAJR] };
    function mm(ms) { return (ms - m.origin) / 60000; }
    m.fajr = 0;
    m.sunrise = mm(base[SUNRISE]);
    m.dhuhr = mm(base[DHUHR]);
    m.asr = mm(base[ASR]);
    m.maghrib = mm(base[MAGHRIB]);
    m.isha = mm(base[ISHA]);
    m.fajrNext = mm(next[FAJR]);
    m.now = mm(nowMs);
    m.sunriseEnd = m.sunrise + SUNRISE_MIN;
    m.zenith = m.dhuhr - ZENITH_MIN;
    m.yellow = m.maghrib - YELLOW_MIN;
    var night = m.fajrNext - m.maghrib;
    m.half = Math.round(m.maghrib + night / 2);
    m.lastThird = Math.round(m.maghrib + night * 2 / 3);
    // On short summer nights (Zurich in June) Isha comes in after the middle of the night: it then has no chosen time,
    // only its necessity time from the start, and the middle of the night is not one of its marks.
    var chosen = m.half > m.isha;

    var n = m.names = t.prayerNames();
    if (back === 0 && dayAt(nowMs).friday) n[DHUHR] = t.jumuah();

    var wFajr = new Win('fajr', m.fajr, m.sunrise, W_PRAYER), wAfterFajr = new Win('afterFajr', m.fajr, m.sunrise, W_SOFT),
      wSun = new Win('sunrise', m.sunrise, m.sunriseEnd, W_STRICT), wDuha = new Win('duha', m.sunriseEnd, m.zenith, W_FREE),
      wZen = new Win('zenith', m.zenith, m.dhuhr, W_STRICT), wDhuhr = new Win('dhuhr', m.dhuhr, m.asr, W_PRAYER),
      wAsr = new Win('asr', m.asr, m.yellow, W_PRAYER), wAfterAsr = new Win('afterAsr', m.asr, m.maghrib, W_SOFT),
      wYellow = new Win('yellow', m.yellow, m.maghrib, W_NEED, true), wMaghrib = new Win('maghrib', m.maghrib, m.isha, W_PRAYER),
      wIsha = new Win('isha', m.isha, m.half, W_PRAYER), wNeed = new Win('ishaNeed', chosen ? m.half : m.isha, m.fajrNext, W_NEED);
    m.wins = [wFajr, wAfterFajr, wSun, wDuha, wZen, wDhuhr, wAsr, wAfterAsr, wYellow, wMaghrib].concat(chosen ? [wIsha, wNeed] : [wNeed]);
    m.main = m.wins.filter(function (w) { return w.kind !== W_SOFT; });

    m.nextStart = m.fajrNext;
    var starts = [m.fajr, m.dhuhr, m.asr, m.maghrib, m.isha];
    for (var i = 0; i < starts.length; i++) if (starts[i] > m.now) { m.nextStart = starts[i]; break; }

    // One prayer at a time
    function page(tab, name, endName, a, b) {
      return { tab: tab, name: name, endName: endName, a: a, b: b, marks: [], markNames: [], segs: [], soft: null, extra: null };
    }
    var pages = m.pages = [], p;
    p = page(n[0], n[0], t.day('sunUp'), m.fajr, m.sunriseEnd);
    p.marks.push(m.sunrise); p.markNames.push(n[1]);
    p.segs.push(wFajr, wSun); p.soft = wAfterFajr;
    pages.push(p);
    p = page(t.day('duha'), t.day('pageDuha'), n[2], m.sunrise, m.dhuhr);
    p.marks.push(m.sunriseEnd, m.zenith); p.markNames.push(t.day('sunUp'), t.day('zenithMark'));
    p.segs.push(wSun, wDuha, wZen);
    pages.push(p);
    p = page(n[2], n[2], n[3], m.dhuhr, m.asr);
    p.segs.push(wDhuhr);
    pages.push(p);
    p = page(n[3], n[3], n[4], m.asr, m.maghrib);
    p.marks.push(m.yellow); p.markNames.push(t.day('yellowing'));
    p.segs.push(wAsr, wYellow); p.soft = wAfterAsr;
    pages.push(p);
    p = page(n[4], n[4], n[5], m.maghrib, m.isha);
    p.segs.push(wMaghrib);
    pages.push(p);
    p = page(n[5], n[5], n[0], m.isha, m.fajrNext);
    if (chosen) { p.marks.push(m.half); p.markNames.push(t.day('half')); p.segs.push(wIsha); }
    p.marks.push(m.lastThird); p.markNames.push(t.day('lastThird'));
    p.segs.push(wNeed);
    p.extra = [t.day('lastThird.row'), t.day('lastThird.why'), t.day('from', dtTm(m, m.lastThird))];
    pages.push(p);
    m.nowPage = 0;
    for (i = 0; i < pages.length; i++) if (m.now >= pages[i].a && m.now < pages[i].b) m.nowPage = i;
    dt.m = m;
  }

  /** A time of the day; the three edges set by estimate carry a ≈. */
  function dtTm(m, x) {
    var s = clockText(m.origin + Math.round(x * 60000));
    return x === m.sunriseEnd || x === m.zenith || x === m.yellow ? '≈' + s : s;
  }
  function dtRange(m, a, b) { return (t.ar ? '‏' : '') + dtTm(m, a) + ' – ' + dtTm(m, b); }
  /** A stretch of time as h:mm, rounded up to the minute, as Home's countdown writes it. */
  function dtDur(from, to) {
    var x = Math.max(0, Math.ceil(to - from - 1e-6));
    return t.d(Math.floor(x / 60) + ':' + (x % 60 < 10 ? '0' : '') + (x % 60));
  }

  /** The forbidden time going on now (a strict one before the soft one under it), else the next one. */
  function dtRestriction(m) {
    var fs = [
      [W_SOFT, 'r.afterFajr', m.fajr, m.sunrise], [W_STRICT, 'r.sunrise', m.sunrise, m.sunriseEnd],
      [W_STRICT, 'r.zenith', m.zenith, m.dhuhr], [W_SOFT, 'r.afterAsr', m.asr, m.maghrib], [W_STRICT, 'r.yellow', m.yellow, m.maghrib]
    ];
    var inn = null, next = null;
    fs.forEach(function (f) {
      if (m.now >= f[2] && m.now < f[3] && (!inn || f[0] === W_STRICT)) inn = f;
      if (f[2] > m.now && (!next || f[2] < next[2])) next = f;
    });
    if (inn) return [inn[0], t.day('r.now', t.day(inn[1]), dtTm(m, inn[3]))];
    if (!next) return [W_SOFT, t.day('r.next', t.day('r.afterFajr'), dtTm(m, m.fajrNext))];
    return [next[0], t.day('r.next', t.day(next[1]), dtTm(m, next[2]))];
  }

  function dtCurrentMain(m) {
    for (var i = 0; i < m.main.length; i++) if (m.main[i].has(m.now)) return i;
    return -1;
  }

  // ---- time and keys

  function renderDayTimes() {
    var nowMs = dtNow(), minute = Math.floor(nowMs / 60000);
    if (minute === dt.lastMinute) return;
    var first = dt.lastMinute === -1;
    dt.lastMinute = minute;
    if (first) return;
    dtCompute(nowMs);
    dtHeader();
    dtDraw();
  }

  function dayTimesKey(k) {
    var m = dt.m;
    if (k === KEY.BACK) {
      if (dt.look !== DT_TURN && dt.focus >= 0) {
        dt.focus = -1;
        dtHints();
        dtDraw();
      } else {
        show('day');
        if (day.detailsPill) focus(day.detailsPill);
      }
      return;
    }
    if (k === KEY.OK) {
      dt.look = (dt.look + 1) % DT_LOOKS;
      S.dayShape = dt.look;
      saveSettings();
      dt.focus = -1;
      dtDefaults();
      dtHints();
      dtDraw();
      return;
    }
    // Later in the day is Left in Arabic, where time reads right to left; Right in English.
    var later = rtl ? KEY.LEFT : KEY.RIGHT, earlier = rtl ? KEY.RIGHT : KEY.LEFT;
    var step = k === later ? 1 : k === earlier ? -1 : 0;
    if (!step) return;
    if (dt.look === DT_TURN) {
      var np = dt.page + step;
      if (np < 0 || np >= m.pages.length) return;
      dt.page = np;
      dtTurn(step);
    } else {
      dt.focus = dt.focus < 0 ? Math.max(0, dtCurrentMain(m)) : Math.max(0, Math.min(m.main.length - 1, dt.focus + step));
      dtHints();
      dtDraw();
    }
  }

  /*
   * The one prayer at a time look turns to the next page (Afnon swings the whole page, words and all, by 24°; here
   * nothing that is read ever tilts): the old page fades out (TURN_OUT), the new ring sweeps along time from the
   * page's start (from its end when going back) (TURN_SWEEP), each mark's name comes as the sweep reaches its tick,
   * and the middle and the table fade in with a small rise, row after row. The tabs change at once: they show focus.
   */
  var TURN_OUT = 120, TURN_WORDS_OUT = 60, TURN_SWEEP = 380, TURN_TEXT_FROM = 110, TURN_TEXT = 230, TURN_ROW_STEP = 35, TURN_END = 560;
  function dtTurn(dir, from) {
    dt.tr = { from: from == null ? dt.page - dir : from, page: dt.page, dir: dir, start: Date.now() };
    cancelAnimationFrame(dt.anim);
    (function frame() {
      dtDraw();
      if (dt.tr && Date.now() - dt.tr.start < TURN_END) dt.anim = requestAnimationFrame(frame);
      else { dt.tr = null; dtDraw(); }
    })();
  }
  function easeOut(x) { x = Math.max(0, Math.min(1, x)); return 1 - (1 - x) * (1 - x) * (1 - x); }

  // ---- drawing helpers (Arabic coordinates; English mirrors them)

  var DT_C = {};
  /** The colour set, read from the page's tokens so night mode draws in its own colours. */
  function dtColours() {
    var cs = getComputedStyle(html), key = html.className;
    if (DT_C.key === key) return DT_C;
    function v(n) { return cs.getPropertyValue(n).trim(); }
    DT_C = {
      key: key, l950: v('--side'), l900: v('--lapis9'), l800: v('--lapis8'), l700: v('--lapis7'), l800_60: v('--past'),
      ink: v('--ink'), mist: v('--mist'), gold: v('--gold'), line: v('--line'), cur: v('--now-bg'), curText: v('--now-fg'),
      foc: v('--focus-bg'), focText: v('--focus-fg'), ringC: v('--ring'), night: html.classList.contains('night')
    };
    DT_C.hatch = dtHatch(10, DT_C.l950, dtAlpha(DT_C.mist, 0.75), 3.2);
    DT_C.hatchSoft = dtHatch(13, null, dtAlpha(DT_C.mist, 0.42), 2);
    return DT_C;
  }
  /** A #RRGGBB colour at an opacity. */
  function dtAlpha(hex, a) {
    var h = hex.replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    return 'rgba(' + parseInt(h.slice(0, 2), 16) + ',' + parseInt(h.slice(2, 4), 16) + ',' + parseInt(h.slice(4, 6), 16) + ',' + a + ')';
  }
  function dtHatch(size, bg, line, width) {
    var c = document.createElement('canvas');
    c.width = c.height = size;
    var g = c.getContext('2d');
    if (bg) { g.fillStyle = bg; g.fillRect(0, 0, size, size); }
    g.strokeStyle = line;
    g.lineWidth = width;
    g.beginPath();
    g.moveTo(-1, size + 1); g.lineTo(size + 1, -1);
    g.moveTo(-1, 1); g.lineTo(1, -1);
    g.moveTo(size - 1, size + 1); g.lineTo(size + 1, size - 1);
    g.stroke();
    return dt.ctx.createPattern(c, 'repeat');
  }

  var F_UI4 = '400 Xpx Alexandria', F_UI5 = '500 Xpx Alexandria', F_UI6 = '600 Xpx Alexandria';
  function fDisp() { return rtl ? '700 Xpx Amiri' : '400 Xpx Marcellus'; }
  function fNum() { return t.eastern ? '400 Xpx Amiri' : '400 Xpx Marcellus'; }
  var F_SACRED = '400 Xpx Amiri';
  function font(f, size) { return f.replace('X', size); }

  function X(x) { return rtl ? x : 1920 - x; }

  function txt(g, s, x, base, size, f, color, align) {
    if (!s) return;
    g.font = font(f, size);
    g.fillStyle = color;
    g.direction = rtl ? 'rtl' : 'ltr';
    g.textAlign = align === 'C' ? 'center' : ((align === 'R') === rtl ? 'right' : 'left');
    g.textBaseline = 'alphabetic';
    g.fillText(s, X(x), base);
  }
  function tw(g, s, size, f) { g.font = font(f, size); return g.measureText(s).width; }

  /** Lines of s that fit width w. */
  function wrap(g, s, w) {
    var words = s.split(' '), lines = [], line = '';
    for (var i = 0; i < words.length; i++) {
      var tryLine = line ? line + ' ' + words[i] : words[i];
      if (line && g.measureText(tryLine).width > w) { lines.push(line); line = words[i]; } else line = tryLine;
    }
    if (line) lines.push(line);
    return lines;
  }
  /**
   * Wrapped text in a box whose start edge is at right (Arabic coordinates) and width w, lined up with its start
   * edge or centred; rtlText for Arabic whatever the language (the hadith). Returns its height.
   */
  function para(g, s, right, top, w, size, f, color, centre, spacing, rtlText) {
    g.font = font(f, size);
    var lines = wrap(g, s, w), lh = size * (spacing || 1.15);
    g.fillStyle = color;
    g.direction = rtlText || rtl ? 'rtl' : 'ltr';
    g.textBaseline = 'alphabetic';
    var x = centre ? X(right - w / 2) : X(right);
    g.textAlign = centre ? 'center' : rtl ? 'right' : 'left';
    for (var i = 0; i < lines.length; i++) g.fillText(lines[i], x, top + lh * i + size * 0.95);
    return lh * lines.length;
  }

  function rrPath(g, l, tp, r, b, rad) {
    rad = Math.min(rad, (r - l) / 2, (b - tp) / 2);
    g.beginPath();
    g.moveTo(l + rad, tp);
    g.arcTo(r, tp, r, b, rad);
    g.arcTo(r, b, l, b, rad);
    g.arcTo(l, b, l, tp, rad);
    g.arcTo(l, tp, r, tp, rad);
    g.closePath();
  }
  function mx(l, r) {
    var lo = Math.min(l, r), hi = Math.max(l, r);
    return rtl ? [lo, hi] : [1920 - hi, 1920 - lo];
  }
  function rect(g, l, tp, r, b, rad, color) {
    var x = mx(l, r);
    g.fillStyle = color;
    rrPath(g, x[0], tp, x[1], b, rad);
    g.fill();
  }
  function outline(g, l, tp, r, b, rad, color, width, dashed) {
    var x = mx(l, r);
    g.strokeStyle = color;
    g.lineWidth = width;
    g.setLineDash(dashed ? [8, 6] : []);
    rrPath(g, x[0], tp, x[1], b, rad);
    g.stroke();
    g.setLineDash([]);
  }
  function hatchRect(g, l, tp, r, b, rad, soft) {
    var x = mx(l, r);
    g.fillStyle = soft ? DT_C.hatchSoft : DT_C.hatch;
    rrPath(g, x[0], tp, x[1], b, rad);
    g.fill();
  }
  function line(g, x1, y1, x2, y2, color, width, dashed) {
    g.strokeStyle = color;
    g.lineWidth = width;
    g.lineCap = 'round';
    g.setLineDash(dashed ? [4, 6] : []);
    g.beginPath();
    g.moveTo(X(x1), y1);
    g.lineTo(X(x2), y2);
    g.stroke();
    g.setLineDash([]);
    g.lineCap = 'butt';
  }
  /** Shapes on a curve are drawn in the Arabic coordinates and mirrored whole for English. */
  function mirror(g) {
    g.save();
    if (!rtl) { g.translate(1920, 0); g.scale(-1, 1); }
  }

  function swatch(g, kind, x, y, w, h) {
    var l = x - w, c = DT_C;
    if (kind === W_PRAYER) rect(g, l, y - h / 2, x, y + h / 2, 6, c.l700);
    else if (kind === W_NEED) {
      rect(g, l, y - h / 2, x, y + h / 2, 6, c.l800);
      outline(g, l, y - h / 2, x, y + h / 2, 6, c.mist, 2, true);
    } else if (kind === W_FREE) {
      rect(g, l, y - h / 2, x, y + h / 2, 6, c.l800_60);
      outline(g, l, y - h / 2, x, y + h / 2, 6, c.line, 2, false);
    } else if (kind === W_STRICT) hatchRect(g, l, y - h / 2, x, y + h / 2, 6, false);
    else {
      hatchRect(g, l, y - h / 2, x, y + h / 2, 6, true);
      outline(g, l, y - h / 2, x, y + h / 2, 6, dtAlpha(c.mist, 0.42), 2, false);
    }
  }

  function curvePts(cv, a, b, r) {
    var n = Math.max(2, Math.ceil((b - a) / Math.max(0.5, (b - a) / 240))), pts = [];
    for (var i = 0; i <= n; i++) pts.push(cv(a + (b - a) * i / n, r));
    return pts;
  }
  function strokeCurve(g, cv, a, b, r, width, color, dashed) {
    if (b <= a) return;
    var pts = curvePts(cv, a, b, r);
    mirror(g);
    g.strokeStyle = color;
    g.lineWidth = width;
    g.setLineDash(dashed ? [8, 6] : []);
    g.beginPath();
    g.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
    g.stroke();
    g.setLineDash([]);
    g.restore();
  }

  /** At night the current window's dim fill is close to its neighbours': a line along both its edges marks it. */
  function nightEdges(g, cv, a, b, R, rw) {
    if (!DT_C.night) return;
    strokeCurve(g, cv, a, b, R + rw / 2 - 1.5, 3, DT_C.ink);
    strokeCurve(g, cv, a, b, R - rw / 2 + 1.5, 3, DT_C.ink);
  }

  /** The windows along a curve: fills, the focused one in gold, the sun's times hatched, the soft track inside. */
  function ring(g, m, cv, R, rw, focused) {
    var c = DT_C, ci = dtCurrentMain(m), cur = ci >= 0 ? m.main[ci] : null;
    m.main.forEach(function (w) {
      if (w.kind === W_STRICT) return;
      var gp = Math.max(0.6, (w.b - w.a) * 0.004);
      if (w === focused && !w.isStrict()) {
        strokeCurve(g, cv, w.a - 1, w.b + 1, R, rw + 22, c.ringC);
        strokeCurve(g, cv, w.a, w.b, R, rw + 14, c.l900);
        strokeCurve(g, cv, w.a + gp, w.b - gp, R, rw, c.foc);
        return;
      }
      var col = w === cur ? c.cur : w.kind === W_FREE ? c.l800_60 : w.kind === W_NEED ? c.l800 : c.l700;
      strokeCurve(g, cv, w.a + gp, w.b - gp, R, rw, col);
      if (w === cur) nightEdges(g, cv, w.a + gp, w.b - gp, R, rw);
      if (w.kind === W_NEED && w !== cur) {
        strokeCurve(g, cv, w.a + gp, w.b - gp, R + rw / 2 - 1, 2, c.mist, true);
        strokeCurve(g, cv, w.a + gp, w.b - gp, R - rw / 2 + 1, 2, c.mist, true);
      }
      if (w.kind === W_FREE) {
        strokeCurve(g, cv, w.a + gp, w.b - gp, R + rw / 2 - 1, 2, c.line);
        strokeCurve(g, cv, w.a + gp, w.b - gp, R - rw / 2 + 1, 2, c.line);
      }
      if (w.a === m.nextStart) {
        strokeCurve(g, cv, w.a + gp, w.b - gp, R + rw / 2 - 2, 4, c.gold);
        strokeCurve(g, cv, w.a + gp, w.b - gp, R - rw / 2 + 2, 4, c.gold);
      }
    });
    m.main.forEach(function (w) {
      if (!w.isStrict()) return;
      if (w === focused) {
        strokeCurve(g, cv, w.a - 2, w.b + 2, R, rw + 48, c.ringC);
        strokeCurve(g, cv, w.a - 1, w.b + 1, R, rw + 40, c.l900);
        strokeCurve(g, cv, w.a, w.b, R, rw + 32, c.foc);
      } else {
        strokeCurve(g, cv, w.a, w.b, R, rw + 34, dtAlpha(c.mist, 0.94));
        strokeCurve(g, cv, w.a, w.b, R, rw + 30, c.hatch);
      }
    });
    m.wins.forEach(function (w) {
      if (w.kind !== W_SOFT) return;
      var r = R - rw / 2 - 22, edge = dtAlpha(c.mist, 0.5);
      strokeCurve(g, cv, w.a, w.b, r, 18, c.hatchSoft);
      strokeCurve(g, cv, w.a, w.b, r - 9, 2, edge);
      strokeCurve(g, cv, w.a, w.b, r + 9, 2, edge);
    });
  }

  /** Now, as a plaster lamp riding the ring, ringed in the ground so it shows on any fill. */
  function nowDot(g, m, cv, R) {
    var q = cv(m.now, R);
    mirror(g);
    g.fillStyle = DT_C.l900;
    g.beginPath(); g.arc(q[0], q[1], 18, 0, Math.PI * 2); g.fill();
    g.fillStyle = DT_C.ink;
    g.beginPath(); g.arc(q[0], q[1], 13, 0, Math.PI * 2); g.fill();
    g.restore();
  }

  /**
   * A window's short name on the ring's middle, upright, when the window is long enough for it. Written straight
   * along the ring's tangent at the window's middle (Afnon bends it along the arc; a canvas can't without breaking
   * Arabic's joined letters, and the words are short beside the ring's radius).
   */
  function ringWord(g, cv, w, R, s, color, f) {
    var need = tw(g, s, 24, f) + 36, n = 48, len = 0, prev = null;
    for (var i = 0; i <= n; i++) {
      var q = cv(w.a + (w.b - w.a) * i / n, R), p = [X(q[0]), q[1]];
      if (prev) len += Math.sqrt((p[0] - prev[0]) * (p[0] - prev[0]) + (p[1] - prev[1]) * (p[1] - prev[1]));
      prev = p;
    }
    if (len < need) return;
    var mid = (w.a + w.b) / 2, d = (w.b - w.a) / 200;
    var p1 = cv(mid - d, R), p2 = cv(mid + d, R), pm = cv(mid, R);
    var x1 = X(p1[0]), x2 = X(p2[0]), ang = Math.atan2(p2[1] - p1[1], x2 - x1);
    if (x2 < x1) ang += Math.PI;
    g.save();
    g.translate(X(pm[0]), pm[1]);
    g.rotate(ang);
    g.font = font(f, 24);
    g.fillStyle = color;
    g.direction = rtl ? 'rtl' : 'ltr';
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    g.fillText(s, 0, 8);
    g.restore();
  }

  /** The forbidden time now or next, as one line with its swatch at its start. */
  function restrictionLine(g, m, cx, base, align) {
    var r = dtRestriction(m), s = r[1];
    var w = 40 + 14 + tw(g, s, 26, F_UI4), start = align === 'C' ? cx + w / 2 : cx;
    swatch(g, r[0], start, base - 9, 40, 24);
    txt(g, s, start - 54, base, 26, F_UI4, DT_C.ink, 'R');
  }

  function quote(id) { var q = t.day('q.' + id); return q.indexOf('q.') === 0 ? null : q; }
  function source(id) { var q = t.day('src.' + id); return q.indexOf('src.') === 0 ? null : q; }

  /** A window's hadith in the sacred style (Amiri, gold), word for word, and its source under it; returns its bottom. */
  function evidence(g, id, right, top, w, size, centre) {
    var q = quote(id), src = source(id);
    if (!q) return top;
    var h = para(g, q, right, top, w, size, F_SACRED, DT_C.gold, centre, 1.3, true);
    var bottom = top + h;
    if (src) txt(g, src, centre ? right - w / 2 : right, bottom + 30, 22, F_UI4, DT_C.mist, centre ? 'C' : 'R');
    return bottom + 40;
  }
  function withSource(why, id) { var s = source(id); return s ? why + t.sep() + s : why; }

  // ---- label placement

  function box(l, tp, r, b) { return { l: l, t: tp, r: r, b: b }; }
  function hits(a, b) { return a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b; }
  function free(placed, r) { for (var i = 0; i < placed.length; i++) if (hits(placed[i], r)) return false; return true; }
  /** The title and dates (at the start side in both languages), in Arabic coordinates, padded. */
  function headBox() { return box(1824 - dt.headW - 24, 0, 1920, 56 + dt.headH + 16); }
  function fits(placed, r) { return r.l >= 48 && r.r <= 1872 && r.t >= 40 && !hits(r, headBox()) && free(placed, r); }
  /** No corner or edge of the box comes nearer the centre than r. */
  function clearOfRing(b, cx, cy, r) {
    var nx = Math.max(b.l, Math.min(cx, b.r)), ny = Math.max(b.t, Math.min(cy, b.b));
    return Math.sqrt((nx - cx) * (nx - cx) + (ny - cy) * (ny - cy)) >= r;
  }

  function dtDraw() {
    if (!dt.ctx || !dt.m) return;
    var g = dt.ctx;
    dtColours();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, 1920, 1080);
    var placed = [];
    if (dt.look === DT_BAND) drawBand(g, dt.m, placed);
    else if (dt.look === DT_HALF) drawHalf(g, dt.m, placed);
    else drawTurn(g, dt.m, placed);
  }

  function byId(m, id) { for (var i = 0; i < m.wins.length; i++) if (m.wins[i].id === id) return m.wins[i]; return m.wins[0]; }

  // ---- the day band

  function drawBand(g, m, placed) {
    var c = DT_C, L = 96, Wd = 1728, Y = 340, H = 112, span = m.fajrNext - m.fajr;
    function x(tt) { return L + Wd - (tt - m.fajr) / span * Wd; }
    var f = dt.focus >= 0 ? m.main[dt.focus] : null, ci = dtCurrentMain(m), cur = ci >= 0 ? m.main[ci] : null;
    m.main.forEach(function (w) {
      if (w.kind === W_STRICT) return;
      var x1 = x(w.b), x2 = x(w.a), foc = w === f && !w.isStrict();
      var col = foc ? c.foc : w === cur ? c.cur : w.kind === W_FREE ? c.l800_60 : w.kind === W_NEED ? c.l800 : c.l700;
      rect(g, x1 + 1.5, Y, x2 - 1.5, Y + H, 8, col);
      if (c.night && w === cur && !foc) outline(g, x1 + 3, Y + 1.5, x2 - 3, Y + H - 1.5, 7, c.ink, 3, false);
      if (w.kind === W_NEED && !foc && w !== cur) outline(g, x1 + 2.5, Y + 1, x2 - 2.5, Y + H - 1, 8, c.mist, 2, true);
      if (w.kind === W_FREE && !foc && w !== cur) outline(g, x1 + 2.5, Y + 1, x2 - 2.5, Y + H - 1, 8, c.line, 2, false);
      if (w.a === m.nextStart && !foc) outline(g, x1 + 3, Y + 1.5, x2 - 3, Y + H - 1.5, 7, c.gold, 3, false);
      if (foc) outline(g, x1 - 8.5, Y - 10, x2 + 8.5, Y + H + 10, 14, c.ringC, 4, false);
    });
    m.main.forEach(function (w) {
      if (!w.isStrict()) return;
      var x1 = x(w.b), x2 = Math.max(x(w.a), x1 + 12);
      if (w === f) {
        rect(g, x1, Y - 14, x2, Y + H + 14, 4, c.foc);
        outline(g, x1 - 8, Y - 22, x2 + 8, Y + H + 22, 8, c.ringC, 4, false);
      } else {
        hatchRect(g, x1, Y - 14, x2, Y + H + 14, 4, false);
        outline(g, x1, Y - 14, x2, Y + H + 14, 4, dtAlpha(c.mist, 0.9), 2, false);
      }
    });
    m.wins.forEach(function (w) {
      if (w.kind !== W_SOFT) return;
      var x1 = x(w.b), x2 = x(w.a);
      hatchRect(g, x1 + 1.5, Y + H + 18, x2 - 1.5, Y + H + 40, 4, true);
      outline(g, x1 + 1.5, Y + H + 18, x2 - 1.5, Y + H + 40, 4, dtAlpha(c.mist, 0.42), 2, false);
    });
    // Labels in rows above the band, each tied to its start by a tick; prayers first, the night's marks after.
    var n = m.names;
    var marks = [
      [n[0], m.fajr, 0, 0], [n[1], m.sunrise, 1, 0], [n[2], m.dhuhr, 0, 0], [n[3], m.asr, 1, 0],
      [n[4], m.maghrib, 0, 0], [n[5], m.isha, 1, 0], [n[0], m.fajrNext, 0, 2],
      [t.day('half'), m.half, 0, 1], [t.day('lastThird'), m.lastThird, 1, 1]
    ];
    // On short summer nights the evening crowds the band's end: the last Fajr and Isha take their places first, and
    // Maghrib, which has the free afternoon beside it, goes round them. There a tick may pass close by a label, through
    // the space kept around it but not its words.
    var slack = m.half <= m.isha ? 10 : 0;
    if (slack) marks = [marks[6], marks[5], marks[0], marks[1], marks[2], marks[3], marks[4], marks[8]];
    var rowTop = [212, 268, 156, Y + H + 52], ticks = [];
    var nx = x(m.now), showNow = m.now >= m.fajr && m.now <= m.fajrNext;
    var nowS = t.day('nowAt', dtTm(m, m.now)), nowW = tw(g, nowS, 22, F_UI5) + 36;
    var pc = Math.max(96 + nowW / 2, Math.min(1824 - nowW / 2, nx));
    if (showNow) {
      placed.push(box(pc - nowW / 2 - 8, 492, pc + nowW / 2 + 8, 552));
      ticks.push(box(nx - 5, Y + H, nx + 5, 500));
    }
    var calls = [['sunrise', 'c.sunrise'], ['zenith', 'c.zenith'], ['yellow', 'c.yellow']];
    calls.forEach(function (cl) {
      var w = byId(m, cl[0]), cx = (x(w.a) + x(w.b)) / 2;
      var cw = Math.max(tw(g, t.day(cl[1]), 26, F_UI5), tw(g, dtRange(m, w.a, w.b), 22, F_UI4));
      var end = cl[0] === 'sunrise' && cx > 1700;
      placed.push(end ? box(1824 - cw - 12, 586, 1836, 660) : box(cx - cw / 2 - 12, 586, cx + cw / 2 + 12, 660));
      ticks.push(box(cx - 5, Y + H + 14, cx + 5, 580));
    });
    var D = fDisp();
    marks.forEach(function (mk) {
      var nm = mk[0], tt = mk[1], row = mk[2], cls = mk[3], px = x(tt), night = cls === 1, next = tt === m.nextStart;
      var time = dtTm(m, tt);
      var nw = night ? tw(g, nm, 24, F_UI4) : tw(g, nm, 36, D), tot = nw + 12 + tw(g, time, 24, F_UI4);
      var rows = night ? [row, 1 - row, 3, 2] : [row, 1 - row, 2];
      var sides = cls === 2 ? [true, false] : [false, true];
      var top = rowTop[row], right = cls === 2 ? px + tot : px, bandTop = night ? Y + H : Y;
      var bx = null, tick = null, below = false, i, j, q, clear;
      search:
      for (i = 0; i < sides.length; i++) for (j = 0; j < rows.length; j++) {
        var r = rows[j], tp = rowTop[r], rt = sides[i] ? px + tot : px;
        var b = box(rt - tot - 14, tp, rt + 14, tp + 46);
        var k = r === 3 ? box(px - 5, Y + H, px + 5, tp) : box(px - 5, tp + 46, px + 5, bandTop);
        clear = fits(placed, b);
        for (q = 0; q < ticks.length; q++) if (hits(ticks[q], b)) clear = false;
        for (q = 0; q < placed.length; q++) if (hits(placed[q], k) && k.r > placed[q].l + slack && k.l < placed[q].r - slack) clear = false;
        if (clear) { top = tp; right = rt; bx = b; tick = k; below = r === 3; break search; }
      }
      // Last resort below the band: step past whatever holds the place, joined to the tick by an elbow.
      var elbow = -1;
      if (!bx && night) {
        var tp3 = rowTop[3], tries = [], blocks = placed.concat(ticks), best = 1e9;
        blocks.forEach(function (o) { if (o.t < tp3 + 46 && o.b > tp3) { tries.push(o.l - 18); tries.push(o.r + 18 + tot); } });
        tries.forEach(function (rt) {
          var b = box(rt - tot - 14, tp3, rt + 14, tp3 + 46), ok = fits(placed, b), cx;
          for (var z = 0; z < ticks.length; z++) if (hits(ticks[z], b)) ok = false;
          cx = (b.l + b.r) / 2;
          if (ok && Math.abs(cx - px) < best) {
            best = Math.abs(cx - px);
            top = tp3; right = rt; bx = b; tick = box(cx - 5, Y + H, cx + 5, tp3); below = true;
            elbow = rt > px ? b.l + 10 : b.r - 10;
          }
        });
      }
      if (!bx) {
        bx = box(right - tot - 14, top, right + 14, top + 46);
        tick = box(px - 5, top + 46, px + 5, bandTop);
      }
      placed.push(bx);
      ticks.push(tick);
      var col = next ? c.gold : night ? c.mist : c.ink;
      if (night) txt(g, nm, right, top + 30, 24, F_UI4, col, 'R');
      else txt(g, nm, right, top + 36, 36, D, col, 'R');
      txt(g, time, right - nw - 12, top + 34, 24, F_UI4, next ? c.gold : c.mist, 'R');
      var lc = next ? c.gold : night ? dtAlpha(c.mist, 0.6) : c.line;
      if (elbow >= 0) {
        line(g, px, Y + H, px, Y + H + 9, lc, 2, true);
        line(g, px, Y + H + 9, elbow, Y + H + 9, lc, 2, true);
        line(g, elbow, Y + H + 9, elbow, top + 4, lc, 2, true);
      } else if (below) line(g, px, Y + H, px, top + 4, lc, 2, true);
      else line(g, px, top + 46, px, bandTop, lc, 3, night);
    });
    // Now: a line across the band; the window names drawn over it keep a clear ground of their own
    if (showNow) line(g, nx, Y - 22, nx, 500, c.ink, 4, false);
    m.main.forEach(function (w) {
      if (w.kind === W_STRICT) return;
      var s = t.day('s.' + w.id), x1 = x(w.b), x2 = x(w.a);
      if (s.indexOf('s.') === 0 || tw(g, s, 24, F_UI4) + 24 >= x2 - x1) return;
      var foc = w === f && !w.isStrict(), bold = foc || w === cur, cx = (x1 + x2) / 2, sw = tw(g, s, 24, bold ? F_UI6 : F_UI4);
      if (showNow && Math.abs(nx - cx) < sw / 2 + 12) {
        var ground = foc ? c.foc : w === cur ? c.cur : w.kind === W_NEED ? c.l800 : c.l700;
        if (w.kind === W_FREE && !foc && w !== cur) {
          rect(g, cx - sw / 2 - 10, Y + H / 2 - 20, cx + sw / 2 + 10, Y + H / 2 + 20, 8, c.l950);
          ground = c.l800_60;
        }
        rect(g, cx - sw / 2 - 10, Y + H / 2 - 20, cx + sw / 2 + 10, Y + H / 2 + 20, 8, ground);
      }
      var ink = foc ? c.focText : w === cur ? c.curText : w.kind === W_NEED ? c.mist : c.ink;
      txt(g, s, cx, Y + H / 2 + 9, 24, bold ? F_UI6 : F_UI4, ink, 'C');
    });
    // Callouts for the three short windows
    calls.forEach(function (cl) {
      var w = byId(m, cl[0]), cx = (x(w.a) + x(w.b)) / 2, end = cl[0] === 'sunrise' && cx > 1700;
      line(g, cx, Y + H + 14, cx, 580, dtAlpha(c.mist, 0.7), 2, false);
      txt(g, t.day(cl[1]), end ? 1824 : cx, 616, 26, F_UI5, c.ink, end ? 'R' : 'C');
      txt(g, dtRange(m, w.a, w.b), end ? 1824 : cx, 650, 22, F_UI4, c.mist, end ? 'R' : 'C');
    });
    if (showNow) {
      rect(g, pc - nowW / 2, 500, pc + nowW / 2, 544, 22, c.cur);
      txt(g, nowS, pc, 530, 22, F_UI5, c.curText, 'C');
    }
    // The window now (or the one picked) and, at the panel's end, the forbidden time now or next.
    var p = f || cur || m.main[0];
    rect(g, 96, 712, 1824, 944, 24, c.l800);
    txt(g, t.day(p.id), 1776, 792, 52, D, f && f !== cur ? c.gold : c.ink, 'R');
    var rg = dtRange(m, p.a, p.b);
    txt(g, rg, 1776, 846, 30, F_UI4, c.ink, 'R');
    if (p === cur) txt(g, t.day('left', dtDur(m.now, p.b)), 1776 - tw(g, rg, 30, F_UI4) - 24, 846, 26, F_UI4, c.mist, 'R');
    txt(g, t.day(p.id + '.why'), 1776, 894, 26, F_UI4, c.mist, 'R');
    if (f) evidence(g, p.id, 900, 742, 780, 28, false);
    else restrictionLine(g, m, 900, 846, 'R');
  }

  // ---- the day as a half circle

  function drawHalf(g, m, placed) {
    var c = DT_C, CX = 960, BASE = 862, R = 520, RW = 64, span = m.fajrNext - m.fajr, D = fDisp();
    function cv(tt, r) {
      var ph = (tt - m.fajr) / span * Math.PI;
      return [CX + r * Math.cos(ph), BASE - r * Math.sin(ph)];
    }
    var f = dt.focus >= 0 ? m.main[dt.focus] : null, ci = dtCurrentMain(m), cur = ci >= 0 ? m.main[ci] : null;
    line(g, CX - R - 70, BASE + 4, CX + R + 70, BASE + 4, c.line, 2, false);
    ring(g, m, cv, R, RW, f);
    // The windows that need a word say it on the ring itself, so no legend is needed.
    m.main.forEach(function (w) {
      if (w.kind !== W_NEED && w.kind !== W_FREE) return;
      var ink = w === f ? c.focText : w === cur ? c.curText : w.kind === W_NEED ? c.mist : c.ink;
      // The now dot keeps its place: the word takes the longer stretch of its window on either side of it.
      var at = w;
      if (w.has(m.now)) {
        var pad = 30 * span / (Math.PI * R);
        at = m.now - w.a > w.b - m.now ? new Win(w.id, w.a, m.now - pad, w.kind) : new Win(w.id, m.now + pad, w.b, w.kind);
      }
      ringWord(g, cv, at, R, t.day('s.' + w.id), ink, w === f || w === cur ? F_UI6 : F_UI4);
    });
    nowDot(g, m, cv, R);
    // Each time gets a tick outside the ring and its label beside it; a label in the way slides along the arc
    // (then a step further out) to the nearest free place, with a leader to its tick.
    var n = m.names;
    var marks = [
      [n[0], m.fajr, false], [n[1], m.sunrise, false], [n[2], m.dhuhr, false], [n[3], m.asr, false],
      [n[4], m.maghrib, false], [n[5], m.isha, false], [n[0], m.fajrNext, false],
      [t.day('half'), m.half, true], [t.day('lastThird'), m.lastThird, true]
    ];
    if (m.half <= m.isha) marks.splice(7, 1);   // short nights: not one of Isha's marks (dtCompute)
    var edge = R + RW / 2, base = edge + 36, perDeg = span / 180;
    var shifts = [0, 3, -3, 6, -6, 9, -9, 12, -12, 16, -16, 20, -20, 25, -25];
    function labelBox(x0, top, anchor, name, time, night) {
      var w = Math.max(night ? tw(g, name, 26, F_UI4) : tw(g, name, 38, D), tw(g, time, 26, F_UI4));
      var l = anchor === 'C' ? x0 - w / 2 : anchor === 'S' ? x0 : x0 - w;
      return box(l - 22, top, l + w + 22, top + 78);
    }
    marks.forEach(function (mk) {
      var nm = mk[0], tt = mk[1], night = mk[2], next = tt === m.nextStart, col = next ? c.gold : c.ink, time = dtTm(m, tt);
      var t1 = cv(tt, edge + 18), t2 = cv(tt, edge + 30);
      // The two Fajrs sit at the ring's ends, which mark them already.
      if (tt !== m.fajr && tt !== m.fajrNext) line(g, t1[0], t1[1], t2[0], t2[1], next ? c.gold : c.mist, 4, false);
      var bx = null, first = null, lx = 0, ly = 0, lift = 0, anchor = 'C';
      search:
      for (var k = 0; k < 3; k++) for (var i = 0; i < shifts.length; i++) {
        var ta = Math.max(m.fajr, Math.min(m.fajrNext, tt + shifts[i] * perDeg));
        var ph = (ta - m.fajr) / span * Math.PI, co = Math.cos(ph);
        var an = Math.abs(co) < 0.2 ? 'C' : co > 0 ? 'S' : 'E';
        var p = cv(ta, base + k * 40), y = Math.min(p[1] - Math.sin(ph) * 62, BASE - 30) - 40;
        var b = labelBox(p[0], y, an, nm, time, night);
        if (!first) { first = b; lx = p[0]; ly = y; anchor = an; }
        if (fits(placed, b) && clearOfRing(b, CX, BASE, edge + 10)) {
          bx = b; lx = p[0]; ly = y; anchor = an;
          lift = shifts[i] === 0 && k === 0 ? 0 : 1;
          break search;
        }
      }
      if (!bx) bx = first;
      placed.push(bx);
      if (lift) {
        var ex = Math.max(bx.l + 18, Math.min(bx.r - 18, t2[0])), ey = Math.max(bx.t + 6, Math.min(bx.b - 6, t2[1]));
        var dx = ex - t2[0], dy = ey - t2[1], len = Math.sqrt(dx * dx + dy * dy);
        if (len > 12) {
          var k2 = (len - 8) / len;
          line(g, t2[0], t2[1], t2[0] + dx * k2, t2[1] + dy * k2, next ? c.gold : dtAlpha(c.mist, 0.7), 3, false);
        }
      }
      // A name above its time; 'S' grows toward the end side from x, 'E' toward the start, 'C' centred.
      var al = anchor === 'C' ? 'C' : anchor === 'S' ? 'L' : 'R';
      if (night) txt(g, nm, lx, ly + 26, 26, F_UI4, c.mist, al);
      else txt(g, nm, lx, ly + 38, 38, D, col, al);
      txt(g, time, lx, ly + 72, 26, F_UI4, col === c.gold ? col : c.mist, al);
    });
    // The middle says one thing big: at rest, the window now and how long it has left; with a window picked,
    // that window and why. Under it, one line for the forbidden time now or next.
    if (!f) {
      var w = cur || m.main[0];
      txt(g, t.day('nowAt', dtTm(m, m.now)), CX, 470, 26, F_UI4, c.mist, 'C');
      txt(g, t.day(w.id), CX, 548, 56, D, c.ink, 'C');
      txt(g, dtDur(m.now, w.b), CX, 676, 120, fNum(), c.ink, 'C');
      txt(g, t.day('leftUntil', dtTm(m, w.b)), CX, 726, 28, F_UI4, c.mist, 'C');
      restrictionLine(g, m, CX, 806, 'C');
    } else {
      txt(g, dtRange(m, f.a, f.b), CX, 470, 26, F_UI4, c.mist, 'C');
      txt(g, t.day(f.id), CX, 548, 56, D, c.gold, 'C');
      var h = para(g, t.day(f.id + '.why'), CX + 380, 572, 760, 26, F_UI4, c.mist, true);
      evidence(g, f.id, CX + 380, 572 + h + 22, 760, 30, true);
    }
  }

  // ---- one prayer at a time

  function segName(w) {
    if (w.id === 'asr' || w.id === 'isha') return t.day('chosen');
    if (w.id === 'ishaNeed') return t.day('need');
    if (w.id === 'yellow') return t.day('needForbidden');
    return t.day(w.id);
  }

  function drawTurn(g, m, placed) {
    var tr = dt.tr, e = tr ? Date.now() - tr.start : TURN_END;
    if (tr && tr.page !== dt.page) { tr = null; e = TURN_END; }
    // The page going out: whole and still, fading under the new ring.
    if (tr && e < TURN_OUT && tr.from >= 0 && tr.from < m.pages.length && tr.from !== dt.page) {
      turnPage(g, m, [], tr.from, { alpha: 1 - e / TURN_OUT, words: Math.max(0, 1 - e / TURN_WORDS_OUT), sweep: 1, dir: 1,
        text: 1, lift: 0, rowsAt: 1e9 });
    }
    var text = tr ? easeOut((e - TURN_TEXT_FROM) / TURN_TEXT) : 1;
    turnPage(g, m, placed, dt.page, {
      alpha: 1, words: tr ? easeOut((e - TURN_WORDS_OUT + 10) / TURN_TEXT) : 1, sweep: tr ? easeOut(e / TURN_SWEEP) : 1, dir: tr ? tr.dir : 1, text: text, lift: (1 - text) * 14,
      rowsAt: tr ? e - TURN_TEXT_FROM : 1e9
    });
    drawTabs(g, m);
  }

  /**
   * One page of the one prayer at a time look. o.sweep (0..1) is how much of the ring is drawn, from the page's start
   * (o.dir 1) or its end (-1); o.words fades every word (the page going out loses its words first, and the new
   * page's words wait until they are gone); o.text fades the middle and the table in and o.lift lowers them; o.rowsAt is the ms since the words
   * began, which brings the table's rows in one after another; o.alpha fades the whole page (the page going out).
   */
  function turnPage(g, m, placed, pageIndex, o) {
    var c = DT_C, p = m.pages[pageIndex], CX = 960, BASE = 600, R = 372, RW = 72, D = fDisp();
    function cv(tt, r) {
      var ph = (tt - p.a) / (p.b - p.a) * Math.PI;
      return [CX + r * Math.cos(ph), BASE - r * Math.sin(ph)];
    }
    /** How far along the sweep a time is (0 where it starts, 1 where it ends). */
    function along(tt) { var f = (tt - p.a) / (p.b - p.a); return o.dir < 0 ? 1 - f : f; }
    /** A word tied to a place on the ring shows once the sweep has reached it. */
    function reached(tt) { return o.text >= 1 ? 1 : Math.max(0, Math.min(1, (o.sweep - along(tt)) * 6)); }
    var inNow = pageIndex === m.nowPage;
    g.save();
    g.globalAlpha = o.alpha;
    line(g, CX - R - 90, BASE + 4, CX + R + 90, BASE + 4, c.line, 2, false);

    // ---- the ring, revealed by a wedge from the centre that opens along time
    g.save();
    if (o.sweep < 1) {
      var f0 = o.dir < 0 ? 1 - o.sweep : 0, f1 = o.dir < 0 ? 1 : o.sweep, n = 48;
      g.beginPath();
      g.moveTo(X(CX), BASE + 6);
      for (var s = 0; s <= n; s++) {
        var ph = Math.PI * (f0 + (f1 - f0) * s / n);
        g.lineTo(X(CX + 760 * Math.cos(ph)), BASE + 6 - 760 * Math.sin(ph));
      }
      g.closePath();
      g.clip();
    }
    var gap = (p.b - p.a) / 240;
    p.segs.forEach(function (w) {
      var a = Math.max(w.a, p.a), b = Math.min(w.b, p.b), cur = inNow && w.has(m.now);
      if (w.isStrict()) {
        strokeCurve(g, cv, a, b, R, RW, dtAlpha(c.mist, 0.94));
        strokeCurve(g, cv, a, b, R, RW - 4, c.hatch);
        if (w.kind === W_NEED) strokeCurve(g, cv, a + gap, b - gap, R + RW / 2 + 8, 3, c.mist, true);
        return;
      }
      var col = cur ? c.cur : w.kind === W_FREE ? c.l800_60 : w.kind === W_NEED ? c.l800 : c.l700;
      strokeCurve(g, cv, a + gap, b - gap, R, RW, col);
      if (cur) nightEdges(g, cv, a + gap, b - gap, R, RW);
      if (w.kind === W_NEED && !cur) {
        strokeCurve(g, cv, a + gap, b - gap, R + RW / 2 - 1, 2, c.mist, true);
        strokeCurve(g, cv, a + gap, b - gap, R - RW / 2 + 1, 2, c.mist, true);
      }
      if (w.kind === W_FREE) {
        strokeCurve(g, cv, a + gap, b - gap, R + RW / 2 - 1, 2, c.line);
        strokeCurve(g, cv, a + gap, b - gap, R - RW / 2 + 1, 2, c.line);
      }
    });
    if (p.soft) {
      var r0 = R - RW / 2 - 24, edgeC = dtAlpha(c.mist, 0.5);
      strokeCurve(g, cv, p.soft.a, p.soft.b, r0, 20, c.hatchSoft);
      strokeCurve(g, cv, p.soft.a, p.soft.b, r0 - 10, 2, edgeC);
      strokeCurve(g, cv, p.soft.a, p.soft.b, r0 + 10, 2, edgeC);
    }
    var edge = R + RW / 2;
    p.marks.forEach(function (tt) {
      var q1 = cv(tt, R - RW / 2), q2 = cv(tt, edge + 18);
      line(g, q1[0], q1[1], q2[0], q2[1], c.ink, 3, false);
    });
    if (inNow) nowDot(g, m, cv, R);
    g.restore();

    // ---- the words: upright always; the marks' names come with their ticks, the rest fades in with a rise
    // Each mark's label sits outside the ring, sliding along the arc when something is in the way.
    var perDeg = (p.b - p.a) / 180, shifts = [0, 4, -4, 8, -8, 12, -12, 18, -18, 24, -24, 32, -32];
    p.marks.forEach(function (tt, i) {
      var q2 = cv(tt, edge + 18);
      var mn = p.markNames[i], mt = dtTm(m, tt), w = Math.max(tw(g, mn, 28, F_UI5), tw(g, mt, 26, F_UI4));
      var bx = null, first = null, lx = 0, ly = 0, al = 'C', moved = false;
      search:
      for (var k = 0; k < 3; k++) for (var j = 0; j < shifts.length; j++) {
        var ta = Math.max(p.a, Math.min(p.b, tt + shifts[j] * perDeg));
        var ph = (ta - p.a) / (p.b - p.a) * Math.PI, co = Math.cos(ph);
        var a2 = Math.abs(co) < 0.25 ? 'C' : co > 0 ? 'L' : 'R';
        var ql = cv(ta, edge + 40 + k * 36), top = ql[1] - 36 - Math.sin(ph) * 24;
        var l = a2 === 'C' ? ql[0] - w / 2 : a2 === 'L' ? ql[0] : ql[0] - w;
        var bb = box(l - 16, top, l + w + 16, top + 70);
        if (!first) { first = bb; lx = ql[0]; ly = top; al = a2; }
        if (fits(placed, bb) && clearOfRing(bb, CX, BASE, edge + 8)) {
          bx = bb; lx = ql[0]; ly = top; al = a2; moved = shifts[j] !== 0 || k !== 0;
          break search;
        }
      }
      if (!bx) bx = first;
      placed.push(bx);
      g.globalAlpha = o.alpha * o.words * reached(tt);
      if (moved) {
        var ex = Math.max(bx.l + 18, Math.min(bx.r - 18, q2[0])), ey = Math.max(bx.t + 6, Math.min(bx.b - 6, q2[1]));
        var dx = ex - q2[0], dy = ey - q2[1], len = Math.sqrt(dx * dx + dy * dy);
        if (len > 12) {
          var k2 = (len - 8) / len;
          line(g, q2[0], q2[1], q2[0] + dx * k2, q2[1] + dy * k2, dtAlpha(c.mist, 0.7), 3, false);
        }
      }
      txt(g, mn, lx, ly + 28, 28, F_UI5, c.ink, al);
      txt(g, mt, lx, ly + 60, 26, F_UI4, c.mist, al);
    });
    // The page's two ends, under the baseline: each comes when the sweep gets there.
    g.globalAlpha = o.alpha * o.words * reached(p.a);
    txt(g, pageIndex === 1 ? m.names[1] : p.name, CX + R, BASE + 50, 34, D, c.ink, 'C');
    txt(g, dtTm(m, p.a), CX + R, BASE + 82, 26, F_UI4, c.mist, 'C');
    g.globalAlpha = o.alpha * o.words * reached(p.b);
    txt(g, p.endName, CX - R, BASE + 50, 34, D, c.mist, 'C');
    txt(g, dtTm(m, p.b), CX - R, BASE + 82, 26, F_UI4, c.mist, 'C');

    // The middle
    g.globalAlpha = o.alpha * o.words * o.text;
    g.save();
    g.translate(0, o.lift);
    var next = pageIndex === m.nowPage + 1, room = 2 * (R - RW / 2) - 96, size;
    if (inNow) {
      // The prayer now: its name, then the time its window has left, big, inside the arc.
      var cw = p.segs[0];
      p.segs.forEach(function (w) { if (w.has(m.now)) cw = w; });
      size = Math.min(76, 76 * room / tw(g, p.name, 76, D));
      txt(g, p.name, CX, 414, size, D, c.ink, 'C');
      txt(g, dtDur(m.now, cw.b), CX, 526, 88, fNum(), c.ink, 'C');
      txt(g, t.day('nowAt', dtTm(m, m.now)) + t.sep() + t.day('leftUntil', dtTm(m, cw.b)), CX, 570, 26, F_UI4, c.mist, 'C');
    } else {
      size = Math.min(96, 96 * room / tw(g, p.name, 96, D));
      txt(g, p.name, CX, 470, size, D, next ? c.gold : c.ink, 'C');
      txt(g, dtRange(m, p.a, p.b), CX, 522, 32, F_UI4, c.ink, 'C');
      txt(g, pageIndex < m.nowPage ? t.day('passed') : t.in(dtDur(m.now, p.a)), CX, 560, 26, F_UI4, c.mist, 'C');
    }
    g.restore();

    // The period's windows, one row after another
    var rows = p.segs.map(function (w) {
      return [w.isStrict() ? W_STRICT : w.kind, segName(w), withSource(t.day(w.id + '.why'), w.id),
        dtRange(m, Math.max(w.a, p.a), Math.min(w.b, p.b)), inNow && w.has(m.now), w.id];
    });
    if (p.soft) rows.push([W_SOFT, t.day(p.soft.id), withSource(t.day(p.soft.id + '.why'), p.soft.id), dtRange(m, p.soft.a, p.soft.b), false, p.soft.id]);
    if (p.extra) rows.push([W_FREE, p.extra[0], withSource(p.extra[1], 'lastThird'), p.extra[2], false, 'lastThird']);
    function rowIn(i) {
      var v = easeOut((o.rowsAt - TURN_ROW_STEP * i) / TURN_TEXT);
      g.globalAlpha = o.alpha * o.words * v;
      g.setTransform(1, 0, 0, 1, 0, (1 - v) * 10);
    }
    var yy = 716;
    if (rows.length === 1) {
      // One window only: the arc already shows it and its times, so say why and give the hadith itself.
      rowIn(0);
      txt(g, t.day(p.segs[0].id + '.why'), CX, 744, 28, F_UI4, c.ink, 'C');
      rowIn(1);
      evidence(g, rows[0][5], CX + 420, 770, 840, 30, true);
      rows = [];
    }
    rows.forEach(function (r, i) {
      rowIn(i);
      swatch(g, r[0], 1660, yy + 31, 44, 26);
      // The window it is now, as its arc is drawn.
      if (r[4] && r[0] === W_PRAYER) {
        rect(g, 1616, yy + 18, 1660, yy + 44, 6, c.cur);
        if (c.night) outline(g, 1616, yy + 18, 1660, yy + 44, 6, c.ink, 2, false);
      }
      txt(g, r[1], 1600, yy + 41, 28, F_UI5, c.ink, 'R');
      // The reason keeps clear of the times: smaller (to the 20px floor), then on two lines.
      var why = r[2], whyRoom = 1200 - 260 - tw(g, r[3], 26, F_UI4) - 40, sz = 24;
      while (sz > 20 && tw(g, why, sz, F_UI4) > whyRoom) sz -= 1;
      if (tw(g, why, sz, F_UI4) <= whyRoom) txt(g, why, 1200, yy + 40, sz, F_UI4, c.mist, 'R');
      else para(g, why, 1200, yy + 6, whyRoom, 20, F_UI4, c.mist);
      txt(g, r[3], 260, yy + 40, 26, F_UI4, r[4] ? c.ink : c.mist, 'L');
      line(g, 260, yy + 62, 1660, yy + 62, c.night ? c.line : dtAlpha(c.ink, 0.08), 2, false);
      yy += 62;
    });
    g.restore();
  }

  /** Tabs, one per prayer: the shown one in gold (it holds the remote), a dot on the current one. */
  function drawTabs(g, m) {
    var c = DT_C;
    dt.tabs = [];
    var total = 0, ws = [];
    m.pages.forEach(function (pg, i) {
      ws[i] = 48 + tw(g, pg.tab, 24, F_UI4) + (i === m.nowPage ? 20 : 0);
      total += ws[i] + (i > 0 ? 12 : 0);
    });
    var right = 960 + total / 2;
    m.pages.forEach(function (pg, i) {
      var l = right - ws[i], sel = i === dt.page, tx = right - 24;
      dt.tabs.push([l - 6, right + 6]);
      if (sel) {
        rect(g, l, 916, right, 968, 26, c.foc);
        outline(g, l - 7, 909, right + 7, 975, 33, c.ringC, 4, false);
      }
      if (i === m.nowPage) {
        g.fillStyle = sel ? c.focText : c.ink;
        g.beginPath(); g.arc(X(tx - 5), 942, 5, 0, Math.PI * 2); g.fill();
        tx -= 20;
      }
      txt(g, pg.tab, tx, 950, 24, sel ? F_UI5 : F_UI4, sel ? c.focText : c.mist, 'R');
      right = l - 12;
    });
  }

  /** A click on a tab opens its page; true if it was on one. (Elsewhere it is OK: the next look.) */
  function clickTab(e) {
    var r = stage.getBoundingClientRect(), k = 1920 / r.width, x = X((e.clientX - r.left) * k), y = (e.clientY - r.top) * k, was = dt.page, to = -1;
    if (dt.look !== DT_TURN || y < 909 || y > 975) return false;
    dt.tabs.forEach(function (b, i) { if (x >= b[0] && x <= b[1]) to = i; });
    if (to < 0) return false;
    dt.page = to;
    if (to !== was) dtTurn(to > was ? 1 : -1, was);
    return true;
  }

  // ---------------------------------------------------------------- Settings (SettingsActivity)

  var PRAYER_S = 0, ADJUST_S = 1, REMIND_S = 2, RADIO_S = 3, DISPLAY_S = 4, UPDATE_S = 5, NEWS_S = 6, SECTIONS = 7;
  var VALUE = 0, SEG = 1, STEP = 2, TOGGLE = 3;
  var set = screens.settings = {
    section: PRAYER_S, onNav: true, rowIndex: 0,
    build: buildSettings,
    show: function () {
      showSection(set.section);
      if (set.onNav) focusNav(); else if (set.section === NEWS_S) focusNews(); else focusRow(set.rowIndex);
      askRoot();
    },
    hide: function () { stopPreview(); set.editing = null; closeView(); }
  };

  function openSettings() { set.onNav = true; show('settings'); }

  function sectionName(i) {
    return [t.sectionPrayer(), t.sectionAdjust(), t.sectionReminders(), t.sectionRadio(), t.sectionDisplay(),
      t.sectionUpdates(), t.sectionNews()][i];
  }

  function digitsOf(a) { return a.map(function (s) { return t.d(s); }); }
  function idx(a, v, dflt) { var i = a.indexOf(v); return i < 0 ? dflt : i; }

  /** Rows by section: what each shows and what ◀▶ and OK do (Row in SettingsActivity). */
  function rowsFor(s) {
    var REMIND = [5, 10, 15, 20, 30, 0], CLOSE = [0, 1, 5, 10], DARK = [0, 15, -1];
    if (s === NEWS_S) return [];
    // Adjust the times (meypod/al-azan's adjustments): each of the six, − and + by a minute, -30 to 30. Home,
    // Prayer day, the reminders and the adhan all use the adjusted times.
    if (s === ADJUST_S) return [0, 1, 2, 3, 4, 5].map(function (i) {
      return { kind: STEP, label: function () { return t.prayerNames()[i]; }, low: -30, high: 30, signed: true,
        help: function () {
          var today = P.timesFor({ method: method(), madhab: S.madhab, adjust: S.adjust }, clock, Date.now() + home.shift, 0);
          return t.adjustTimeHelp(clockText(today[i]));
        },
        amount: function () { return S.adjust[i] | 0; },
        value: function (n) { return t.minutesSigned(n == null ? S.adjust[i] | 0 : n); },
        setAmount: function (n) { S.adjust[i] = n; changed(true); } };
    });
    if (s === PRAYER_S) return [
      { kind: VALUE, label: t.location, help: function () { return t.locationHelp(city.lat, city.lng); },
        value: function () { return t.place(t.cityOf(city), t.countryOf(city)); },
        open: chooseRegion },
      { kind: VALUE, label: t.method, help: function () { return t.methodAngles(P.angles(method())); },
        value: function () { return t.methodName(method()); },
        open: function () {
          openChooser(t.method(), P.METHODS.map(function (m) { return t.methodName(m); }), P.METHODS.indexOf(method()),
            function (i) { S.method = P.METHODS[i]; changed(true); });
        } },
      { kind: SEG, label: t.asrSchool, help: t.asrSchoolHelp, segs: t.asrSchools,
        selected: function () { return S.madhab === 'hanafi' ? 1 : 0; },
        select: function (i) { S.madhab = i === 1 ? 'hanafi' : 'shafi'; changed(true); } },
      { kind: STEP, label: t.hijriAdjust, help: function () { return t.hijriToday(hijriText(dayAt(Date.now() + home.shift))); },
        low: -2, high: 2, amount: function () { return S.hijri | 0; },
        value: function (n) { return t.days(n == null ? S.hijri | 0 : n); },
        setAmount: function (n) { S.hijri = n; changed(true); } },
      { kind: VALUE, label: t.roomRow, help: t.roomHelp, hint: t.hintOpen,
        value: function () { return S.facing < 0 ? t.notSet() : t.bearingLabel(S.facing); },
        open: function () {
          if (S.facing < 0) return openDay(true);
          // What it is, to turn it further, or none.
          openChooser(t.roomRow(), [t.bearingLabel(S.facing), t.notSet()], 0, function (i) {
            if (i === 0) return setTimeout(function () { openDay(true); }, 0);
            S.facing = -1;
            changed(false);
          });
        } }
    ];
    if (s === REMIND_S) return [
      { kind: VALUE, label: t.remind, help: t.remindHelp,
        value: function () { return digitsOf(t.remindChoices())[idx(REMIND, S.remind, 2)]; },
        open: function () {
          openChooser(t.remind(), digitsOf(t.remindChoices()), idx(REMIND, S.remind, 2), function (i) { S.remind = REMIND[i]; changed(true); });
        } },
      { kind: TOGGLE, label: t.remindVoiceRow, help: t.remindVoiceHelp, on: function () { return S.remindVoice; },
        set: function (b) { S.remindVoice = b; changed(true); } },
      // «أوشك وقت صلاة … على الانتهاء»: how long before the current prayer's time ends, or off.
      { kind: VALUE, label: t.endRemindRow, help: t.endRemindHelp,
        value: function () { return digitsOf(t.remindChoices())[idx(REMIND, S.endRemind, 2)]; },
        open: function () {
          openChooser(t.endRemindRow(), digitsOf(t.remindChoices()), idx(REMIND, S.endRemind, 2),
            function (i) { S.endRemind = REMIND[i]; changed(true); });
        } },
      // The evening before a voluntary fast: one switch for each kind.
      { kind: VALUE, label: t.fastRow, help: t.fastHelp,
        value: function () {
          var n = 0;
          for (var i = 0; i < P.FAST_SWITCHES; i++) if (S.fasts & (1 << i)) n++;
          return t.fastValue(n, P.FAST_SWITCHES);
        },
        open: function () {
          var on = [];
          for (var i = 0; i < P.FAST_SWITCHES; i++) on.push(!!(S.fasts & (1 << i)));
          openChooser(t.fastRow(), t.fastSwitches(), -1, function (i) {
            S.fasts = on[i] ? S.fasts | (1 << i) : S.fasts & ~(1 << i);
            changed(true);
          }, null, on);
        } },
      { kind: TOGGLE, label: t.adhanRow, help: t.adhanHelp, on: function () { return S.adhan; },
        set: function (b) { S.adhan = b; changed(true); } },
      { kind: TOGGLE, label: t.announceRow, help: t.announceHelp, on: function () { return S.announce; },
        set: function (b) { S.announce = b; changed(true); } },
      { kind: SEG, label: t.callCloseRow, help: t.callCloseHelp, segs: function () { return digitsOf(t.callCloseChoices()); },
        selected: function () { return idx(CLOSE, S.callClose, 3); },
        select: function (i) { S.callClose = CLOSE[i]; changed(false); } },
      // LG's On Timer, set for the next picked call by the boot script.
      { kind: VALUE, label: t.wakeRow,
        help: function () { return !S.wake ? t.wakeHelp() : Root.listening === false ? t.restartOnce() : Root.wake === 'taken' ? t.wakeTaken() : t.wakeHelp(); },
        value: function () {
          var n = 0;
          for (var i = 0; i < 5; i++) if (S.wake & (1 << i)) n++;
          return t.fastValue(n, 5);
        },
        open: function () {
          var on = [];
          for (var i = 0; i < 5; i++) on.push(!!(S.wake & (1 << i)));
          openChooser(t.wakeRow(), t.wakePrayers(), -1, function (i) {
            S.wake = on[i] ? S.wake | (1 << i) : S.wake & ~(1 << i);
            changed(true);
            setTimeout(askRoot, 4000);
          }, null, on);
        } },
      voiceRow(false),
      voiceRow(true)
    ];
    if (s === RADIO_S) return [
      { kind: TOGGLE, label: function () { return t.station(station()); }, help: function () { return t.radioRowHelp(station()); },
        // Plays or stops the radio: an action, not a saved setting, so no ✓ Saved.
        on: function () { return Radio.wanted; }, set: function (b) { if (b) radioStart(); else radioStop(); }, saves: false },
      { kind: VALUE, label: t.stationRow, help: function () { return t.stationGroups()[station().reciter ? 1 : 0]; },
        value: function () { return t.stationChoice(station()); }, open: chooseStation },
      { kind: SEG, label: t.afterAdhanRow, help: t.afterAdhanHelp, segs: t.afterAdhanChoices,
        selected: function () { return S.radioResume ? 0 : 1; },
        select: function (i) { S.radioResume = i === 0; changed(false); } },
      { kind: SEG, label: t.radioDarkRow, help: t.radioDarkHelp, segs: function () { return digitsOf(t.radioDarkChoices()); },
        selected: function () { return idx(DARK, S.radioDark, 0); },
        select: function (i) { S.radioDark = DARK[i]; changed(false); } }
    ];
    if (s === UPDATE_S) return [
      { kind: VALUE, label: t.updateRow,
        hint: function () { return busy() || Upd.state === 'checking' ? '' : t.hintOk(Upd.state === 'available' ? t.updateNow() : t.updateState(Upd.state === 'latest' ? '' : Upd.state)); }, help: function () { return t.updateHelp(Upd.state, VERSION, S.updOffer); },
        value: function () { return Upd.state === 'available' ? t.updateNow() : t.updateState(Upd.state); }, open: updatePress },
      { kind: TOGGLE, label: t.updateAutoRow, help: function () { return t.updateAutoHelp(S.updAuto); }, on: function () { return S.updAuto; },
        set: function (b) { S.updAuto = b; saveSettings(); configureService(); styleUpdate(); } },
      { kind: SEG, label: t.channelRow, help: function () { return t.channelHelp(S.updDev); }, segs: t.channels,
        selected: function () { return S.updDev ? 1 : 0; },
        select: function (i) { S.updDev = i === 1; S.updOffer = ''; Upd.state = ''; Upd.channel++; S.updChecked = 0; saveSettings(); configureService(); styleUpdate(); } }
    ];
    return [
      { kind: VALUE, label: t.sizeRow, help: t.sizeHelp, hint: t.hintOpen,
        value: function () {
          var n = screenInches();
          return t.inches(n, n === SCREENS[SCREENS.length - 1]) + t.sep() + t.meters(S.distance) + t.sep() + t.textSizes()[idx(TEXT_STEPS, S.textSize, 0)];
        },
        open: openSize },
      { kind: SEG, label: t.language, help: t.languageHelp, segs: t.languages,
        selected: function () { return idx(LOCALES, S.locale, 0); },
        select: function (i) { S.locale = LOCALES[i]; relaunch(); } },
      { kind: SEG, label: t.digits, help: function () { return ''; }, segs: function () { return ['0123', '٠١٢٣']; },
        selected: function () { return t.eastern ? 1 : 0; },
        select: function (i) { S.digits = i === 1 ? 'eastern' : 'western'; relaunch(); } },
      { kind: SEG, label: t.clockRow, help: t.clockHelp, segs: function () { return digitsOf(t.clocks()); },
        selected: function () { return idx(['system', '12', '24'], S.clock, 0); },
        select: function (i) { S.clock = ['system', '12', '24'][i]; changed(true); } },
      { kind: VALUE, label: t.themeRow, help: t.themeHelp, hint: t.hintOpen,
        value: function () { return t.themes()[idx(THEMES, S.theme, 0)]; }, open: openColours },
      { kind: TOGGLE, label: t.nightRow, help: t.nightHelp, on: function () { return S.night; },
        set: function (b) { setNight(b); } },
      { kind: VALUE, label: t.saverRow,
        help: function () {
          if (S.saver === 'prayer') return t.saverPrayerHelp();
          return S.saver === 'day' ? t.saverDayHelp() : t.saverVerseHelp(refOf(savedVerse()));
        },
        value: function () { return t.savers()[idx(SAVERS, S.saver, 0)]; },
        open: function () {
          openChooser(t.saverRow(), t.savers(), idx(SAVERS, S.saver, 0), function (i) {
            S.saver = SAVERS[i];
            saveSettings();
            // The row under this one is only there with verses.
            buildRows(DISPLAY_S);
            showSection(DISPLAY_S);
            focusRow(set.rowIndex);
            if (i === 1 || i === 2) setTimeout(chooseVerse, 0);
          });
        } }
    ].concat(S.saver === 'prayer' ? [] : [
      { kind: TOGGLE, label: t.saverTimeRow, help: t.saverTimeHelp, on: function () { return S.saverTime; },
        set: function (b) { S.saverTime = b; saveSettings(); } }
    ], [
      { kind: TOGGLE, label: t.favIconsRow, help: t.favIconsHelp, on: function () { return S.favIcons; },
        set: function (b) { S.favIcons = b; saveSettings(); fillHomeApps(); } }
    ]);
  }

  /** The verse the dim screen carries on from in the chosen order: [surah, ayah]. */
  function savedVerse() {
    var v = String(S.saver === 'revelation' ? S.saverRevelation : S.saverVerse).split(':');
    return +v[0] >= 1 && +v[0] <= 114 && +v[1] >= 1 ? [+v[0], +v[1]] : [S.saver === 'revelation' ? 96 : 1, 1];
  }
  function saveVerse(surah, ayah) {
    if (S.saver === 'revelation') S.saverRevelation = surah + ':' + ayah;
    else if (S.saver === 'mushaf') S.saverVerse = surah + ':' + ayah;
    else return;
    saveSettings();
  }
  function surahName(surah) { return Mushaf.NAMES[t.lang][surah - 1]; }
  function refOf(v) { return t.verseRef(surahName(v[0]), v[0], v[1]); }
  /** The verses' second list: carry on from the last verse shown (Back does too), or start from a surah, in that order. */
  function chooseVerse() {
    var order = [], i;
    for (i = 1; i <= Mushaf.SURAHS; i++) order.push(S.saver === 'revelation' ? Mushaf.REVELATION[i - 1] : i);
    openChooser(t.saverStart(), [t.saverResume(refOf(savedVerse()))].concat(order.map(function (s) { return t.surahChoice(surahName(s), s); })), 0,
      function (k) { if (k > 0) saveVerse(order[k - 1], 1); });
    setText(ch.hints.lastChild, t.hintDone());   // the choice before it is kept
  }

  function call(fn) { return typeof fn === 'function' ? fn.call(t) : ''; }

  /** The adhan recording for every prayer but Fajr, or for Fajr: a list that plays each voice as focus moves to it. */
  function voiceRow(fajr) {
    var key = fajr ? 'voiceFajr' : 'voice';
    function vname(id) {
      for (var i = 0; i < DATA.VOICES.length; i++) if (DATA.VOICES[i][0] === id) return DATA.VOICES[i][t.ar ? 1 : 2];
      return DATA.VOICES[0][t.ar ? 1 : 2];
    }
    return {
      kind: VALUE, label: fajr ? t.fajrVoiceRow : t.voiceRow, help: fajr ? t.fajrVoiceHelp : t.voiceHelp,
      value: function () { return vname(S[key]); },
      open: function () {
        var ids = DATA.VOICES.map(function (v) { return v[0]; });
        openChooser(fajr ? t.fajrVoiceRow() : t.voiceRow(), ids.map(vname), Math.max(0, ids.indexOf(S[key])),
          function (i) { S[key] = ids[i]; changed(false); },
          function (i) { preview(ids[i]); });
      }
    };
  }

  var previewHeld = false;
  function preview(id) {
    if (!previewHeld) previewHeld = radioHold() || liveHold();
    playSound('sounds/adhan/' + id + '.mp3', 'preview');
  }
  function stopPreview() {
    if (Sound.kind === 'preview') stopSound();
    if (previewHeld) { previewHeld = false; radioResume(true); liveResume(true); }
  }

  /** A setting changed: save it; with `service`, tell the service (debounced) and recompute the day. */
  function changed(service) {
    saveSettings();
    derive();
    home.lastMinute = -1;
    day.lastMinute = -1;
    watch.day = null;
    watchRearm(Date.now());
    if (service) configureService();
    home.clockW = 0;   // 12 or 24 hours
    fitHeader();
    styleRadio();
  }

  /** Language or digits: every string changes, so the page starts again where it was, with the radio or the live video if it was on. */
  function relaunch() {
    saveSettings();
    startAgain({ section: set.section, row: set.rowIndex });
  }
  function startAgain(o) {
    o.radio = Radio.wanted;
    o.live = Live.place;
    o.folded = Live.folded;
    try { sessionStorage.setItem('afnon-return', JSON.stringify(o)); } catch (e) { /* */ }
    location.reload();
  }

  function buildSettings() {
    var e = set.el = el('div', 'screen', stage);
    e.id = 'settings';
    place(el('div', 'side', e), 0, 0);
    var head = place(el('div', 'row', e), 96, 56);
    var m = icon('mihrab', 36, 1.3);
    m.setAttribute('height', 46);
    m.style.color = 'var(--gold)';
    head.appendChild(m);
    var title = el('div', 'dispb', head, t.settings());
    title.style.cssText = 'font-size:' + fs(52) + ';line-height:1.1;margin:0 16px';
    set.nav = [];
    for (var i = 0; i < SECTIONS; i++) set.nav.push(navItem(e, i));
    var pv = place(el('div', 'preview', e), 96, 1080 - 56 - 124);
    var pvLabel = el('div', 'mist nowrap pvl', pv, t.preview());
    fit(pvLabel, 20, 20, 424 - 2 * 24, '400 Xpx Alexandria');
    set.previewValue = timeEl(pv, 'disp gold');
    set.previewValue.style.cssText = 'display:block;font-size:' + fs(36) + ';line-height:1.2;margin-top:6px';
    set.label = place(el('div', 'mist caps', e), 640, 56);
    set.label.style.fontSize = fs(22);
    set.hints = hintsEl(e, 640, 976);
    // ✓ Saved: on the hint line at the rows' end edge, apart from the hints so they never shift.
    set.saved = placeEnd(el('div', 'saved', e, t.saved()), 96, 976);
    // Every section's rows, built now and shown or hidden by section.
    set.rows = [];
    set.groups = [];
    for (var s = 0; s < SECTIONS; s++) {
      var g = el('div', null, e);
      g.style.display = 'none';
      set.groups.push(g);
      buildRows(s);
    }
  }
  function buildRows(s) {
    var g = set.groups[s], rows = rowsFor(s);
    g.textContent = '';
    // Eight rows fit above the hint line 98px apart; Reminders has ten, and Display with verses.
    var pitch = rows.length > 9 ? 86 : rows.length > 8 ? 94 : 98;
    g.classList.toggle('tight', pitch === 86);
    set.rows[s] = rows.map(function (r, k) { return buildRow(g, r, k, pitch); });
  }

  function navItem(parent, i) {
    var b = place(el('div', 't r4 nav', parent), 96, 152 + i * 86, 424, 76);
    el('span', 'nowrap', b, sectionName(i));
    b._focus = function () { setHints(set.hints, [t.hintMove(), t.hintOpen(), t.hintBackHome()]); };
    return b;
  }

  function buildRow(g, r, k, pitch) {
    var b = r.el = place(el('div', 't r2 srow', g), 640, 112 + k * pitch, 1184, Math.min(88, pitch - 6));
    var words = el('div', 'words', b);
    r.lb = el('div', 'lb nowrap', words);
    r.hp = el('div', 'hp', words);
    var c = el('div', 'ctl', b);
    c.style[rtl ? 'marginRight' : 'marginLeft'] = '24px';
    if (r.kind === VALUE) {
      r.val = el('span', 'val', c);
      c.appendChild(icon('chev', 22, 2.2, 'chev flip'));
    } else if (r.kind === SEG) {
      var seg = el('div', 'seg', c);
      r.segEls = call(r.segs).map(function (s, i) {
        var x = el('span', null, seg, s);
        if (i) x.style[rtl ? 'marginRight' : 'marginLeft'] = '6px';
        return x;
      });
    } else if (r.kind === STEP) {
      // − value + (mirrored in Arabic: + value −); the pointer presses the buttons themselves.
      el('div', 'step', c, '−')._d = -1;
      r.val = el('div', 'stepv', c);
      // A signed number reads left to right ("-3"), also with Eastern digits in an Arabic row.
      if (r.signed) r.val.dir = 'ltr';
      el('div', 'step', c, '+')._d = 1;
    } else {
      r.sw = el('div', 'sw', c);
      el('i', null, r.sw);
    }
    r.ctl = c;
    b._focus = function () {
      setHints(set.hints, [t.hintMove(), r.hint ? call(r.hint) : r.kind === VALUE ? t.hintChoose() : r.kind === TOGGLE ? t.hintSwitch() : t.hintEdit(),
        t.hintBackMenu()]);
    };
    b._ok = function () { rowAction(r); };
    return r;
  }

  /** A row as saved, or, for the row being edited, with its unsaved draft and a ring round its control. */
  function renderRow(r) {
    setText(r.lb, call(r.label));
    var help = call(r.help);
    setText(r.hp, help);
    r.hp.style.display = help ? '' : 'none';
    var edit = set.editing === r;
    r.ctl.classList.toggle('editing', edit);
    if (r.kind === VALUE) setText(r.val, call(r.value));
    else if (r.kind === STEP) setText(r.val, r.value(edit ? set.draft : null));
    else if (r.kind === SEG) {
      var sel = edit ? set.draft : r.selected();
      for (var i = 0; i < r.segEls.length; i++) r.segEls[i].classList.toggle('on', i === sel);
    } else r.sw.classList.toggle('on', !!r.on());
    // The help beside whatever the control takes: its text-size step gives way before it is cut.
    r.hp.style.fontSize = '';
    if (S.textSize > 100 && help && r.hp.scrollWidth > r.hp.clientWidth) r.hp.style.fontSize = '20px';
  }

  // ---------------------------------------------------------------- editing a row (the TCL build's Settings keys)

  /** OK on a SEG or STEP row: ◀▶ now move an unsaved draft, OK saves it, Back cancels. */
  function startEditing(r) {
    set.editing = r;
    set.draft = r.kind === SEG ? r.selected() : r.amount();
    renderRow(r);
    setHints(set.hints, [t.hintChange(), t.hintSave(), t.hintBackCancel()]);
  }
  /** Leaves editing; save keeps the draft if it differs from what is saved. */
  function stopEditing(save) {
    var r = set.editing;
    set.editing = null;
    if (save && set.draft !== (r.kind === SEG ? r.selected() : r.amount())) {
      if (r.kind === SEG) r.select(set.draft);
      else r.setAmount(set.draft);
      showSaved();
    }
    if (!set.rows) return;
    refreshSettings();
    focusRow(set.rowIndex);
    r.el._focus();
  }
  /** One step of the draft while editing, within the row's range. */
  function moveDraft(d) {
    var r = set.editing;
    var lo = r.kind === SEG ? 0 : r.low, hi = r.kind === SEG ? r.segEls.length - 1 : r.high;
    var to = Math.max(lo, Math.min(hi, set.draft + d));
    if (to === set.draft) return;
    set.draft = to;
    renderRow(r);
  }
  /** ✓ Saved at the end of the hint line for 2 s (motion.saved-lifetime); a new save starts it again. */
  function showSaved() {
    if (!set.saved) return;
    clearTimeout(set.savedTimer);
    set.saved.classList.add('on');
    set.savedTimer = setTimeout(function () { set.saved.classList.remove('on'); }, 2000);
  }

  /**
   * The pointer on a Settings row: − or + steps and saves at once, a segment is chosen at once; anything else on
   * the row is OK. Returns true when it handled the click.
   */
  function pointerSetting(target) {
    if (set.view) { set.view.click(target); return true; }
    var rows = set.rows && set.rows[set.section], e = set.editing;
    if (!rows) return false;
    // While a row is edited a press is OK, which saves, as its hint says; on the row's own buttons it goes on from there.
    if (e) {
      var own = e.el.contains(target) && (e.kind === STEP ? !!target._d : e.segEls.indexOf(target) >= 0);
      stopEditing(e.kind === STEP || !own);
      if (!own) return true;
    }
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      if (!r.el.contains(target)) continue;
      if (r.kind === STEP && target._d) {
        var n = Math.max(r.low, Math.min(r.high, r.amount() + target._d));
        if (n !== r.amount()) { r.setAmount(n); showSaved(); }
      } else if (r.kind === SEG && r.segEls.indexOf(target) >= 0) {
        var s = r.segEls.indexOf(target);
        if (s !== r.selected()) { r.select(s); showSaved(); }
      } else return false;
      refreshSettings();
      return true;
    }
    return false;
  }

  function refreshSettings() {
    if (!set.rows) return;
    var rows = set.rows[set.section];
    for (var i = 0; i < rows.length; i++) renderRow(rows[i]);
    setTime(set.previewValue, dayAt(Date.now() + home.shift).times[ASR]);
  }

  /**
   * What's new: the latest releases, newest first, each its version and a few short lines (Text.news), in the
   * app's language. Read-only, built the first time its section opens.
   */
  function buildNews(g) {
    var page = set.news = place(el('div', 'news ui', g), 640, 112, 1184, 976 - 24 - 112);
    var list = set.newsList = el('div', null, page);
    t.news().forEach(function (group) {
      el('div', 'nhead gold', list, t.newsVersion(group[0]));
      for (var i = 1; i < group.length; i++) el('div', 'nline', list, '•  ' + t.d(group[i]));
    });
    page._focus = function () { setHints(set.hints, [t.hintMove(), t.hintBackMenu()]); };
  }

  /** Into What's new: ▲▼ scroll it, toward the start or Back return to the sections. */
  function focusNews() {
    set.onNav = false;
    focus(set.news);
  }

  function showSection(s) {
    set.section = s;
    if (s === NEWS_S && !set.news) buildNews(set.groups[NEWS_S]);
    for (var i = 0; i < SECTIONS; i++) {
      set.groups[i].style.display = i === s ? '' : 'none';
      set.nav[i].classList.toggle('open', i === s);
    }
    setText(set.label, sectionName(s));
    refreshSettings();
  }

  function focusNav() {
    set.onNav = true;
    focus(set.nav[set.section]);
    set.nav[set.section]._focus();
  }
  function focusRow(i) {
    set.onNav = false;
    set.rowIndex = i;
    focus(set.rows[set.section][i].el);
  }

  /**
   * OK on a row, the only key that changes anything (the TCL build's fix): a list opens, a switch flips, a choice
   * or a stepper starts editing.
   */
  function rowAction(r) {
    if (r.kind === SEG || r.kind === STEP) return startEditing(r);
    if (r.kind === TOGGLE) {
      r.set(!r.on());
      if (r.saves !== false) showSaved();
      refreshSettings();
      return;
    }
    r.open();
  }

  /**
   * The arrows only move: ▲▼ through the sections or the rows, toward the end (or OK) into the rows, toward the
   * start back to the sections. While a row is edited ◀▶ move its draft, OK saves and Back cancels.
   */
  function settingsKey(k) {
    if (set.view) return set.view.key(k);
    var toEnd = (k === KEY.RIGHT) !== rtl;
    if (set.editing) {
      if (k === KEY.OK) stopEditing(true);
      else if (k === KEY.BACK) stopEditing(false);
      else if (k === KEY.LEFT || k === KEY.RIGHT) moveDraft(toEnd ? 1 : -1);
      return;
    }
    if (k === KEY.BACK) {
      if (set.onNav) show('home');
      else focusNav();
      return;
    }
    var vertical = k === KEY.UP || k === KEY.DOWN, up = k === KEY.UP ? -1 : 1;
    if (set.onNav) {
      if (vertical) {
        var to = set.section + up;
        if (to >= 0 && to < SECTIONS) { showSection(to); focusNav(); }
      } else if (k === KEY.OK || (toEnd && (k === KEY.LEFT || k === KEY.RIGHT))) {
        if (set.section === NEWS_S) focusNews(); else focusRow(0);
        if (k === KEY.OK) settle();
      }
      return;
    }
    if (set.section === NEWS_S) {
      if (vertical) set.news.scrollTop += up * 240;
      else if (!toEnd && (k === KEY.LEFT || k === KEY.RIGHT)) focusNav();
      return;
    }
    var rows = set.rows[set.section];
    if (vertical) {
      var r = set.rowIndex + up;
      if (r >= 0 && r < rows.length) focusRow(r);
      return;
    }
    if (k === KEY.OK) rowAction(rows[set.rowIndex]);
    else if (!toEnd && (k === KEY.LEFT || k === KEY.RIGHT)) focusNav();
  }

  // ---------------------------------------------------------------- the list chooser (cities, methods, voices…)

  /** under: where the pointer was when the list came up, until it really moves. */
  var ch = { on: false, items: [], index: 0, scroll: 0, back: null, under: null };
  /** As many rows as a list shows; ◀▶ move a longer one by as many. */
  var CH_ROWS = 8;

  function buildChooser() {
    ch.scrim = el('div', 'scrim', stage);
    var box = ch.box = el('div', 'box chooser', ch.scrim);
    var top = el('div', 'row', box);
    ch.head = el('div', 'head dispb', top);
    // More rows than show: where the focus is among them, or the list looks complete at its eighth row.
    ch.at = el('div', 'at ltr', top);
    ch.view = el('div', 'view', box);
    ch.list = el('div', 'list', ch.view);
    ch.hints = el('div', 'hints', box);
    ch.hints.style.marginTop = '20px';
    for (var i = 0; i < 4; i++) el('span', null, ch.hints);
  }

  /**
   * A list over the screen: OK picks, Back cancels, or opens the list before it when the caller sets ch.back after
   * this. onFocus, if given, hears each item the focus moves to, but not the one the list opens on: a list plays nothing by being
   * opened. Only the focused row is filled; the current choice is gold words and a check at the end. With switches (one boolean
   * per item), it is a list of switches instead: OK flips the focused one (pick hears its index) and the list stays open until
   * Back. The caller may also set ch.side after this (what ◀▶ do, true toward the end; else they move a long list faster) and
   * ch.stays (OK keeps the list open and moves its check; on the checked row it closes).
   */
  function openChooser(title, items, selected, pick, onFocus, switches) {
    if (!ch.scrim) buildChooser();
    ch.pick = pick;
    ch.back = ch.side = ch.onFocus = null;
    ch.stays = false;
    ch.chosen = selected;
    ch.returnTo = cur;
    ch.under = restsAt;
    ch.switches = switches || null;
    setText(ch.head, title);
    ch.head.classList.remove('two');
    while (ch.items.length < items.length) {
      var it = el('div', 't r0 item', ch.list);
      it._txt = el('span', 'itxt', it);
      it.appendChild(icon('check', 30, 2.4, 'ichk'));
      it._focus = (function (x) { return function () { chooserFocused(x); }; })(ch.items.length);
      ch.items.push(it);
    }
    for (var i = 0; i < ch.items.length; i++) {
      var e = ch.items[i];
      if (i < items.length) {
        setText(e._txt, items[i]);
        e.style.display = '';
        e.classList.toggle('chosen', switches ? !!switches[i] : i === selected);
      } else e.style.display = 'none';
    }
    ch.count = items.length;
    ch.at.style.display = items.length > CH_ROWS ? '' : 'none';
    var viewH = Math.min(items.length, CH_ROWS) * 74 - 6;
    ch.viewH = viewH;
    ch.view.style.height = viewH + 'px';
    var boxH = 40 + 53 + 10 + 20 + viewH + 20 + 20 + 28 + 32;
    ch.box.style.top = Math.max(40, Math.round((1080 - boxH) / 2)) + 'px';
    ch.box.style.left = '510px';
    ch.scroll = 0;
    ch.list.style.transform = '';
    ch.on = true;
    ch.scrim.classList.add('on');
    chooserHints(switches ? [t.hintMove(), t.hintToggle(), t.hintDone()]
      : [onFocus ? t.hintListen() : t.hintMove(), items.length > CH_ROWS ? t.hintFaster() : '', t.hintChoose(), t.hintBackCancel()]);
    focus(ch.items[Math.max(0, selected)]);
    ch.onFocus = onFocus || null;
    settle();
  }
  /** Back opens the list before this one: its hint says which. */
  function chooserBack(name, open) {
    ch.back = open;
    chooserHints([t.hintMove(), ch.count > CH_ROWS ? t.hintFaster() : '', t.hintChoose(), t.hintBackMenu().replace(t.ar ? 'القائمة' : 'Menu', name)]);
  }
  /** The list's own keys, on one line in its box: the text-size step goes first, then the space between them. */
  function chooserHints(list) {
    setHints(ch.hints, list);
    ch.hints.style.fontSize = '';
    ch.hints.classList.remove('narrow');
    if (ch.hints.scrollWidth > ch.hints.clientWidth) ch.hints.style.fontSize = '20px';
    if (ch.hints.scrollWidth > ch.hints.clientWidth) ch.hints.classList.add('narrow');
  }

  function chooserFocused(i) {
    ch.index = i;
    if (ch.count > CH_ROWS) setText(ch.at, t.d((i + 1) + ' / ' + ch.count));
    var top = i * 74, s = ch.scroll;
    if (top < s) s = top;
    if (top + 68 > s + ch.viewH) s = top + 68 - ch.viewH;
    if (s !== ch.scroll) {
      ch.scroll = s;
      ch.list.style.transform = 'translateY(' + (-s) + 'px)';
    }
    if (ch.onFocus) ch.onFocus(i);
  }

  /** The wheel turns the list by three rows; the focus goes to the row that comes under the pointer (over target now). */
  function chooserWheel(d, target) {
    var to = Math.max(0, Math.min(ch.count * 74 - 6 - ch.viewH, ch.scroll + d * 3 * 74));
    if (to === ch.scroll) return;
    var at = ch.items.indexOf(target.closest('.item')), i = (at < 0 ? ch.index : at) + Math.round((to - ch.scroll) / 74);
    ch.under = null;
    ch.scroll = to;
    ch.list.style.transform = to ? 'translateY(' + (-to) + 'px)' : '';
    focus(ch.items[Math.max(0, Math.min(ch.count - 1, i))]);
  }

  /** ◀▶: as many rows as show, on or back, no further than the ends. The list moves with the focus, which stays at its height. */
  function pageChooser(d) {
    var to = Math.max(0, Math.min(ch.count - 1, ch.index + d * CH_ROWS));
    if (ch.count <= CH_ROWS || to === ch.index) return;
    ch.scroll = Math.max(0, Math.min(ch.count * 74 - 6 - ch.viewH, ch.scroll + (to - ch.index) * 74));
    ch.list.style.transform = ch.scroll ? 'translateY(' + (-ch.scroll) + 'px)' : '';
    focus(ch.items[to]);
  }

  function closeChooser(picked) {
    ch.on = false;
    ch.scrim.classList.remove('on');
    if (ch.onFocus) stopPreview();
    var back = ch.returnTo, pick = ch.pick;
    ch.pick = null;
    focus(back);
    if (picked != null && pick) {
      pick(picked);
      // A list in Settings saves what was picked; one that leads to another list (region, then country) opens it
      // first, in its own timeout, and saves only at the last one.
      setTimeout(function () { if (screen === set && !ch.on) showSaved(); }, 0);
    }
    if (screen === set) refreshSettings();
    settle();
  }

  function chooserKey(k) {
    if (k === KEY.BACK) {
      var back = ch.back;
      closeChooser(null);
      if (back) setTimeout(back, 0);
      return;
    }
    if (k === KEY.OK && ch.switches) {
      var i = ch.index;
      ch.switches[i] = !ch.switches[i];
      ch.items[i].classList.toggle('chosen', ch.switches[i]);
      if (ch.pick) ch.pick(i);
      return showSaved();
    }
    if (k === KEY.OK && ch.stays && ch.index !== ch.chosen) {
      if (ch.chosen >= 0) ch.items[ch.chosen].classList.remove('chosen');
      ch.chosen = ch.index;
      ch.items[ch.index].classList.add('chosen');
      return ch.pick(ch.index);
    }
    if (k === KEY.OK) return closeChooser(ch.index);
    if (k === KEY.LEFT || k === KEY.RIGHT) {
      var toEnd = (k === KEY.RIGHT) !== rtl;
      return ch.side ? ch.side(toEnd) : pageChooser(toEnd ? 1 : -1);
    }
    if (k === KEY.UP && ch.index > 0) focus(ch.items[ch.index - 1]);
    else if (k === KEY.DOWN && ch.index < ch.count - 1) focus(ch.items[ch.index + 1]);
  }

  /**
   * Location: the region, then its countries, then the country's cities, so no list is longer than 16. A country
   * with a single city takes it at once. Back goes one step back.
   */
  function chooseRegion() {
    openChooser(t.region(), t.regions(), P.region(city), function (r) { setTimeout(function () { chooseCountry(r); }, 0); });
  }
  /** One region's countries, A to Z in the app's language ("ال" not counted), as SettingsActivity sorts them. */
  function chooseCountry(r) {
    var countries = [];
    P.REGIONS[r].forEach(function (en) {
      for (var i = 0; i < P.CITIES.length; i++) {
        if (P.CITIES[i].countryEn === en) { countries.push(t.countryOf(P.CITIES[i])); break; }
      }
    });
    var order = null;
    try { order = new Intl.Collator(t.lang); } catch (e) { /* code-point order below */ }
    function bare(n) { return n.replace(/^ال/, ''); }
    countries.sort(function (a, b) {
      a = bare(a); b = bare(b);
      return order ? order.compare(a, b) : a < b ? -1 : a > b ? 1 : 0;
    });
    var sel = countries.indexOf(t.countryOf(city));
    openChooser(t.regions()[r], countries, sel, function (i) { setTimeout(function () { chooseCity(countries[i], r); }, 0); });
    chooserBack(t.region(), chooseRegion);
  }
  /** A city also takes its usual method and Asr school (Prefs.setCity); their rows can still change them. */
  function chooseCity(country, r) {
    var found = [];
    P.CITIES.forEach(function (c) { if (t.countryOf(c) === country) found.push(c); });
    function take(c) {
      // The city one has already keeps the method and the Asr school picked by hand.
      if (c.id === S.city) return;
      var us = t.us;
      S.city = c.id; S.method = c.method; S.madhab = c.madhab;
      changed(true);
      // In or out of the United States English is spelled differently: every string again.
      if (t.us !== us) return relaunch();
      refreshSettings();
    }
    if (found.length === 1) return take(found[0]);
    var sel = 0;
    found.forEach(function (c, i) { if (c.id === city.id) sel = i; });
    openChooser(country, found.map(function (c) { return t.cityOf(c); }), sel, function (i) { take(found[i]); });
    chooserBack(t.country(), function () { chooseCountry(r); });
  }

  /** Station (Settings → Radio, and Home's radio card). */
  function chooseStation() { openStations(station().reciter); }
  /**
   * The broadcast stations or the reciters, whichever has the current one, with the other group beside it (◀▶). Playing radio moves
   * to each pick at once and the list stays, to try the next; OK on the one that plays, or Back, closes it. With the radio off a
   * pick closes it.
   */
  function openStations(reciters) {
    var found = [], on = Radio.wanted, groups = t.stationGroups();
    DATA.STATIONS.forEach(function (s, i) { if (s.reciter === reciters) found.push(i); });
    openChooser('', found.map(function (i) { return t.stationChoice(DATA.STATIONS[i]); }), found.indexOf(stationIndex()), function (k) {
      // OK on the one it has: a stream that plays isn't connected again.
      if (found[k] !== stationIndex()) radioSwitch(found[k]);
      if (screen === set) refreshSettings();
    });
    ch.stays = on;
    ch.side = function (toEnd) {
      if (toEnd === reciters) return;
      closeChooser(null);
      openStations(toEnd);
      unsettle();   // by an arrow, or a press on its name
    };
    ch.head.textContent = '';
    ch.head.classList.add('two');
    groups.forEach(function (g, i) { el('span', (i === 1) === reciters ? 'on' : null, ch.head, g)._side = i === 1; });
    chooserHints([t.hintMove(), t.hintSide(groups[reciters ? 0 : 1]), on ? t.hintOk(t.radioPlay()) : t.hintChoose(), on ? t.hintClose() : t.hintBackCancel()]);
  }

  // ---------------------------------------------------------------- screen and text size (Afnon's size view)

  /** Screen sizes (inches) and seat distances (metres) offered; the last means that and more. */
  var SCREENS = [32, 43, 50, 55, 65], DISTANCES = [2, 3, 4, 5];
  /** The diagonal in the TV's model name («65UN7240PVG»), 0 when it has none. */
  var detected = 0;
  try {
    var model = parseInt(String(JSON.parse(PS.deviceInfo).modelName).replace(/^\D+/, ''), 10);
    if (model >= 24 && model <= 110) detected = model;
  } catch (e) { /* the desktop preview, or a TV that doesn't say */ }
  /** The one picked, else the nearest offered to what the TV says, else 55. */
  function screenInches() {
    if (S.screenIn) return S.screenIn;
    if (!detected) return 55;
    return SCREENS.reduce(function (a, b) { return Math.abs(b - detected) < Math.abs(a - detected) ? b : a; });
  }
  /** Drawn for 3 m from a 55″ screen; text looks smaller in proportion to distance ÷ screen height. */
  function suggestedText(inches, metres) {
    var need = metres / (inches * 0.0254 * 9 / Math.sqrt(337)) / 4.38;
    return need < 1.04 ? 0 : need < 1.12 ? 1 : 2;
  }

  /**
   * The three choices, a line each, beside Home's own lines at the size they give. ▲▼ pick a line, ◀▶ change it (a new
   * screen or distance suggests the text size again), OK saves all three, Back leaves them as they were.
   */
  function openSize() {
    var e = el('div', 'sizep', set.el), z = set.view = { el: e, key: sizeKey, click: sizeClick, line: 0, lines: [],
      pick: [Math.max(0, SCREENS.indexOf(screenInches())), idx(DISTANCES, S.distance, 1), idx(TEXT_STEPS, S.textSize, 0)] };
    blur();
    var title = place(el('div', 'dispb', e, t.sizeRow()), 96, 56);
    title.style.cssText += ';font-size:52px;line-height:1.1';
    place(el('div', 'mist', e, t.sizeHelp()), 96, 140, 860).style.fontSize = '22px';
    [[t.screenSizeRow(), detected ? t.screenSizeDetected(detected) : t.screenSizeHelp(), SCREENS.map(function (n, i) { return t.inches(n, i === SCREENS.length - 1); })],
      [t.distanceRow(), t.distanceHelp(), DISTANCES.map(function (n, i) { return t.meters(n, i === DISTANCES.length - 1); })],
      [t.textSizeRow(), '', t.textSizes()]].forEach(function (l, i) {
      var b = place(el('div', 'szline', e), 96, 196 + i * 220), chs;
      el('div', 'lb', b, l[0]);
      var hp = el('div', 'hp', b, l[1]);
      chs = el('div', 'chs', b);
      z.lines.push({ el: b, hp: hp, ch: l[2].map(function (c, k) {
        var x = el('span', null, chs, c);
        if (k) x.style[rtl ? 'marginRight' : 'marginLeft'] = '10px';
        if (i === 0) x.dir = 'ltr';
        return x;
      }) });
    });
    // Home's lines, as they are at this moment.
    var card = z.card = place(el('div', 'szcard', e), 1000, 196), d = dayAt(Date.now() + home.shift), n = names(d)[d.nextIndex];
    function line(cls, px, text, top, centre) {
      var x = el('div', cls, card, text);
      x.style.cssText = 'line-height:1.35;font-size:' + (px < 60 ? fs(px) : px + 'px') + ';margin-top:' + top + 'px' + (centre ? ';text-align:center' : '');
    }
    line('mist', 20, t.homePreview(), 0);
    line('', 26, hijriText(d) + t.sep() + t.city(), 18);
    line('gold', 20, t.nextTag(), 18);
    line('gold', 26, n + '  ' + clockText(d.nextTime), 0);
    line('mist', 22, t.nextPrayer(), 26, true);
    line('gold dispb', 88, n, 0, true);
    line('mist', 26, t.d(t.adhanAt() + ' ' + clockText(d.nextTime) + t.sep() + t.city()), 0, true);
    line('', 30, t.settings(), 26);
    line('mist', 20, t.languageHelp(), 0);
    setHints(hintsEl(e, 96, 976), [t.hintMove(), t.hintChange(), t.hintSave()]);
    el('span', null, e.lastChild, t.hintBackCancel());
    renderSize();
    settle();
  }
  function renderSize() {
    var z = set.view;
    setText(z.lines[2].hp, t.textSizeHelp(t.textSizes()[suggestedText(SCREENS[z.pick[0]], DISTANCES[z.pick[1]])]));
    z.lines.forEach(function (l, i) {
      l.el.classList.toggle('f', i === z.line);
      l.ch.forEach(function (c, k) { c.classList.toggle('on', k === z.pick[i]); });
    });
    z.card.style.setProperty('--ts', TEXT_STEPS[z.pick[2]] / 100);
  }
  function pickSize(line, i) {
    var z = set.view, was = z.pick[line];
    z.line = line;
    z.pick[line] = Math.max(0, Math.min(z.lines[line].ch.length - 1, i));
    // Not for an arrow at the end of its line, or a press on what it has: they would undo a text size picked by hand.
    if (line < 2 && z.pick[line] !== was) z.pick[2] = suggestedText(SCREENS[z.pick[0]], DISTANCES[z.pick[1]]);
    renderSize();
  }
  /** Closes the view over Settings (the text size's or the colours'), saving nothing. */
  function closeView() {
    if (!set.view) return;
    set.el.removeChild(set.view.el);
    set.view = null;
    settle();
  }
  function saveSize() {
    var p = set.view.pick, text = TEXT_STEPS[p[2]], same = text === S.textSize;
    S.screenIn = SCREENS[p[0]];
    S.distance = DISTANCES[p[1]];
    S.textSize = text;
    saveSettings();
    if (!same) return relaunch();
    closeView();
    refreshSettings();
    focusRow(set.rowIndex);
    showSaved();
  }
  function sizeKey(k) {
    var z = set.view;
    if (k === KEY.OK) return saveSize();
    if (k === KEY.BACK) { closeView(); return focusRow(set.rowIndex); }
    if (k === KEY.UP || k === KEY.DOWN) { z.line = Math.max(0, Math.min(2, z.line + (k === KEY.UP ? -1 : 1))); return renderSize(); }
    pickSize(z.line, z.pick[z.line] + ((k === KEY.RIGHT) !== rtl ? 1 : -1));
  }
  /** The pointer picks a choice; pressed again on it, it saves. The first press on one that is lit already only picks it. */
  function sizeClick(target) {
    var z = set.view;
    z.lines.forEach(function (l, i) {
      var k = l.ch.indexOf(target);
      if (k < 0 || set.view !== z) return;
      if (z.pressed === target && z.line === i && z.pick[i] === k) return saveSize();
      z.pressed = target;
      pickSize(i, k);
    });
  }

  // ---------------------------------------------------------------- colours (Afnon's live view)

  /**
   * Each scheme on the whole view as ▲▼ reach it, beside Home in miniature, so none has to be saved, and Home opened, just to see
   * it. OK keeps the one shown, Back leaves the saved one. They are the day's colours: at night, with its own, the line under the
   * title says so. Only this view takes the scheme (css .look), not the whole page: styling costs the TV about 0.2 ms an element.
   */
  function openColours() {
    var e = el('div', null, set.el), saved = idx(THEMES, S.theme, 0), z = set.view = { el: e, key: colourKey, click: colourClick };
    blur();
    place(el('div', 'dispb', e, t.themeRow()), 96, 56).style.cssText += ';font-size:52px;line-height:1.1';
    place(el('div', 'mist', e, S.night ? t.themeNight() : t.themeLead()), 96, 140, 1728).style.fontSize = fs(22);
    z.rows = t.themes().map(function (name, i) {
      var b = place(el('div', 't r2 hue' + (i === saved ? ' chosen' : ''), e), 96, 208 + i * 98, 600, 78), s = el('i', 'smp', b);
      s.style.background = SAMPLES[i][0];
      el('i', null, s).style.background = SAMPLES[i][1];
      el('span', 'itxt', b, name);
      b.appendChild(icon('check', 30, 2.4, 'ichk'));
      return b;
    });
    miniHome(e);
    setHints(hintsEl(e, 96, 976), [t.hintMove(), t.hintSave(), t.hintBackCancel()]);
    showColour(saved);
    settle();
  }
  /** Home as it is now, drawn whole and scaled, so every size and gap keeps its proportions; its first favourite has the focus. */
  function miniHome(parent) {
    var k = 0.55, frame = placeEnd(el('div', 'mini', parent), 96, 208, 1920 * k, 1080 * k);
    if (!home.built) { home.build(); home.built = true; }
    home.archFocused = false;
    if (Time.valid) renderHome(true);
    fitCells(true);
    var copy = frame.appendChild(home.el.cloneNode(false));
    // Not what opens over it, and never the live video: a copy of it would play too.
    [].forEach.call(home.el.childNodes, function (n) {
      if ([home.panel, home.liveBar, home.radio, home.radioDim, home.card, home.hints].indexOf(n) < 0) copy.appendChild(n.cloneNode(true));
    });
    copy.className = 'screen on' + (Time.valid ? '' : ' notime');
    copy.style.transform = 'scale(' + k + ')';
    copy.querySelector('.favtile').classList.add('f');
  }
  function showColour(i) {
    var z = set.view;
    z.pick = i;
    z.el.className = 'sizep look th-' + THEMES[i];
    z.rows.forEach(function (r, k) { r.classList.toggle('f', k === i); });
  }
  function colourKey(k) {
    if (k === KEY.OK) return saveColour();
    if (k === KEY.BACK) { closeView(); return focusRow(set.rowIndex); }
    if (k === KEY.UP || k === KEY.DOWN) showColour(Math.max(0, Math.min(THEMES.length - 1, set.view.pick + (k === KEY.UP ? -1 : 1))));
  }
  /** The pointer shows a colour; pressed again on the one shown, it keeps it (as in the size view). */
  function colourClick(target) {
    var z = set.view;
    z.rows.forEach(function (r, i) {
      if (!r.contains(target) || set.view !== z) return;
      if (z.pick === i) saveColour(); else showColour(i);
    });
  }
  function saveColour() {
    var theme = THEMES[set.view.pick], same = theme === S.theme;
    closeView();
    if (!same) {
      S.theme = theme;
      saveSettings();
      derive();
      showSaved();
    }
    refreshSettings();
    focusRow(set.rowIndex);
  }

  // ---------------------------------------------------------------- updates (Afnon's Updates.java)

  /** This version, from appinfo.json; What's new's first until it is read. */
  var VERSION = new Text(false, false).news()[0][0];
  (function () {
    var x = new XMLHttpRequest();
    x.open('GET', 'appinfo.json');
    x.onload = function () { try { VERSION = JSON.parse(x.responseText).version || VERSION; styleUpdate(); } catch (e) { /* as it was */ } };
    try { x.send(); } catch (e) { /* as it was */ }
  })();
  var RELEASES = 'https://api.github.com/repos/alequab/afnon-lg/releases', DAY_MS = 86400000;
  /** state: '' | checking | latest | available | downloading | installing | offline | failed | deaf (no boot script). */
  var Upd = { state: '', timer: 0, channel: 0 };
  /** What the boot script last said (the service's `root`). */
  var Root = { listening: null, wake: '', update: '' };
  function askRoot(cb) {
    luna(SVC + 'root', {}, function (r) {
      if (r.stub || !r.returnValue) return;
      Root = r;
      if (screen === set) refreshSettings();
      if (typeof cb === 'function') cb();
    });
  }

  /** Whether version a ("1.10.0") is above b. */
  function newer(a, b) {
    var x = String(a).split('.'), y = String(b).split('.');
    for (var i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] | 0) !== (y[i] | 0)) return (x[i] | 0) > (y[i] | 0);
    return false;
  }
  /**
   * The latest release, or on the test channel the highest version of the last 20 with pre-releases, that carries a
   * package: { version, notes }, or null when GitHub can't be reached.
   */
  function latestRelease(cb) {
    liveGet(RELEASES + (S.updDev ? '?per_page=20' : '/latest'), function (body) {
      var best = null;
      try {
        [].concat(JSON.parse(body)).forEach(function (r) {
          var v = String(r.tag_name).replace(/^v/, '');
          var has = (r.assets || []).some(function (a) { return /\.ipk$/.test(a.name); });
          if (!r.draft && has && /^\d+(\.\d+)+$/.test(v) && (!best || newer(v, best.version))) best = { version: v, notes: String(r.body || '') };
        });
      } catch (e) { best = null; }
      cb(best);
    });
  }
  function checkUpdate(byHand) {
    if (byHand) { Upd.state = 'checking'; styleUpdate(); }
    S.updChecked = Date.now();
    var asked = Upd.channel;
    latestRelease(function (r) {
      // The channel changed meanwhile: its row was cleared, and this answer is from the other list.
      if (asked !== Upd.channel) return;
      var found = r && newer(r.version, VERSION);
      if (found) { S.updOffer = r.version; S.updNotes = r.notes.slice(0, 6000); if (byHand) S.updLater = ''; }
      if (byHand || found) Upd.state = !r ? 'offline' : found ? 'available' : 'latest';
      saveSettings();
      note('update check: ' + (r ? r.version : 'GitHub not reached') + ', this is ' + VERSION);
      styleUpdate();
    });
  }
  /** Once a day while the launcher is on screen; the time is saved first, so a failure waits a day too. */
  function dailyUpdate(nowMs) {
    if (!TV || S.updAuto || Upd.state === 'checking' || (nowMs - S.updChecked < DAY_MS && nowMs >= S.updChecked)) return;
    checkUpdate(false);
  }
  /** The version Home offers, or ''. */
  function offered() {
    return S.updOffer && !S.updAuto && S.updOffer !== S.updLater && newer(S.updOffer, VERSION) ? S.updOffer : '';
  }
  function busy() { return Upd.state === 'downloading' || Upd.state === 'installing'; }

  /** OK on Settings' row: checks, or installs what was found. */
  function updatePress() {
    if (busy() || Upd.state === 'checking') return;
    if (Upd.state === 'available' || ((Upd.state === 'failed' || Upd.state === 'deaf') && S.updOffer)) installUpdate();
    else checkUpdate(true);
  }
  function installUpdate() {
    if (busy()) return;
    Upd.state = 'downloading';
    styleUpdate();
    var until = Date.now() + 600000;
    luna(SVC + 'update', { version: S.updOffer }, function (r) {
      if (r.stub) return;
      if (!r.listening) { Upd.state = 'deaf'; return styleUpdate(); }
      (function look() {
        clearTimeout(Upd.timer);
        Upd.timer = setTimeout(function () {
          askRoot(function () {
            // On success the TV replaces this page.
            if (Root.update === 'failed' || Root.update === 'latest' || Date.now() > until) Upd.state = 'failed';
            else if (Root.update === 'installing' || Root.update === 'installed') Upd.state = 'installing';
            styleUpdate();
            if (busy()) look();
          });
        }, 1000);
      })();
    });
  }

  /** At most four lines of a release's notes in the app's language (Arabic first, then «## English»). */
  function updateLines() {
    var all = S.updNotes.split(/\r?\n## English\r?\n/), part = t.ar || all.length < 2 ? all[0] : all[1], out = [];
    part.split(/\r?\n/).forEach(function (line) {
      if (/^- /.test(line)) out.push(line.slice(2));
      else if (/^ {2,}\S/.test(line) && out.length) out[out.length - 1] += ' ' + line.trim();
    });
    return out.slice(0, 4).map(function (l) { return l.replace(/<[^>]*>|\*\*|[\u200e\u200f\u2066-\u2069]/g, ''); });
  }

  /** Home's chip, the open card and Settings' rows in step with the update. */
  function styleUpdate() {
    if (screen === set) {
      refreshSettings();
      if (!set.onNav && !set.editing && !set.view && !ch.on && cur && cur._focus) cur._focus();   // its hint says the state
    }
    if (!home.updChip) return;
    var v = offered();
    if (v) setText(home.updChipText, t.updateChip(v));
    home.updChip.classList.toggle('unread', S.updSeen !== v);
    home.updChip.style.display = v ? '' : 'none';
    if (!v && cur === home.updChip) focus(home.foot);
    var c = home.card;
    if (!c || !c._state) return;
    var quiet = Upd.state === '' || Upd.state === 'available';
    setText(c._state, quiet ? '' : busy() ? t.updateState(Upd.state) + ' ' + t.updateHelp(Upd.state) : t.updateHelp(Upd.state, VERSION, S.updOffer));
    c._state.style.display = quiet ? 'none' : '';
    setText(home.cardOk, busy() ? t.updateState(Upd.state) : quiet ? t.updateNow() : t.tryAgain());
    if (cur === home.cardOk) cur._focus();
  }

  /** What is new in the offered version, with Update now and Later, at the bottom end like the reminder card. */
  function showUpdate() {
    if (home.card) dismissReminder();
    var card = home.card = el('div', 'card updcard', home.el);
    placeEnd(card, 96, 0);
    card.style.top = '';
    card.style.bottom = '56px';
    el('div', 'lbl caps', card, t.updateRow());
    el('div', 'title dispb', card, t.updateOffer(S.updOffer));
    updateLines().forEach(function (l) { el('div', 'uline', card, '•  ' + t.d(l)); });
    card._state = el('div', 'ustate', card);
    var btns = el('div', 'btns', card);
    var go = el('div', 't cbtn fill', btns, t.updateNow()), later = el('div', 't cbtn line', btns, t.updateLater());
    go._ok = installUpdate;
    later._ok = function () { S.updLater = S.updOffer; saveSettings(); dismissReminder(); styleUpdate(); };
    go._focus = later._focus = cardHints;
    home.cardFor = Infinity;
    home.cardOk = go;
    home.cardDay = later;
    home.cardReturn = cur;
    home.cardAsked = true;
    styleUpdate();
    focus(go);
    settle();
  }

  // ---------------------------------------------------------------- the call to prayer (NowActivity)

  var now = screens.now = { build: buildNow, ctx: null };

  function buildNow() {
    var e = now.el = el('div', 'screen', stage);
    e.id = 'now';
    archSvg(e, 600, 110, 720, 900, 1.2, 'near');
    var c = place(el('div', 'col', e), 640, 230, 640);
    el('div', 'verse2 sacred', c, 'حَيَّ عَلَى الصَّلَاةِ');
    now.label = el('div', 'lbl caps', c, t.nowLabel());
    now.name = el('div', 'name dispb', c);
    now.when = timeEl(c, 'when disp num');
    var play = now.play = el('div', 't callbtn a', c);
    var dismiss = now.dismiss = el('div', 't callbtn b', c, t.dismiss());
    play._ok = function () {
      if (Sound.kind !== 'adhan') return startAdhan();
      stopAdhan();
      // Stopped, it has no end to close the call at ("After adhan"): a minute from now instead.
      if (S.callClose === 0) callClosesSoon(now.ctx);
      if (cur === play) focus(dismiss);
      settle();
    };
    dismiss._ok = function () { closeCall(); };
    now.hint = el('div', 'hint', c);
  }

  /**
   * Opens the call for a prayer at its time. ctx: { cold } when Afnon was started just for it (it closes again
   * afterwards), { hidden } when it was behind another app (it goes back there), else it returns to the screen.
   */
  function openCall(prayer, time, ctx) {
    var key = prayer + ':' + time;
    watch.called = key;
    // The page and the service both open it (the service a few seconds later): once per prayer.
    if (!ctx.test && now.lastKey === key) return;
    now.lastKey = key;
    // The call wakes the screen and the panel, as AfnonDream steps aside for it.
    wake();
    if (now.ctx) endCall(false);
    ctx.key = key;
    ctx.opened = Date.now();
    // An open list closes first: the focus to come back to is what it was opened from, not one of its rows.
    if (ch.on) closeChooser(null);
    ctx.prev = screen && screen !== now ? screen : null;
    ctx.prevFocus = cur;
    now.ctx = ctx;
    show('now');
    var n = t.prayerNames();
    if (prayer === DHUHR && P.isFriday(clock, time)) n[DHUHR] = t.jumuah();
    setText(now.name, n[prayer]);
    setTime(now.when, time);
    setText(now.hint, t.nowHint(S.callClose));
    pauseKeys(now.play);
    ctx.radioHeld = radioHold();
    ctx.liveHeld = liveHold();
    ctx.prayer = prayer;
    if (S.adhan || ctx.test) startAdhan();
    else updatePlayLabel();
    var minutes = S.callClose;
    if (minutes > 0) ctx.timer = setTimeout(callGone, minutes * 60000);
    else if (Sound.kind !== 'adhan') callClosesSoon(ctx);
    note('call p' + prayer + ' open (' + (ctx.cold ? 'cold start' : ctx.hidden ? 'from background' : 'in front') + '), closes ' + (minutes ? 'after ' + minutes + ' min' : 'with the adhan'));
  }

  /** The call closes by itself: a press just after was meant for it. */
  function callGone() { closeCall(); settle(GONE_MS); }
  function callClosesSoon(ctx) {
    clearTimeout(ctx.timer);
    ctx.timer = setTimeout(callGone, NO_ADHAN_CLOSE_MS);
  }

  function startAdhan() {
    var ctx = now.ctx;
    if (!ctx) return;
    if (S.callClose === 0) clearTimeout(ctx.timer);
    var id = ctx.prayer === FAJR ? S.voiceFajr : S.voice;
    var begun = Date.now();
    playSound('sounds/adhan/' + id + '.mp3', 'adhan', function (ok) {
      note('adhan ' + id + (ok ? ' ended after ' + Math.round((Date.now() - begun) / 1000) + ' s' : ' failed'));
      updatePlayLabel();
      if (now.ctx !== ctx) return;
      // Over: OK closes the call now. It started the whole adhan again.
      if (ok && cur === now.play) focus(now.dismiss);
      if (S.callClose === 0) {
        if (ok) callGone();
        else callClosesSoon(ctx);
      }
    });
    updatePlayLabel();
  }
  function stopAdhan() {
    if (Sound.kind === 'adhan') stopSound();
    updatePlayLabel();
  }
  function updatePlayLabel() {
    if (now.play) setText(now.play, Sound.kind === 'adhan' ? t.stop() : t.play());
  }

  /** Ends the call: the adhan stops, the radio or Live comes back (Settings → Radio), and Afnon returns to where it was. */
  function endCall(leave) {
    var ctx = now.ctx;
    if (!ctx) return;
    now.ctx = null;
    note('call closes after ' + Math.round((Date.now() - ctx.opened) / 1000) + ' s' + (leave ? (ctx.from ? ', back to ' + ctx.from : ctx.cold || ctx.hidden ? ', back behind' : '') : ', Afnon left'));
    clearTimeout(ctx.timer);
    pauseFor = null;
    stopAdhan();
    if (ctx.radioHeld) radioResume(S.radioResume);
    if (ctx.liveHeld) liveResume(S.radioResume);
    if (!leave) return;
    // Turned on for this call and not used since: back to standby (the service knows).
    if (S.wake) luna(SVC + 'standby', { used: usedAt });
    show(ctx.prev ? nameOf(ctx.prev) : 'home');
    if (ctx.prev && usable(ctx.prevFocus)) focus(ctx.prevFocus);
    // Opened for the call over another app or input: back to it, by name when the service saw which it was. The
    // service's word counts even when the page thought it was in front (webOS brings it forward before the page
    // hears the launch), and stepping back from a call that started the launcher would land on LG's Home bar.
    // The launcher never closes itself, so it is ready the next time (the Afnon app closed here).
    if (ctx.from) launchApp(ctx.from);
    else if (ctx.hidden || ctx.cold) toBackground();
  }
  function closeCall() { endCall(true); }

  /** Afnon went behind another app during the call: end it quietly, back on the screen it came from. */
  function leaveCall() {
    var ctx = now.ctx;
    endCall(false);
    show(ctx.prev ? nameOf(ctx.prev) : 'home');
    if (ctx.prev && usable(ctx.prevFocus)) focus(ctx.prevFocus);
  }

  function nameOf(s) { for (var k in screens) if (screens[k] === s) return k; return 'home'; }

  function nowKey(k) {
    if (k === KEY.BACK) return closeCall();
    if (k === KEY.UP) focus(now.play);
    else if (k === KEY.DOWN) focus(now.dismiss);
    else if (k === KEY.OK && cur && cur._ok) cur._ok();
  }

  // ---------------------------------------------------------------- the watch while the page is in front

  /**
   * PrayerWatch for the page: while Afnon is in front, the reminder card and spoken line, the call at the time
   * and the announcement come from here at once (the service's events land a few seconds later and are skipped).
   * Only changes while the page runs count: arm() takes whatever is already due as done.
   */
  var watch = { reminded: '', called: '', announced: '', card: '', day: null, minute: -1 };

  function due(nowMs) {
    var minute = Math.floor(nowMs / 60000);
    if (!watch.day || watch.minute !== minute || Text.secondsUntil(watch.day.nextTime, nowMs) === 0) {
      watch.minute = minute;
      watch.day = dayAt(nowMs);
      // Where Isha comes after midnight (a northern summer) the day turns with it, and its time is the next one's.
      watch.eve = dayAt(nowMs - CALL_WINDOW_MS);
    }
    var d = watch.day, r = { call: -1, announce: -1, at: 0, remind: false };
    [d, watch.eve].forEach(function (x) {
      for (var i = 0; i < 6; i++) {
        var since = nowMs - x.times[i];
        if (i === SUNRISE || since < 0 || since >= CALL_WINDOW_MS) continue;
        r.at = x.times[i];
        if (adhanIsOn(i)) r.call = i;
        else if (S.announce) r.announce = i;
      }
    });
    if (S.remind > 0) {
      var left = Text.secondsUntil(d.nextTime, nowMs);
      r.remind = left > 0 && left <= S.remind * 60;
    }
    // «أوشك وقت صلاة … على الانتهاء» (Afnon's TCL build), S.endRemind minutes before the current prayer's time ends
    // (Settings → Reminders; 0 is off). Fajr ends at sunrise, Dhuhr, Asr and Maghrib at the next prayer, Isha at
    // Fajr (before Fajr, the night's Isha is the current one).
    if (S.endRemind > 0) {
      var cur = d.nowIndex, end = 0;
      if (cur === FAJR) end = d.times[SUNRISE];
      else if (cur > SUNRISE) end = d.nextTime;
      else if (nowMs < d.times[FAJR]) { cur = ISHA; end = d.times[FAJR]; }
      var toEnd = end ? Text.secondsUntil(end, nowMs) : 0;
      if (toEnd > 0 && toEnd <= S.endRemind * 60) r.end = { prayer: cur, time: end };
    }
    return r;
  }
  // A reminder that began less than this before the page started or came back is still the page's to give: the
  // service, which fires a few seconds late, may have left it to the page (it thought Afnon was on Home).
  var ARM_GRACE_MS = 30000;
  function watchArm(nowMs) {
    var r = due(nowMs), d = watch.day;
    if (r.call >= 0) watch.called = r.call + ':' + r.at;
    if (r.announce >= 0 && nowMs - r.at > ARM_GRACE_MS) watch.announced = r.announce + ':' + r.at;
    if (r.remind && nowMs - (d.nextTime - S.remind * 60000) > ARM_GRACE_MS) watch.reminded = d.nextIndex + ':' + d.nextTime;
    if (r.end && nowMs - (r.end.time - S.endRemind * 60000) > ARM_GRACE_MS) watch.ended = r.end.prayer + ':' + r.end.time;
  }
  /**
   * After a settings change: a reminder that is not due with the new minutes may come again (5 → 10 → 5). A prayer whose time has
   * just gone by with them is neither called nor said because of it: its adhan has been heard, or was just switched off.
   */
  function watchRearm(nowMs) {
    var r = due(nowMs);
    if (!r.remind) watch.reminded = '';
    if (!r.end) watch.ended = '';
    if (r.announce < 0) watch.announced = '';
    if (nowMs - r.at < 2000) return;   // this very moment's: still to come
    if (r.call >= 0) watch.called = r.call + ':' + r.at;
    if (r.announce >= 0) watch.announced = r.announce + ':' + r.at;
  }
  function watchTick(nowMs) {
    var r = due(nowMs), d = watch.day, key;
    if (r.call >= 0) {
      key = r.call + ':' + r.at;
      if (key !== watch.called) {
        // The service's own event for it comes a few seconds later: over the app the viewer may have gone to by then.
        luna(SVC + 'called', { key: key });
        openCall(r.call, r.at, {});
      }
      return;
    }
    if (r.announce >= 0) {
      key = r.announce + ':' + r.at;
      if (key !== watch.announced) { watch.announced = key; speak('now_', r.announce, d.friday); }
    }
    // While the screen is off or dim the reminder waits (AfnonDream.running), as on Android.
    if (r.remind && !dream.on && !offv.on) {
      key = d.nextIndex + ':' + d.nextTime;
      if (key !== watch.reminded) {
        watch.reminded = key;
        // Under an open list the card would take its keys: it comes when the list closes.
        if (screen === home) { if (ch.on) watch.card = key; else showReminder(); }
        if (S.remindVoice) speak('before_', d.nextIndex, d.friday);
      }
    }
    if (watch.card && !ch.on) {
      if (r.remind && screen === home && watch.card === d.nextIndex + ':' + d.nextTime) showReminder();
      watch.card = '';
    }
    // After any line that is playing (the next prayer's reminder often comes at the same moment).
    if (r.end && !dream.on && !offv.on && !Sound.kind) {
      key = r.end.prayer + ':' + r.end.time;
      if (key !== watch.ended) { watch.ended = key; speak('end_', r.end.prayer, d.friday); }
    }
    fastTick(nowMs);
  }

  // ---------------------------------------------------------------- the panel, screen off and the dim screen

  function localGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function localSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* this session only */ } }

  /**
   * The TV's panel, off while the radio plays. A Developer Mode app is denied com.webos.service.tvpower, so this
   * goes through the TV's own remote-control connection (js/ssap.js, loaded the first time it is needed), which
   * the TV asks the viewer to allow once. Until it is allowed (or if it is declined) the screen is just black,
   * as on Android where TCL's Audio Only is missing. want: what the screen should be; off: what it is.
   */
  var Panel = { want: false, off: false, busy: false, explicit: false };
  var PANEL_URI = 'ssap://com.webos.service.tvpower/power/', PANEL_KEY = 'afnon-panel';
  var ssapWaiting = null;

  function withSsap(cb) {
    if (window.AfnonSsap) return cb(window.AfnonSsap);
    if (ssapWaiting) return ssapWaiting.push(cb);
    ssapWaiting = [cb];
    var s = document.createElement('script');
    s.src = 'js/ssap.js';
    s.onload = s.onerror = function () {
      var list = ssapWaiting;
      ssapWaiting = null;
      for (var i = 0; i < list.length; i++) list[i](window.AfnonSsap || null);
    };
    document.head.appendChild(s);
  }

  /** explicit: the Screen off button, which may show the TV's Allow prompt again after a No. */
  function panel(want, explicit) {
    Panel.want = want;
    if (want) Panel.asked = Date.now();
    if (want && explicit) Panel.explicit = true;
    panelSync();
  }
  function panelSync() {
    if (Panel.busy || Panel.want === Panel.off) return;
    // PANEL_KEY: null (never asked), 'asked' (the prompt went unanswered), 'declined' or 'ok' (allowed). The TV's
    // prompt comes up by itself once at most; after that only the Screen off button brings it back.
    var off = Panel.want, st = localGet(PANEL_KEY);
    var canPrompt = Panel.explicit || st == null;
    if (off && st !== 'ok' && !canPrompt && Panel.luna === false) return;
    if (!TV) { Panel.off = off; return; }
    Panel.busy = true;
    // The page's own luna first, once per session: the service is denied it, the page may not be.
    if (Panel.luna !== false) {
      return luna('luna://com.webos.service.tvpower/power/' + (off ? 'turnOffScreen' : 'turnOnScreen'), { standbyMode: 'active' }, function (r) {
        note('panel ' + (off ? 'off' : 'on') + ' (luna) -> ' + JSON.stringify(r).slice(0, 160));
        Panel.busy = false;
        if (r.returnValue) { Panel.luna = true; Panel.off = off; }
        else Panel.luna = false;
        panelSync();
      });
    }
    if (off && st !== 'ok' && !canPrompt) { Panel.busy = false; Panel.want = false; return; }
    withSsap(function (ssap) {
      if (!ssap) { Panel.busy = false; return; }
      ssap.request(PANEL_URI + (off ? 'turnOffScreen' : 'turnOnScreen'), { standbyMode: 'active' }, {
        allowPrompt: off && canPrompt,
        onPrompt: function () {
          note('panel: the TV asks to allow Afnon');
          if (localGet(PANEL_KEY) !== 'ok') localSet(PANEL_KEY, 'asked');
          showAsk(true);
        }
      }, function (r) {
        var ok = r.returnValue !== false;
        Panel.busy = false;
        if (off) Panel.explicit = false;
        showAsk(false);
        note('panel ' + (off ? 'off' : 'on') + ' -> ' + JSON.stringify(r).slice(0, 160));
        if (ok) {
          Panel.off = off;
          Panel.at = Date.now();
          localSet(PANEL_KEY, 'ok');
          // The TV turns the panel back on by itself for a remote key, which Afnon may never see: its power
          // state says so, and then the screen comes back here too.
          if (off && !Panel.watching) {
            Panel.watching = true;
            ssap.subscribe('ssap://com.webos.service.tvpower/power/getPowerState', { subscribe: true }, function (p) {
              if (p.returnValue === false) { Panel.watching = false; return; }
              if (p.state) note('panel state ' + p.state);
              if (p.state === 'Active' && Panel.off && !Panel.busy && Date.now() - Panel.at > 3000) {
                Panel.off = false;
                Panel.want = false;
                wake();
                setTimeout(function () { if (!Panel.off && !Panel.busy) ssap.close(); }, 0);
              }
            });
          }
        } else if (off) {
          // Not allowed: the in-app black screen stays instead.
          if (/cancel|reject|denied|declin/i.test(r.errorText || '')) localSet(PANEL_KEY, 'declined');
          Panel.want = false;
        } else Panel.off = false; // the key that came back has woken it anyway
        if (Panel.want !== Panel.off && (ok || !off)) return panelSync();
        // The socket is only kept while the panel is off, for a quick way back.
        if (!Panel.off && window.AfnonSsap) window.AfnonSsap.close();
      });
    });
  }

  /** The line asking to choose Allow, while the TV shows its prompt; the black screen's note stays up for it. */
  function showAsk(on) {
    if (offv.ask) offv.ask.style.display = on ? '' : 'none';
    if (dream.ask) dream.ask.style.display = on ? '' : 'none';
    if (offv.on) fadeOffNote(on ? 0 : 6000);
  }

  /** Any key, the call, the radio stopping or Afnon going behind another app: the screen and panel come back. */
  function wake() {
    lastInput = Date.now();
    var was = offv.on || dream.on;
    if (offv.on) hideOff();
    if (dream.on) hideDream();
    if (was) { tellService(); settle(); setTimeout(function () { tick(true); }, 0); }
    return was;
  }

  // Screen off (ScreenOffActivity): black, the bars and the station with "press any key", fading after 6 s.
  var offv = { on: false };
  function buildOff() {
    var v = offv.el = el('div', 'veil', stage);
    var c = offv.col = el('div', 'offcol', v);
    offv.bars = bars(c, 5, 56, 48);
    offv.note = el('div', 'offnote', c);
    offv.ask = el('div', 'offnote ask', c, t.allowPanel());
    offv.ask.style.display = 'none';
  }
  function screenOff(explicit) {
    if (dream.on) hideDream();
    if (!Radio.wanted) radioStart();
    if (!offv.el) buildOff();
    setText(offv.note, t.station(station()) + '\n' + t.screenOffNote());
    offv.el.classList.add('on');
    stage.classList.add('veiled');
    offv.on = true;
    fadeOffNote(6000);
    tellService();
    note('screen off (' + (explicit ? 'button' : 'auto') + ')');
    panel(true, explicit);
  }
  /** Shows the note and bars, and fades them after ms (0: they stay). */
  function fadeOffNote(ms) {
    clearTimeout(offv.timer);
    offv.col.style.opacity = '';
    setBarsLive(offv.bars, true);
    if (!ms) return;
    offv.timer = setTimeout(function () {
      offv.col.style.opacity = '0';
      offv.timer = setTimeout(function () { setBarsLive(offv.bars, false); }, 1600);
    }, ms);
  }
  function hideOff() {
    offv.on = false;
    clearTimeout(offv.timer);
    offv.el.classList.remove('on');
    stage.classList.remove('veiled');
    setBarsLive(offv.bars, false);
    panel(false);
  }

  /**
   * The dim screen (AfnonDream), in Afnon itself: after IDLE_MS without a key while the radio plays (or Live, without its picture), and in place
   * of LG's own screensaver whenever the TV is about to show it over Afnon (declined below): black with a dim
   * arch outline, the clock, the date and the next prayer. The group moves every 60 s with an 800 ms fade. After Settings → Radio → Screen off while listening (at once by default) the
   * panel goes off too. Any key comes back.
   */
  // The group is drawn at 440×640 and shown 1.2× larger (Afnon's screensaver, 2026-11-24): DREAM_W/H are its size on
  // screen, for drifting inside the edges.
  var IDLE_MS = 5 * 60000, DRIFT_MS = 60000, FADE_MS = 800, DREAM_SCALE = 1.2, DREAM_W = 440 * 1.2, DREAM_H = 640 * 1.2;
  var lastInput = Date.now();
  var dream = { on: false, start: 0, lastDrift: 0, minute: -1, dark: false, day: null };

  function buildDream() {
    var v = dream.el = el('div', 'veil', stage);
    var g = dream.group = el('div', 'dgroup', v);
    var s = svgEl('svg', { width: DREAM_W, height: DREAM_H, 'class': 'dline' }, g);
    svgEl('path', { d: 'M2 580L2 230C2 120 100 52 220 2C340 52 438 120 438 230L438 580' }, s);
    var c = el('div', 'dcol', g);
    dream.clock = timeEl(c, 'dclock disp num tnum');
    dream.date = el('div', 'ddate', c);
    el('div', 'drule', c);
    dream.next = el('div', 'dnext', c);
    dream.left = el('div', 'dleft', c);
    var r = dream.radio = el('div', 'drow', c);
    dream.bars = bars(r, 3, 22, 20);
    dream.rtext = el('div', 'dradio', r);
    // The evening before a fast until its Fajr, as Afnon's screensaver: the fast's icon and «غدًا: يوم عرفة», then
    // «السحور حتى …» under it (one line won't fit the arch).
    dream.fast = el('div', 'dfast', c);
    var fr = el('div', 'dfrow', dream.fast);
    dream.ficon = fr.appendChild(icon('moon', 24, 1.6));
    dream.fname = el('span', null, fr);
    dream.fsuhoor = el('div', 'dsuhoor', dream.fast);
    dream.ask = el('div', 'dleft', c, t.allowPanel());
    dream.ask.style.display = 'none';
    // The verses' group: the basmala, the verse, its translation in English, its reference, then the line with the
    // time and the coming fast.
    var q = dream.vgroup = el('div', 'vgroup', v);
    dream.basmala = el('div', 'vquran vbas', q);
    dream.arabic = el('div', 'vquran', q);
    dream.trans = el('div', 'vtrans', q);
    dream.ref = el('div', 'vref', q);
    dream.foot = el('div', 'vfoot', q);
    el('div', 'drule', dream.foot);
    dream.line = el('div', 'vline', dream.foot);
    dream.vfast = el('div', 'vfast', dream.foot);
  }

  // ---- the Quran's verses on the dim screen (Afnon's AfnonDream and Mushaf; js/mushaf.js)

  /** The widest a verse gets, and the tallest: the safe area's height. Longer verses take smaller steps to fit. */
  var VERSE_W = 1480, VERSE_H = 1080 - 2 * 56;
  /** The verse of the day moves about, so it leaves at least this much of the height free, if its text can. */
  var DAILY_ROOM = 160;
  /** Arabic and translation sizes, largest first; the longest ayah (2:282) needs the last. */
  var V_ARABIC = [76, 68, 60, 54, 48, 43, 39, 35, 31], V_ENGLISH = [34, 32, 30, 28, 26, 25, 24, 22, 20];

  /** Reads the text, then shows the first verse; without it (missing or not whole) the next prayer, as before. */
  function versesUp() {
    var mine = dream.session, texts = [null, null], left = 2;
    function got(i, s) {
      texts[i] = s;
      if (--left || mine !== dream.session) return;
      dream.mushaf = Mushaf.make(texts[0], texts[1]);
      if (!dream.mushaf) {
        note('the Quran text could not be read: the next prayer instead');
        dream.verses = false;
        dreamParts();
        dream.minute = -1;
        return renderDream(Date.now());
      }
      showVerse();
    }
    liveGet('quran/quran-simple.txt', function (s) { got(0, s); }, true);
    if (t.ar) got(1, null);
    else liveGet('quran/en.sahih.txt', function (s) { got(1, s); }, true);
  }
  /** Which of the two groups shows; the radio's line and the TV's question go with it. */
  function dreamParts() {
    dream.group.style.display = dream.verses ? 'none' : '';
    dream.vgroup.style.display = dream.verses ? '' : 'none';
    if (dream.verses) { dream.vgroup.appendChild(dream.radio); dream.vgroup.appendChild(dream.ask); }
    else { dream.fast.parentNode.insertBefore(dream.radio, dream.fast); dream.fast.parentNode.appendChild(dream.ask); }
    dream.foot.style.display = S.saverTime ? '' : 'none';
  }
  /**
   * Quranic text as it is set, never changed: Tanzil writes each pause mark after a space, where Amiri hangs it far
   * above the line, into the words over it. Lowered to the letters' height, a little smaller, and never at the start
   * of a line (nor the sajdah sign).
   */
  function setQuran(e, s) {
    e.textContent = '';
    s.split(/( [\u06D6-\u06DC\u06E9])/).forEach(function (part) {
      if (!/^ [\u06D6-\u06DC\u06E9]$/.test(part)) return part && e.appendChild(document.createTextNode(part));
      part = '\u00A0' + part.charAt(1);
      if (part.charAt(1) === '\u06E9') e.appendChild(document.createTextNode(part));
      else el('span', 'pm', e, part);
    });
  }
  /** Lines of even length, so no word is left alone on the last: the narrowest width that keeps the height. */
  function balance(e) {
    e.style.width = '';
    var h = e.offsetHeight, hi = e.offsetWidth, lo = Math.floor(hi / 2);
    if (!h) return;
    while (hi - lo > 8) {
      var mid = (hi + lo) >> 1;
      e.style.width = mid + 'px';
      if (e.offsetHeight > h || e.scrollWidth > mid + 1) lo = mid; else hi = mid;
    }
    e.style.width = hi + 'px';
  }
  function words(s) { return s ? s.trim().split(/\s+/).length : 0; }
  /** The verse now, as large as fits, in a spot of its own, for as long as it takes to read (20 s to 2 min). */
  function showVerse() {
    var daily = S.saver === 'day', w = clock.wall(Date.now() + home.shift);
    if (!dream.at) dream.at = savedVerse();
    if (daily) dream.at = dream.mushaf.ofDay(Math.floor(Date.UTC(w.getUTCFullYear(), w.getUTCMonth(), w.getUTCDate()) / DAY_MS));
    var v = dream.mushaf.get(dream.at[0], dream.at[1]), g = dream.vgroup;
    dream.at = [v.surah, v.ayah];
    setQuran(dream.basmala, v.basmala);
    dream.basmala.style.display = v.basmala ? '' : 'none';
    setQuran(dream.arabic, v.arabic);
    setText(dream.trans, v.translation);
    dream.trans.style.display = v.translation ? '' : 'none';
    setText(dream.ref, refOf(dream.at));
    dream.basmala.style.width = dream.arabic.style.width = dream.trans.style.width = '';
    for (var i = 0; i < V_ARABIC.length; i++) {
      dream.arabic.style.fontSize = V_ARABIC[i] + 'px';
      dream.basmala.style.fontSize = Math.round(V_ARABIC[i] * 0.55) + 'px';
      dream.trans.style.fontSize = V_ENGLISH[i] + 'px';
      if (g.offsetHeight <= VERSE_H - (daily ? DAILY_ROOM : 0)) break;
    }
    balance(dream.arabic);
    balance(dream.trans);
    placeVerse();
    var read = 6000 + 500 * words(v.arabic) + 350 * words(v.translation);
    dream.verseFor = daily ? DRIFT_MS : Math.max(20000, Math.min(120000, read));
    dream.verseAt = Date.now();
    g.style.opacity = '1';
  }
  /** Anywhere inside the safe area (96 inline, 56 block), as far as the verse's size leaves room. */
  function placeVerse() {
    var g = dream.vgroup, x = 96 + Math.random() * Math.max(0, 1920 - 2 * 96 - g.offsetWidth);
    g.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(56 + Math.random() * Math.max(0, VERSE_H - g.offsetHeight)) + 'px)';
  }
  /** Fades the verse out, and the next one in at another spot (the verse of the day: the same one, until tomorrow). */
  function nextVerse() {
    var mine = dream.session;
    dream.verseAt = 0;
    dream.vgroup.style.opacity = '0';
    clearTimeout(dream.fade);
    dream.fade = setTimeout(function () {
      if (mine !== dream.session) return;
      if (S.saver !== 'day') dream.at = dream.mushaf.next(dream.at[0], dream.at[1], S.saver === 'revelation');
      showVerse();
      // Kept for the next time every few verses, not at each: the TV's flash is written for it.
      if (++dream.turned % 10 === 0) saveVerse(dream.at[0], dream.at[1]);
    }, FADE_MS);
  }
  function placeDream(x, y) {
    dream.group.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px) scale(' + DREAM_SCALE + ')';
  }
  function showDream() {
    if (dream.on) return;
    if (!dream.el) buildDream();
    dream.on = true;
    dream.start = dream.lastDrift = Date.now();
    dream.minute = -1;
    dream.dark = false;
    dream.lg = false;
    dream.group.style.visibility = dream.vgroup.style.visibility = '';
    dream.group.style.opacity = '';
    dream.session = (dream.session || 0) + 1;
    dream.verses = S.saver !== 'prayer';
    dream.at = null;
    dream.verseAt = dream.turned = 0;
    dream.vgroup.style.opacity = '0';
    dreamParts();
    // The design's own spot first; drifting starts a minute later.
    placeDream(1140, 200);
    dream.el.classList.add('on');
    if (dream.verses) versesUp();
    stage.classList.add('veiled');
    tellService();
    note('dim screen on');
    renderDream(Date.now());
  }
  function hideDream() {
    dream.on = false;
    clearTimeout(dream.fade);
    // The verses carry on from here next time; their text is dropped (1.4 MB).
    if (dream.verses && dream.mushaf && dream.at) saveVerse(dream.at[0], dream.at[1]);
    dream.session++;
    dream.mushaf = null;
    dream.el.classList.remove('on');
    stage.classList.remove('veiled');
    setBarsLive(dream.bars, false);
    if (dream.dark) { dream.dark = false; panel(false); }
  }
  function drift() {
    dream.lastDrift = Date.now();
    var x = 96 + Math.random() * (1920 - 2 * 96 - DREAM_W), y = 56 + Math.random() * (1080 - 2 * 56 - DREAM_H);
    dream.group.style.opacity = '0';
    clearTimeout(dream.fade);
    dream.fade = setTimeout(function () { placeDream(x, y); dream.group.style.opacity = ''; }, FADE_MS);
  }
  function renderDream(nowMs) {
    // at=<ISO time> (a test) moves the dim screen's clock with Home's; how long it has been on, and drifting, keep
    // real time (with the moved clock it drifted every second).
    var realMs = nowMs;
    nowMs += home.shift;
    var minute = Math.floor(nowMs / 60000), d = dream.day, wrong = !Time.valid;
    // No prayer times from a clock that isn't set: what is wrong instead (AfnonDream.showWrongClock).
    if (wrong !== !!dream.wrong) {
      dream.wrong = wrong;
      dream.minute = -1;
      dream.clock.style.display = dream.date.style.display = wrong ? 'none' : '';
      dream.group.classList.toggle('wrong', wrong);
    }
    if (wrong) {
      dream.fast.style.display = 'none';
      setText(dream.next, t.clockWrongTitle());
      setText(dream.left, t.clockWrongBody());
      setText(dream.line, t.clockWrongTitle());
      setText(dream.vfast, '');
      return renderDreamRadio(realMs);
    }
    var arrived = d && Text.secondsUntil(d.nextTime, nowMs) === 0;
    if (!d || arrived || minute !== dream.minute) {
      dream.minute = minute;
      d = dream.day = dayAt(arrived ? nowMs + 1000 : nowMs);
      setTime(dream.clock, nowMs);
      // The widest times (10:00 م, 10:49 PM) don't fit the arch at full size: as large as its column holds, 96px at least.
      dream.clock.style.fontSize = '';
      var wide = dream.clock.offsetWidth;
      if (wide > 400) dream.clock.style.fontSize = Math.max(96, Math.floor(128 * 400 / wide)) + 'px';
      setText(dream.date, t.d(t.weekdays()[d.weekday] + t.sep() + d.hijriDay + ' ' + t.hijriMonths()[d.hijriMonth]));
      setText(dream.next, names(d)[d.nextIndex] + ' ' + clockText(d.nextTime));
      // The evening before a fast until its Fajr: its name and suhoor's end.
      var fast = fastUpcoming(d, nowMs);
      setText(dream.fname, fast ? t.fastHome(fast.kind, fast.day, fastDay(d, fast), fast.tomorrow) : '');
      if (fast) {
        setIcon(dream.ficon, FAST_ICONS[fast.kind]);
        // Inside the arch's sides, beside its icon, on one line.
        fit(dream.fname, 22, 17, 440 - 2 * 20 - 34, '400 Xpx Alexandria');
      }
      setText(dream.fsuhoor, fast ? t.suhoorEnds(clockText(d.suhoorEnd)) : '');
      dream.fast.style.display = fast ? '' : 'none';
      dream.fast.parentNode.classList.toggle('fast', !!fast);
      setText(dream.vfast, fast ? dream.fname._t + t.sep() + dream.fsuhoor._t : '');
      dream.vfast.style.display = fast ? '' : 'none';
      var toNext = Text.secondsUntil(d.nextTime, nowMs);
      setText(dream.line, clockText(nowMs) + t.sep() + dream.next._t + (t.ar ? ' ' : ', ') +
        t.inMinutes(Math.ceil(toNext / 60), Text.duration(Math.ceil(toNext / 60) * 60, false)));
    }
    var secs = Text.secondsUntil(d.nextTime, nowMs);
    setText(dream.left, t.inMinutes(Math.floor((secs + 59) / 60), Text.durationUp(secs)));
    renderDreamRadio(realMs);
  }
  /** The radio's line, the panel off with it, and the move to another spot or verse. */
  function renderDreamRadio(realMs) {
    // Live's sound goes on under the dim screen as the radio's does (its picture keeps the dim screen away).
    var live = liveHeard(), on = Radio.wanted || live >= 0;
    dream.radio.style.display = on ? '' : 'none';
    if (on) setText(dream.rtext, live >= 0 ? t.live() + t.sep() + t.livePlaces()[live] : t.station(station()) + t.sep() + t.radioStatus(Radio.state));
    var minutes = S.radioDark;
    var due = on && minutes >= 0 && realMs - dream.start >= minutes * 60000;
    if (due !== dream.dark) {
      dream.dark = due;
      dream.group.style.visibility = dream.vgroup.style.visibility = due ? 'hidden' : '';
      // The verse keeps the reading time it had left: the dark doesn't count, so no verse goes by unseen.
      if (due) dream.darkAt = realMs;
      else if (dream.verseAt) dream.verseAt += realMs - Math.max(dream.darkAt, dream.verseAt);
      panel(due, false);
    }
    setBarsLive(dream.bars, on && !due && (live >= 0 || Radio.state === Radio.PLAYING));
    if (dream.verses) {
      if (!due && dream.verseAt && realMs - dream.verseAt >= dream.verseFor) nextVerse();
    } else if (!due && realMs - dream.lastDrift >= DRIFT_MS) drift();
  }

  // Radio off ends the black screen (ScreenOffActivity finishes), and the dim screen it brought.
  Radio.listeners.push(function () { if (!Radio.wanted && (offv.on || dream.on && !dream.lg)) wake(); });

  // ---------------------------------------------------------------- the clock

  /**
   * Whether the TV's clock is set. After a power cut the TV starts with a wrong date (1 January) until LG's time
   * server answers, sometimes minutes later, and the launcher opens before that: it showed the wrong next prayer
   * (Fajr) until its next once-a-minute look. Now, while the clock isn't set (getSystemTime's timeValid), Home
   * says so instead of times and nothing is called or spoken; the moment it is set, or jumps, everything is
   * worked out again and the service is told, so it reschedules the adhan.
   */
  var Time = { valid: true, lastTick: 0, badSince: 0, bridges: [] };
  function lunaSubscribe(uri, params, cb) {
    if (!TV) return;
    var b = new PalmServiceBridge();
    Time.bridges.push(b);   // kept, or the subscription would end with it
    b.onservicecallback = function (m) { try { cb(JSON.parse(m)); } catch (e) { /* not JSON */ } };
    b.call(uri, JSON.stringify(params));
  }
  lunaSubscribe('luna://com.palm.systemservice/time/getSystemTime', { subscribe: true }, function (r) {
    if (r.timeValid === undefined) return;
    var valid = r.timeValid !== false;
    if (valid === Time.valid) return;
    Time.valid = valid;
    note('clock ' + (valid ? 'set: ' + new Date().toISOString() : 'not set yet'));
    clockChanged();
  });
  /** The clock was set or jumped: the day, the watch and the service's schedule from the new time. */
  function clockChanged() {
    home.lastMinute = -1;
    home.day = null;
    watch.day = null;
    day.lastMinute = -1;
    watchArm(Date.now());
    if (Time.valid) configureService(500);
    tick(true);
  }

  /**
   * LG's own screensaver: the TV asks its listeners first (registerScreenSaverRequest, group tv.management) and
   * takes "no" within a few seconds, or shows it. While Afnon is in front the answer is no and the dim screen comes
   * instead, radio or not; behind another app LG's comes as before. Seen on the TV 2026-11-18: no answer in time
   * and LG's screensaver came over Home. Each start registers under its own name: the page closed by an update
   * stays registered for a while, and LG refused the same name again («The client is already registered»,
   * 2026-11-18). Any other refusal is logged and asked again 30 s later.
   */
  function screensaverWatch(tries) {
    var name = APP_ID + '.' + Date.now();
    lunaSubscribe('luna://com.webos.service.tvpower/power/registerScreenSaverRequest',
      { subscribe: true, clientName: name }, function (r) { screensaverAsked(r, tries, name); });
  }
  screensaverWatch(0);
  function screensaverAsked(r, tries, name) {
    if (r.returnValue === false) {
      note('LG screensaver watch refused: ' + (r.errorText || r.errorCode));
      if (tries < 20) setTimeout(function () { screensaverWatch(tries + 1); }, 30000);
      return;
    }
    if (r.subscribed) note('LG screensaver watch on');
    if (!r.timestamp) return;
    var mine = !document.hidden;
    luna('luna://com.webos.service.tvpower/power/responseScreenSaverRequest',
      { clientName: name, ack: !mine, timestamp: r.timestamp });
    if (!mine) return;
    note('LG screensaver declined');
    // Not over the live video: someone is watching it.
    if (liveShown()) return;
    if (!dream.on && !offv.on && screen !== now) { showDream(); dream.lg = true; }
  }

  var tickTimer = 0, toldMinute = -1;
  function tick(force) {
    clearTimeout(tickTimer);
    if (document.hidden) { Time.lastTick = 0; return; }
    // The next second is set before anything is drawn: an error below costs that second, not the clock and the adhan.
    tickTimer = setTimeout(tick, 1000 - (Date.now() % 1000) + 5);
    var nowMs = Date.now();
    // A jump of more than a minute between seconds: the clock was set (or changed by hand).
    if (Time.lastTick && Math.abs(nowMs - Time.lastTick - 1000) > 60000) {
      note('clock jumped ' + Math.round((nowMs - Time.lastTick) / 1000) + ' s');
      Time.lastTick = nowMs;
      return clockChanged();
    }
    Time.lastTick = nowMs;
    streamWatch();
    // Until the clock is set: no times on Home, nothing called or spoken.
    home.el && home.el.classList.toggle('notime', !Time.valid);
    if (!Time.valid) {
      if (screen === home && home.arch) {
        // A minute on, it isn't coming by itself soon: what is paused, and the way to set it by hand.
        if (!Time.badSince) Time.badSince = nowMs;
        var stuck = Math.abs(nowMs - Time.badSince) > 60000;
        setText(home.arch.label, stuck ? t.clockWrongTitle() : t.settingTime());
        setText(home.arch.name, '');
        setText(home.arch.count, '');
        setText(home.arch.sub, stuck ? t.clockWrongBody() : '');
        // Its button is the TV's settings from the first second: Today's prayers would be worked out from the wrong clock.
        if (!home.setClock) {
          home.setClock = true;
          setText(home.footText, t.clockSet());
          if (cur === home.foot) cur._focus();
        }
        home.arch.sub2.style.display = 'none';
        home.lastMinute = -1;
      }
      if (dream.on) renderDream(nowMs);
      return;
    }
    if (Time.badSince) {
      Time.badSince = 0;
      home.setClock = false;
      if (home.footText) setText(home.footText, t.today());
      if (cur === home.foot) cur._focus();
    }
    if (Math.floor(nowMs / 60000) !== toldMinute) { toldMinute = Math.floor(nowMs / 60000); tellService(true); dailyUpdate(nowMs); }
    // Under the black or dim screen the screen beneath is left alone; it catches up when it shows again.
    if (dream.on) renderDream(nowMs);
    else if (offv.on) { /* nothing to draw */ }
    else if (screen === home) {
      renderHome(force === true);
      // The card outlived its prayer (the call took over, or the time passed).
      if (home.card && Text.secondsUntil(home.cardFor, nowMs) === 0) { dismissReminder(); settle(GONE_MS); }
    } else if (screen === day) renderDay(force === true);
    else if (screen === dt) renderDayTimes();
    else if (screen === allv) renderAll();
    if (!waiting) watchTick(nowMs);
    if (!dream.on && !offv.on && (Radio.wanted || liveHeard() >= 0 && !liveShown()) && screen !== now && nowMs - lastInput >= IDLE_MS) showDream();
  }

  // ---------------------------------------------------------------- keys

  document.addEventListener('keydown', function (e) {
    var k = e.keyCode;
    // Volume belongs to the TV, and 1536+ are the Magic Remote pointer's own events: neither counts as a key.
    if (k === 447 || k === 448 || k === 449 || k >= 1536) return;
    // Desktop preview: Escape and Backspace are Back.
    if (k === 27 || k === 8) k = KEY.BACK;
    lastInput = Date.now();
    // Any other key brings the screen back from off or dim, and does nothing else.
    if (offv.on || dream.on) { e.preventDefault(); wake(); return; }
    if (k !== KEY.LEFT && k !== KEY.RIGHT && k !== KEY.UP && k !== KEY.DOWN && k !== KEY.OK && k !== KEY.BACK) return;
    e.preventDefault();
    // Held keys repeat: OK and Back act once, so holding Back does not run back through every screen to Home.
    if ((k === KEY.OK || k === KEY.BACK) && e.repeat) return;
    // On an app in All apps, OK acts when it is let go: held for HOLD_MS it opens the arrange list instead.
    if (k === KEY.OK && screen === allv && !ch.on && cur && cur._app && cur.classList.contains('alltile')) {
      if (settling()) return;
      var x = cur;
      clearTimeout(hold.timer);
      hold.on = x;
      hold.timer = setTimeout(function () { if (hold.on !== x) return; hold.on = null; if (screen === allv && cur === x && !ch.on) arrange(x); }, HOLD_MS);
      return;
    }
    key(k);
  });
  var HOLD_MS = 700, hold = { on: null, timer: 0 };
  document.addEventListener('keyup', function (e) {
    if (e.keyCode !== KEY.OK || !hold.on) return;
    clearTimeout(hold.timer);
    var x = hold.on;
    hold.on = null;
    if (cur === x) key(KEY.OK);
  });

  // The pointer, when it really moves, counts as using Afnon (and wakes the screen).
  var mouseAt = null, restsAt = null;
  function near(e, at, px) { return !!at && Math.abs(e.screenX - at[0]) + Math.abs(e.screenY - at[1]) < px; }
  document.addEventListener('mousemove', function (e) {
    restsAt = [e.screenX, e.screenY];
    if (ch.on && ch.under && !near(e, ch.under, 24)) { ch.under = null; point(e.target); }
    if (mouseAt && Math.abs(e.screenX - mouseAt[0]) + Math.abs(e.screenY - mouseAt[1]) < 24) return;
    mouseAt = [e.screenX, e.screenY];
    lastInput = Date.now();
    if (screen !== now) usedAt = lastInput;
    // Not the black screen: it was turned off by hand, the hand that then puts the remote down. A key or a click ends it.
    if (dream.on) wake();
  });

  /** The last key or pointer outside the call to prayer: the TV is in use, so it stays on after the call. */
  var usedAt = 0;
  function key(k) {
    layOut();
    lastInput = Date.now();
    if (screen !== now) usedAt = lastInput;
    if (wake() || pauseFor || k === KEY.OK && settling()) return;
    if (ch.on) return chooserKey(k);
    if (screen === home) homeKey(k);
    else if (screen === day) dayKey(k);
    else if (screen === dt) dayTimesKey(k);
    else if (screen === set) settingsKey(k);
    else if (screen === now) nowKey(k);
    else if (screen === allv) allKey(k);
  }

  // The Magic Remote's pointer: hovering focuses, clicking is OK. Not when a list or a screen comes up under one at rest: that is
  // "over" to the browser too. A list waits until the pointer really moves (24px, ch.under), as a hand trembles: the adhan voices,
  // opened with a click, played the one that came under it.
  stage.addEventListener('mouseover', function (e) {
    clearTimeout(set.restTimer);
    if (!near(e, restsAt, 1) && !(ch.on && near(e, ch.under, 24))) point(e.target);
  });
  /** now: at once (a click, or the pointer has rested). */
  function point(x, now) {
    while (x && x !== stage && !(x.classList && x.classList.contains('t'))) x = x.parentNode;
    if (!x || x === stage || x === cur || pauseFor) return;
    // An open list has the pointer to itself (in Settings, and over the radio card, its rows could be neither lit nor clicked).
    if (ch.on) return x.parentNode === ch.list ? focus(x) : undefined;
    if (day.picker && day.picker.on) return;
    // With the radio card open, only its buttons; with the reminder or fasting card, only the card's (a tile under the
    // resting pointer took the focus, and OK opened it: LG's Photo & Video and its PIN); while a Settings row is
    // edited, nothing else.
    if (screen === home && home.rcOpen && home.cardBtns.indexOf(x) < 0) return;
    if (screen === home && home.card && !home.card.contains(x)) return;
    if (screen === set && (set.editing || set.view)) return;
    if (screen === set) {
      for (var s = 0; s < SECTIONS; s++) if (set.nav[s] === x) {
        // Another section opens once the pointer rests on it: on its way to a row it crosses several, and the last one opened.
        if (set.section !== s && !now) return void (set.restTimer = setTimeout(point, 200, x, true));
        if (set.section !== s) showSection(s);
        return focusNav();
      }
      var rows = set.rows[set.section];
      for (var i = 0; i < rows.length; i++) if (rows[i].el === x) return focusRow(i);
      return;
    }
    if (usable(x)) focus(x);
  }
  stage.addEventListener('click', function (e) {
    lastInput = Date.now();
    if (wake() || pauseFor || settling()) return;
    // Settings: − / + and a choice's segments act at once under the pointer.
    if (screen === set && !ch.on && pointerSetting(e.target)) return;
    // What's new has nothing that lights: a press in it is being in it.
    if (screen === set && !ch.on && set.section === NEWS_S && set.news.contains(e.target)) return focusNews();
    if (!ch.on && screen === dt && clickTab(e)) return;
    // What has nothing to point at takes a click anywhere as OK: the live video in full (its quality list), the day in detail
    // (its next look) and the room's direction.
    if (!ch.on && (screen === dt || day.picker && day.picker.on || screen === home && Live.full && !home.card)) return key(KEY.OK);
    // The stations' other group, by its name.
    if (ch.on && ch.side && e.target._side != null) return ch.side(e.target._side);
    // Elsewhere only what is under the pointer: a click on an empty place opened whatever had the focus. In a list that came up
    // under the pointer, the first click on a row that isn't lit only lights it.
    var lights = ch.on && ch.under && cur && !cur.contains(e.target);
    ch.under = null;
    clearTimeout(set.restTimer);
    point(e.target, true);
    if (!lights && cur && cur.contains(e.target)) key(KEY.OK);
  });
  // The Magic Remote's wheel turns what doesn't fit on one screen: a list, All apps, What's new.
  var wheelAt = 0;
  stage.addEventListener('wheel', function (e) {
    e.preventDefault();
    lastInput = Date.now();
    if (wake() || !e.deltaY || Date.now() - wheelAt < 100) return;
    wheelAt = Date.now();
    var d = e.deltaY > 0 ? 1 : -1;
    if (ch.on) chooserWheel(d, e.target);
    else if (screen === allv) allWheel(d);
    else if (screen === set && set.section === NEWS_S) set.news.scrollTop += d * 240;
  });

  // ---------------------------------------------------------------- leaving and coming back

  function toBackground() {
    luna(SVC + 'visible', { visible: false });
    if (PS.platformBack) PS.platformBack();
  }

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      // Leaving Afnon (Home, another app) ends the call, as NowActivity.onStop does, and stops the radio and any
      // preview: nothing of Afnon's keeps playing behind another app.
      // The dim screen goes too, or it would be what the Home key comes back to.
      wake();
      if (now.ctx) leaveCall();
      // An open list would be stale on the way back (the open apps), or hold the Home key's place.
      if (ch.on) closeChooser(null);
      // So would a choice left half made in Settings, and the next OK would save it.
      if (set.editing) stopEditing(false);
      if (set.view) { closeView(); focusRow(set.rowIndex); }
      stopPreview();
      radioStop();
      liveStop();
      sendWaiting();
    }
    tellService();
    if (!document.hidden) {
      // A call that brought Afnon to the front (leaving Afnon ends one): its pause counts from when it is seen.
      if (now.ctx) pauseKeys(now.play);
      // The service looked after anything that came due while Afnon was behind another app.
      watchArm(Date.now());
      // Back as the Home screen: Home itself, with the apps and the network as they are now.
      if (screen === allv && !ch.on) show('home');
      // Icons missing last time may have been copied since (a new app): try those again.
      if (Object.keys(Apps.badIcon).length) { Apps.badIcon = {}; Apps.key = ''; }
      loadApps();
      updateWifi();
      tick(true);
    }
  });

  /**
   * The Home key while Afnon is in front: the stand-in launches it again with no params (boot/90-afnon-launcher).
   * Home itself from any screen, with the dim screen, lists, full screen and a card opened there (an update's, a fast's from its
   * chip) closed; the call stays (it ends with its own buttons), as does a card that came by itself, until it is answered. The boot
   * script launches it the same way when the panel goes off, just after Screen off: that one must not turn the panel on again.
   */
  function goHome() {
    if (now.ctx) return;
    if ((offv.on || dream.on) && Panel.want && Date.now() - Panel.asked < 10000) return;
    wake();
    if (ch.on) closeChooser(null);
    day.fromSettings = false;
    if (screen !== home) show('home');
    closeRadioCard(false);
    liveFull(false);
    if (home.cardAsked) dismissReminder();
    if (!home.card) focus(home.foot);
  }

  /**
   * Tells the service whether Afnon is in front and on Home, where it shows the reminder card and says the
   * spoken lines itself (the service then leaves out its toast and voice). Sent on every change and once a
   * minute; the service trusts it for only a few minutes, so a page that died can't silence the reminders.
   */
  var told = '';
  function tellService(force) {
    // Under the black or dim screen the reminder waits, as Android's does for its screensaver: no toast either.
    var v = !document.hidden, h = v && (screen === home || dream.on || offv.on);
    var key = v + '|' + h;
    if (!force && key === told) return;
    told = key;
    luna(SVC + 'visible', { visible: v, home: h, app: APP_ID });
  }

  // ---------------------------------------------------------------- the service

  var configTimer = 0, configNow = null;
  /** What the service needs to schedule on its own, sent when Afnon opens and (debounced) when a setting changes. */
  function configureService(delay) {
    clearTimeout(configTimer);
    configNow = function () {
      configNow = null;
      luna(SVC + 'configure', {
        visible: !document.hidden,
        app: APP_ID,
        settings: {
          city: S.city, method: method(), madhab: S.madhab, adjust: S.adjust, bells: S.bells, adhan: S.adhan, remind: S.remind,
          endRemind: S.endRemind, fasts: S.fasts, hijri: S.hijri | 0,
          remindVoice: S.remindVoice, announce: S.announce, ar: t.ar, lang: t.lang, eastern: t.eastern, h24: h24, wake: S.wake
        },
        updates: { auto: S.updAuto, dev: S.updDev }
      }, function (r) {
        if (r.next) note('scheduled ' + r.next.kind + ' p' + r.next.prayer + ' at ' + new Date(r.next.at).toISOString() + (r.persist ? ' (persist)' : ''));
      });
    };
    configTimer = setTimeout(configNow, delay == null ? 1500 : delay);
  }
  /** A change that still waits goes to the service now: Afnon is going behind another app, where its timers may stop. */
  function sendWaiting() {
    clearTimeout(configTimer);
    if (configNow) configNow();
  }

  // ---------------------------------------------------------------- launch params and test hooks

  /**
   * Whether a call that the service asks for is one: its adhan is on here, the page hasn't called it already (and was left for another
   * app since), and it isn't long past. A TV may open its last app as it was opened then, hours later.
   */
  var CALL_LATE_MS = 5 * 60000;
  function callWanted(prayer, time) {
    return adhanIsOn(prayer) && now.lastKey !== prayer + ':' + time && Date.now() - time < CALL_LATE_MS;
  }

  /**
   * Launch params (luna-send … applicationManager/launch '{"id":"tv.afnon.launcher","params":{…}}', or the
   * address in a browser):
   *   call=<index> time=<ms>          (from the service) the call screen
   *   test=call|reminder|announce|voice  the service fires it through the Activity Manager after `seconds`
   *                                    (8 by default; prayer=<index>, clip=<name>, mtype=<type> optional;
   *                                    friday=1 with prayer=2 takes it as Jumu'ah)
   *   test=card                       Home's own reminder card at once (Android's test=reminder)
   *   test=friday|ramadan|now         Home's clock jumps to Friday 10:30, 15 Ramadan 16:30, or back
   *   at=<ISO time>                   Home's clock jumps to that moment
   *   test=radio                      the radio on or off;  station=<id> picks a station first
   *   test=screenoff                  Home's Screen off button (radio on, panel off through the TV's remote
   *                                   connection, or the black screen); any key comes back
   *   test=dream                      the dim screen now (radio on);  idle=<seconds> its idle time, this session
   *   test=lunaoff                    the service's luna turnOffScreen for 4 s (denied on this firmware)
   *   verse=<surah>:<ayah>            that verse on the dim screen (with test=dim and set=saver:mushaf)
   *   test=mem                        logs the page's memory
   *   test=clock                      the TV's clock not set, or set again
   *   test=update version=<x.y.z>     a newer version on offer, with the latest release's notes
   *   live=makkah|madinah|off         the live video on Home;  quality=<height> first;  full=1 full screen
   *   set=key:value,…                 changes saved settings (callClose:10, night:1, radioDark:15 …)
   *   locale=ar|en|system digits=eastern|western clock=12|24|system
   *   open=day|settings|apps|radio    opens a screen (radio: Home's radio card);  keys=down,ok,back,…  presses keys
   *                                   450 ms apart
   */
  function params(p, relaunch) {
    // Language, digits and clock were applied before anything was built; a relaunch starts the page again.
    if (relaunch && displayParams(p)) {
      return startAgain({ home: true });
    }
    if (p.station) {
      for (var i = 0; i < DATA.STATIONS.length; i++) if (DATA.STATIONS[i].id === p.station) radioSwitch(i);
    }
    if (+p.idle > 0) { IDLE_MS = +p.idle * 1000; lastInput = Date.now(); note('idle time ' + p.idle + ' s'); }
    if (p.set) applySettings(String(p.set));
    // The day in detail's look (0 half circle, 1 one prayer at a time, 2 day band), for tools/sweep.ps1.
    if (p.look != null && p.look !== '') S.dayShape = Math.max(0, Math.min(2, +p.look | 0));
    if (p.call != null && p.call !== '') {
      var prayer = +p.call, time = +p.time || Date.now(), hidden = relaunch && document.hidden;
      if (+p.test === 1 || callWanted(prayer, time)) {
        if (PS.activate) PS.activate();
        openCall(prayer, time, { cold: !relaunch, hidden: hidden, test: +p.test === 1, from: p.from || '' });
        return;
      }
      note('call p' + prayer + ' of ' + new Date(time).toISOString() + ' is not for now');
      // The launch itself has brought Afnon forward: back to what was on.
      if (p.from) launchApp(p.from); else if (hidden) toBackground();
      if (relaunch) return;
    }
    if (p.open === 'size') { set.section = DISPLAY_S; set.onNav = false; set.rowIndex = 0; show('settings'); openSize(); }
    else if (p.open === 'day') openDay();
    else if (p.open === 'daytimes') openDayTimes();
    else if (p.open === 'settings') openSettings();
    else if (p.open === 'apps') show('apps');
    else if (p.open === 'radio') { if (screen !== home) show('home'); openRadioCard(); }
    var kind = p.test;
    if (kind === 'reminder' || kind === 'call' || kind === 'announce' || kind === 'voice') {
      luna(SVC + 'test', { kind: kind, seconds: p.seconds == null ? 8 : +p.seconds, prayer: p.prayer == null ? null : +p.prayer, clip: p.clip, mtype: p.mtype, friday: !!+p.friday }, function (r) {
        note('test ' + kind + ' scheduled: ' + JSON.stringify(r).slice(0, 200));
      });
    } else if (kind === 'screenoff') {
      screenOff(true);
    } else if (kind === 'dream') {
      if (!Radio.wanted) radioStart();
      showDream();
    } else if (kind === 'card') {
      // Android's test=reminder: Home's own reminder card, now.
      if (screen !== home) show('home');
      showReminder();
    } else if (kind === 'fast') {
      // test=fast&fast=0..7 (Prayer's kinds): the fasting card with a sample date of that kind, now; &both on a
      // Monday (one fast, both intentions), &short as after its first card, &pinned as from Home's chip.
      if (screen !== home) show('home');
      var fk = (+p.fast | 0) % 8, sample = P.FAST_SAMPLE[fk];
      var fw = p.both || fk === P.MONDAY ? 1 : fk === P.THURSDAY ? 4 : 3;
      var tf = P.fastInfo(fk, { day: sample[0], month: sample[1], year: 1448 }, fw, 'test');
      tf.tomorrow = true;
      tf.suhoor = dayAt(Date.now()).suhoorEnd;
      showFast(tf, p.pinned ? 'pinned' : p.short ? 'short' : null);
    } else if (kind === 'friday' || kind === 'ramadan' || kind === 'now') shiftTo(kind);
    // at=<ISO time>: Home's clock jumps there (e.g. a winter night in London, for a 12-hour countdown).
    if (p.at && !isNaN(Date.parse(p.at))) {
      home.shift = Date.parse(p.at) - Date.now();
      home.day = null;
      // With open=, that screen at the moved clock (the day in detail follows it); otherwise Home.
      if (p.open) show(nameOf(screen));
      else if (screen !== home) show('home');
      tick(true);
    }
    // test=clock: the TV's clock not set for over a minute, or set again; test=update&version=9.9.9: a version on offer.
    if (kind === 'clock') { Time.valid = !Time.valid; Time.badSince = Time.valid ? Time.badSince : 1; clockChanged(); }
    if (kind === 'update') {
      latestRelease(function (r) { S.updOffer = String(p.version || (r && r.version) || ''); S.updNotes = r ? r.notes : ''; S.updLater = S.updSeen = ''; styleUpdate(); });
    }
    // test=dim: the dim screen now, without starting the radio (test=dream starts it); with at=, at that moment.
    if (kind === 'dim' && /^\d+:\d+$/.test(p.verse || '')) saveVerse(+p.verse.split(':')[0], +p.verse.split(':')[1]);
    if (kind === 'dim') showDream();
    else if (kind === 'radio') radioToggle();
    else if (kind === 'lunaoff') {
      // The service's own luna route, which this firmware denies to Developer Mode apps (kept to check again).
      luna(SVC + 'screenOff', {}, function (r) {
        note('service screenOff ' + JSON.stringify(r));
        setTimeout(function () { luna(SVC + 'screenOn', {}, function (q) { note('service screenOn ' + JSON.stringify(q)); }); }, 4000);
      });
    } else if (kind === 'mem') memNote('mem');
    if (p.live) {
      if (screen !== home) show('home');
      if (+p.quality > 0) { S.liveQuality = +p.quality; saveSettings(); }
      var which = ['makkah', 'madinah'].indexOf(String(p.live));
      if (which < 0) liveStop();
      else { liveStart(which); focus(home.lFull); if (+p.full) liveFull(true); }
    }
    if (p.keys) pressKeys(String(p.keys).split(','));
  }

  /**
   * Test only: set=key:value,… changes saved settings without the remote (numbers, true/false, 1/0 for a switch),
   * e.g. set=callClose:10,night:0. Only keys Afnon has; language, digits and clock have their own params.
   */
  function applySettings(list) {
    var done = [];
    list.split(',').forEach(function (kv) {
      var i = kv.indexOf(':'), k = kv.slice(0, i), v = kv.slice(i + 1);
      if (i < 0 || !(k in DEFAULTS) || k === 'locale' || k === 'digits' || k === 'clock' || typeof DEFAULTS[k] === 'object') return;
      var d = DEFAULTS[k];
      S[k] = typeof d === 'boolean' ? (v === '1' || v === 'true') : typeof d === 'number' ? +v : v;
      done.push(k + '=' + JSON.stringify(S[k]));
    });
    if (!done.length) return;
    if ('night' in S) setNight(S.night);
    changed(true);
    fillHomeApps();
    note('set ' + done.join(' '));
  }

  /** Test only: Home's clock jumps to the coming Friday 10:30 or to 15 Ramadan 16:30; "now" puts it back. */
  function shiftTo(kind) {
    var nowMs = Date.now(), target = nowMs;
    function at(dayStart, h, m) { return dayStart + (h * 60 + m) * 60000; }
    if (kind === 'friday') {
      for (var d = 0; d < 7; d++) {
        var s = clock.dayStart(nowMs, d);
        if (clock.wall(s + 43200000).getUTCDay() === 5) { target = at(s, 10, 30); break; }
      }
    } else if (kind === 'ramadan') {
      for (var k = 0; k < 400; k++) {
        var s2 = clock.dayStart(nowMs, k), w = clock.wall(s2 + 43200000);
        var h = hijriOf(w.getUTCFullYear(), w.getUTCMonth(), w.getUTCDate());
        if (h.month === 8 && h.day === 15) { target = at(s2, 16, 30); break; }
      }
    }
    home.shift = kind === 'now' ? 0 : target - nowMs;
    home.day = null;
    if (screen !== home) show('home');
    tick(true);
    note('shift ' + kind + ' -> ' + new Date(nowMs + home.shift).toISOString());
  }

  /** Home laid out and measured, once: when its fonts are in, or at once if a key or a launch comes before them. */
  function layOut() {
    if (!waiting) return;
    waiting = false;
    stage.style.display = '';
    if (!home.arch) return;
    fillHomeApps();
    home.cells.forEach(function (c) { fitTag(c.tag); });
    fitHome();
    // The countdown's place was measured in the fallback's digits.
    home.arch.head = null;
    setArchFocused(home.archFocused);
    // A card or a call that was due meanwhile.
    tick();
  }

  var NAMES = { left: KEY.LEFT, right: KEY.RIGHT, up: KEY.UP, down: KEY.DOWN, ok: KEY.OK, back: KEY.BACK };
  function describe(e) {
    if (!e) return '-';
    var s = (e.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 28);
    return (e.className.baseVal || e.className).replace(/\bt\b|\bf\b|\br\d\b/g, '').trim().split(' ')[0] + '[' + s + ']';
  }
  function pressKeys(list) {
    var out = [];
    function next(i) {
      if (i >= list.length) { note('keys: ' + out.join(' > ')); return; }
      var k = NAMES[list[i].trim()];
      if (k) key(k);
      out.push(list[i].trim() + '=' + nameOf(screen) + (ch.on ? '+chooser' : '') + (day.picker && day.picker.on ? '+picker' : '') + ':' + describe(cur));
      setTimeout(function () { next(i + 1); }, 450);
    }
    setTimeout(function () { next(0); }, 600);
  }

  /**
   * All apps, Today's prayers and Settings are built while Home rests, one at a time, so the first opening is as quick as
   * the next ones. Never while someone is using the remote, nor behind another app; the day in detail (a whole screen's
   * canvas) and the call still wait to be opened.
   */
  function prepare() {
    var next = ['apps', 'day', 'settings'].filter(function (n) { return !screens[n].built; })[0];
    Apps.early = [];
    if (!next) return;
    if (document.hidden || screen !== home || ch.on || home.card || Live.place >= 0 || Date.now() - lastInput < 2000) return void setTimeout(prepare, document.hidden ? 30000 : 2000);
    var s = screens[next];
    s.build();
    s.built = true;
    if (next === 'apps') fillAllApps();
    setTimeout(prepare, 500);
  }

  function memNote(why) {
    var m = window.performance && performance.memory;
    note(why + ': js heap ' + (m ? Math.round(m.usedJSHeapSize / 1048576) + '/' + Math.round(m.totalJSHeapSize / 1048576) + ' MB' : '?') +
      ', dom ' + document.getElementsByTagName('*').length + ' nodes, screen ' + nameOf(screen));
  }

  function launchParams() {
    try { return JSON.parse(PS.launchParams || '{}') || {}; } catch (e) { return {}; }
  }

  document.addEventListener('webOSRelaunch', function (e) {
    layOut();
    var p = ours((e && e.detail) || launchParams());
    if (!(p.call != null && p.call !== '') && PS.activate) PS.activate();
    if (!Object.keys(p).length) return goHome();
    params(p, true);
  });

  /**
   * The launch params that are the launcher's own: plain words and numbers. LG adds objects of its own when the TV
   * itself opens the launcher (its On Timer sent {"locale":{"country":…}}, which was saved as the language).
   */
  function ours(p) {
    var o = {};
    for (var k in p) if (p[k] === null || typeof p[k] !== 'object') o[k] = p[k];
    return o;
  }

  function displayParams(p) {
    if (LOCALES.indexOf(p.locale) < 0) delete p.locale;
    if (!(p.locale || p.digits || p.clock)) return false;
    if (p.locale) S.locale = p.locale;
    if (p.digits) S.digits = p.digits === 'auto' ? '' : p.digits;
    if (p.clock) S.clock = p.clock;
    saveSettings();
    return true;
  }

  // ---------------------------------------------------------------- start

  var first = ours(launchParams());
  var back = null;
  try { back = JSON.parse(sessionStorage.getItem('afnon-return') || 'null'); sessionStorage.removeItem('afnon-return'); } catch (e) { back = null; }
  if (!back) displayParams(first);
  derive();
  // The desktop preview scales the 1920×1080 stage to the window; the TV is 1920×1080 already.
  // shot=1: a 1920×1080 screenshot as the TV shows it, unscaled.
  if (!window.PalmSystem && !first.shot && window.innerWidth && window.innerWidth !== 1920) {
    var k = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
    stage.style.transform = 'scale(' + k + ')';
    // The page is narrower than 1920 here; in Arabic it would otherwise scroll to the right end.
    html.style.width = document.body.style.width = window.innerWidth + 'px';
    html.style.height = document.body.style.height = window.innerHeight + 'px';
  }

  // The first screen appears whole: the faces it uses load first (1.5 s at most; as the Home screen it opens at
  // every power-on, so it mustn't keep a blank screen longer), so no screen shows its shapes without its words.
  var revealed = false;
  function reveal() {
    if (revealed) return;
    revealed = true;
    layOut();
    stage.style.opacity = '';
    if (now.ctx) pauseKeys(now.play);
  }
  loadApps();
  // Until then Home, opened by itself, isn't laid out at all: it was laid out again for each font that came, and for each
  // size its times were tried at, before anyone saw it. Other starts (a call, a list, a test) measure as they open.
  waiting = !back && !Object.keys(first).length && !(FRESH && TV);
  if (waiting) stage.style.display = 'none';
  stage.style.opacity = '0';
  try {
    var faces = ['400 26px Alexandria', '500 26px Alexandria', '600 26px Alexandria', '400 32px Amiri',
      rtl ? '700 88px Amiri' : '400 88px Marcellus'];
    if (rtl && marcellusDigits()) faces.push('400 88px Marcellus');
    var parts = faces.map(function (f) { return document.fonts.load(f); });
    if (waiting && TV) parts.push(new Promise(function (ok) { listed = ok; }));
    Promise.all(parts).then(reveal, reveal);
  } catch (e) { reveal(); }
  setTimeout(reveal, 1500);

  // at= (a test) before the first screen is drawn, or it and the fasting card show the real day.
  if (first.at && !isNaN(Date.parse(first.at))) home.shift = Date.parse(first.at) - Date.now();
  watchArm(Date.now());
  if (back && back.home) show('home');
  else if (back) {
    // Back from a language or digits change: Settings again, where it was; the launch params were done.
    set.section = back.section | 0;
    set.onNav = false;
    set.rowIndex = back.row | 0;
    show('settings');
  } else {
    if (!(first.call != null && first.call !== '')) show('home');
    params(first, false);
  }
  if (!screen) show('home');
  if (back && back.radio) radioStart();
  else if (back && back.live >= 0) {
    // Its picture is on Home, which isn't built yet when Settings is back.
    if (!home.built) { home.build(); home.built = true; }
    liveStart(back.live);
    Live.folded = !!back.folded;
    styleLive();
  }
  // The very first start: the text size for this screen and seat, once (Back keeps it as designed).
  if (FRESH && TV && screen === home) {
    saveSettings();
    set.section = DISPLAY_S;
    set.onNav = false;
    set.rowIndex = 0;
    show('settings');
    openSize();
  }
  setTimeout(prepare, 4000);
  // From the engine starting the page to the first screen built (scripts parsed, fonts not yet necessarily).
  var timing = window.performance && performance.timing;
  var readyMs = Date.now() - (timing && timing.navigationStart ? timing.navigationStart : started);
  configureService(2500);
  var fontsMs = 0;
  if (window.document.fonts && document.fonts.ready) document.fonts.ready.then(function () { fontsMs = Date.now() - started; });
  setTimeout(function () {
    var zone = '';
    try { zone = new Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) { /* */ }
    memNote('first screen ' + readyMs + ' ms after the page started, fonts ' + (fontsMs || '?') + ' ms; zone ' + zone +
      ' ' + (-new Date().getTimezoneOffset()) + ' min, ' + (clock.useDevice ? 'the TV\'s' : 'the city\'s (' + city.zone + ')') + ' clock');
  }, 3000);
  window.afnon = { key: key, show: show, openCall: openCall, showReminder: showReminder, S: S, radio: Radio, time: Time,
    showDream: showDream, screenOff: screenOff, drift: drift, showFast: showFast };
})();
