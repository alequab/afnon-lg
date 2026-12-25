/*
 * Afnon LG: every interface string in Arabic and English, from the Android app's Text.java (verbatim), plus the
 * few the LG version needs (marked "LG"). Shared by the page (window.Text) and the service (require). ES5.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Text = factory();
})(this, function () {
  'use strict';

  /** lang: 'id' for Indonesian (ID below, English for what it leaves out); us: American spelling in English. */
  function Text(ar, eastern, lang, us) {
    this.ar = ar;
    /** Eastern Arabic digits (٠١٢٣). Its own setting; defaults to on in Arabic. */
    this.eastern = eastern;
    this.lang = ar ? 'ar' : lang === 'id' ? 'id' : 'en';
    this.us = !!us && this.lang === 'en';
    this.cityName = '';
    var k;
    if (this.lang === 'id') for (k in ID) this[k] = ID[k];
    if (this.us) US.forEach(function (name) { this[name] = american(T[name]); }, this);
  }
  var T = Text.prototype;

  T.d = function (s) {
    s = String(s);
    if (!this.eastern) return s;
    // "·" beside Eastern digits reads as a zero (٠); Arabic punctuation takes its own comma instead.
    s = s.split(' · ').join('، ');
    return s.replace(/[0-9]/g, function (c) { return String.fromCharCode(0x0660 + (c.charCodeAt(0) - 48)); });
  };

  /**
   * A °, + or − keeps its side of the number in an Arabic line («°135» otherwise), between left-to-right marks: Chromium
   * 68 turned the digits round inside the isolates Afnon uses.
   */
  T.signs = function (s) { return this.ar ? String(s).replace(/[°+−-]/g, '\u200e$&\u200e') : String(s); };

  /** ◀▶ point outward in an Arabic line too: without the marks the two change places there («▶◀»). */
  T.arrows = function (s) { return this.ar ? '\u200e' + s + '\u200e' : s; };

  /** The " · " between parts of a line; a comma where "·" would sit beside Eastern digits. */
  T.sep = function () { return this.d(' · '); };

  // The verse reference follows the digits setting like every other number (Text.java wrote it in Eastern digits).
  T.ref = function () { return this.d(this.ar ? 'النساء 103' : 'An-Nisa 4:103'); };
  T.nextPrayer = function () { return this.ar ? 'الصلاة القادمة' : 'NEXT PRAYER'; };
  T.today = function () { return this.ar ? 'مواقيت اليوم والقبلة' : 'Today & Qibla'; };
  T.settings = function () { return this.ar ? 'الإعدادات' : 'Settings'; };
  T.city = function () { return this.cityName; };
  T.ampm = function (am) { return this.ar ? (am ? 'ص' : 'م') : (am ? 'AM' : 'PM'); };
  T.adhanAt = function () { return this.ar ? 'الأذان' : 'Adhan at'; };
  T.nowTag = function () { return this.ar ? 'الآن' : 'NOW'; };
  T.nextTag = function () { return this.ar ? 'التالية' : 'NEXT'; };
  T.jumuahLabel = function () { return this.ar ? 'صلاة الجمعة' : "JUMU'AH"; };
  T.jumuah = function () { return this.ar ? 'الجمعة' : "Jumu'ah"; };
  T.kahf = function () { return this.ar ? 'سورة الكهف اليوم' : 'Surat Al-Kahf today'; };
  /** Beside something else on the arch's line (dayNote in app.js), which has no room for both in full in English. */
  T.kahfShort = function () { return this.ar ? 'سورة الكهف اليوم' : 'Al-Kahf today'; };
  T.iftarIn = function () { return this.ar ? 'الإفطار بعد' : 'IFTAR IN'; };
  T.iftar = function () { return this.ar ? 'الإفطار' : 'Iftar'; };
  T.iftarTag = function () { return this.ar ? 'الإفطار' : 'IFTAR'; };
  /** A Ramadan day, after its Fajr: the suhoor meant is tomorrow's. */
  T.suhoorTomorrow = function (time) { return this.d(this.ar ? 'سحور الغد حتى ' + time : "Tomorrow's suhoor ends " + time); };
  T.suhoorTag = function () { return this.ar ? 'الإمساك' : 'SUHOOR'; };
  // A voluntary fast tomorrow (Prayer.fastKind), said the evening before (Afnon's TCL build).
  T.fastLabel = function () { return this.ar ? 'تذكير بالصيام' : 'FASTING REMINDER'; };
  /** hijriDay is the fast's: the White Days are named first, second and last. */
  T.fastTitle = function (kind, hijriDay) {
    var ar = this.ar;
    switch (kind) {
      case 0:
        if (hijriDay === 13) return ar ? 'غدًا أول الأيام البيض' : 'First White Day tomorrow';
        if (hijriDay === 14) return ar ? 'غدًا ثاني الأيام البيض' : 'Second White Day tomorrow';
        return ar ? 'غدًا آخر الأيام البيض' : 'Last White Day tomorrow';
      case 1: return ar ? 'غدًا من أيام ذي الحجة' : 'Dhul-Hijjah fast tomorrow';
      case 2: return ar ? 'غدًا يوم عرفة' : 'Arafah fast tomorrow';
      case 3: return ar ? 'غدًا يوم تاسوعاء' : "Tasu'a fast tomorrow";
      case 4: return ar ? 'غدًا يوم عاشوراء' : 'Ashura fast tomorrow';
      case 5: return ar ? 'تبدأ غدًا ست من شوال' : 'Six of Shawwal tomorrow';
      case 6: return ar ? 'غدًا صيام الاثنين' : "Monday's fast tomorrow";
      default: return ar ? 'غدًا صيام الخميس' : "Thursday's fast tomorrow";
    }
  };
  /** A line under the title, beside the dots; null for none. */
  T.fastDetail = function (kind, hijriDay) {
    var ar = this.ar;
    switch (kind) {
      case 1: return this.d(ar ? 'اليوم ' + hijriDay + ' من 9، وآخرها يوم عرفة' : 'Day ' + hijriDay + ' of 9, ending with Arafah');
      case 2: return ar ? 'لغير الحاج' : 'For those not on Hajj';
      case 3: return ar ? 'وبعده يوم عاشوراء' : 'Ashura the day after';
      case 5: return ar ? 'ستة أيام، متتابعة أو متفرقة، حتى آخر شوال' : 'Six days, together or apart, by the end of Shawwal';
      default: return null;
    }
  };
  /**
   * The hadith on the fast's virtue, as Afnon has it (checked word for word in the Shamela library: Humaidi's al-Jam'
   * bayna al-Sahihayn, Sunan al-Tirmidhi), and its source; English gives the meaning. Monday and Thursday (LG, not in
   * Afnon; checked in Shamela 2026-12-09): Monday from Sahih Muslim 1162 (Abu Qatada; Turkish ed. 3/167), Thursday
   * from Sunan al-Tirmidhi 747 (Abu Hurayra; Bashar ed. 2/114, which al-Tirmidhi calls «حسن غريب»).
   */
  T.fastVirtue = function (kind) {
    var ar = this.ar;
    switch (kind) {
      case 0: return ar ? '«إذا صمت من الشهر ثلاثة أيام فصم ثلاث عشرة وأربع عشرة وخمس عشرة»'
        : '“If you fast three days of the month, fast the 13th, 14th and 15th.”';
      case 1: return ar ? '«ما العمل في أيام أفضل منها في هذه»'
        : '“No deeds on other days are better than deeds on these.”';
      case 2: return ar ? '«صيام يوم عرفة، أحتسب على الله أن يكفر السنة التي قبله، والسنة التي بعده»'
        : '“Fasting the day of Arafah, I hope from Allah, expiates the year before it and the year after it.”';
      case 3: return ar ? '«لئن بقيت إلى قابل لأصومن التاسع»'
        : '“If I live until next year, I will fast the ninth.”';
      case 4: return ar ? '«صيام يوم عاشوراء، أحتسب على الله أن يكفر السنة التي قبله»'
        : '“Fasting the day of Ashura, I hope from Allah, expiates the year before it.”';
      case 5: return ar ? '«من صام رمضان ثم أتبعه ستا من شوال، كان كصيام الدهر»'
        : '“Whoever fasts Ramadan and follows it with six of Shawwal, it is as fasting the whole year.”';
      case 6: return ar ? '«ذاك يوم ولدت فيه، ويوم بعثت، أو أنزل علي فيه»'
        : '“That is a day on which I was born, and a day on which I was sent, or revelation came to me.”';
      case 7: return ar ? '«تعرض الأعمال يوم الاثنين والخميس، فأحب أن يعرض عملي وأنا صائم»'
        : '“Deeds are presented on Monday and Thursday, and I love that my deeds be presented while I am fasting.”';
      default: return null;
    }
  };
  T.fastSource = function (kind) {
    if (kind === 0 || kind === 7) return this.ar ? 'رواه الترمذي' : 'al-Tirmidhi';
    if (kind === 1) return this.ar ? 'رواه البخاري' : 'al-Bukhari';
    return this.ar ? 'رواه مسلم' : 'Muslim';
  };
  /** The fast's weekday and Hijri date («الاثنين 13 جمادى الآخرة»), at the start of the card's last row. */
  T.fastDate = function (weekday, hijriDay, hijriMonth) {
    return this.d(this.weekdays()[weekday] + ' ' + hijriDay + ' ' + this.hijriMonths()[hijriMonth]);
  };
  /**
   * Home's chip, the dim screen and the card's title: which fast and which day of it, with its weekday while it is
   * tomorrow («غدًا الاثنين: ثاني الأيام البيض»), or «اليوم» from midnight until its Fajr (Afnon's Text.fastHome).
   * weekday null leaves it out: after Maghrib the date beside it already carries that weekday, and "Thursday …
   * tomorrow, Thu" reads as a contradiction.
   */
  T.fastHome = function (kind, hijriDay, weekday, tomorrow) {
    var ar = this.ar, name;
    switch (kind) {
      case 0:
        name = hijriDay === 13 ? (ar ? 'أول الأيام البيض' : 'First White Day')
          : hijriDay === 14 ? (ar ? 'ثاني الأيام البيض' : 'Second White Day') : (ar ? 'آخر الأيام البيض' : 'Last White Day');
        break;
      case 1: name = this.d(ar ? 'صيام ' + hijriDay + ' ذي الحجة' : hijriDay + ' Dhul-Hijjah fast'); break;
      case 2: name = ar ? 'يوم عرفة' : 'Arafah fast'; break;
      case 3: name = ar ? 'يوم تاسوعاء' : "Tasu'a fast"; break;
      case 4: name = ar ? 'يوم عاشوراء' : 'Ashura fast'; break;
      case 5: name = ar ? 'ست من شوال' : 'Six of Shawwal'; break;
      case 6: name = ar ? 'صيام الاثنين' : "Monday's fast"; break;
      default: name = ar ? 'صيام الخميس' : "Thursday's fast";
    }
    // Monday's and Thursday's own fast: the weekday is already its name.
    var weekly = kind === 6 || kind === 7 || weekday == null, wd = weekly ? '' : this.weekdays()[weekday];
    if (ar) return (tomorrow ? (weekly ? 'غدًا: ' : 'غدًا ' + wd + ': ') : 'اليوم: ') + name;
    // English abbreviates the weekday, so a title fits one line.
    wd = wd.slice(0, 3);
    return name + (tomorrow ? (weekly ? ' tomorrow' : ' tomorrow, ' + wd) : ' today');
  };
  /**
   * A fast that falls on a Monday or Thursday: one fast, both intentions. Ibn Baz, asked whether one may intend the
   * Monday and a White Day together, answered for voluntary fasts «وافق خيرًا على خير» (Fatawa Nur ala al-Darb,
   * ed. al-Shuway'ir, 16/434-435; checked in the Shamela library for Afnon).
   */
  T.fastBoth = function (weekday) {
    var wd = this.weekdays()[weekday];
    return this.ar ? 'يوافق يوم ' + wd + '، فاجمع فيه بين النيتين' : 'Also a ' + wd + ': one fast, both intentions';
  };
  T.fastBothSource = function () {
    return this.ar ? '«وافق خيرًا على خير» ابن باز، فتاوى نور على الدرب' : '“Good upon good”: Ibn Baz, Fatawa Nur ala al-Darb';
  };
  /** Home's chip, in the hints: what OK on it does. */
  T.fastChip = function () { return this.ar ? 'تذكير الصيام' : 'Fasting reminder'; };
  /** The service's toast while another app is in front (f: Prayer.fastInfo). */
  T.toastFast = function (f, suhoor) {
    return this.fastHome(f.kind, f.day, f.weekday, true) + this.sep() + this.suhoorEnds(suhoor);
  };
  T.fastRow = function () { return this.ar ? 'تذكير الصيام' : 'Fasting reminders'; };
  T.fastHelp = function () { return this.ar ? 'بعد كل صلاة قبل الصيام، والاثنين والخميس بعد المغرب' : 'After each prayer before it; Mon and Thu after Maghrib'; };
  /** The row's list, in the order of the switch bits. */
  T.fastSwitches = function () {
    return this.ar ? [this.d('الأيام البيض (13 و14 و15)'), this.d('أيام ذي الحجة (1 إلى 8)'), 'يوم عرفة', 'تاسوعاء', 'عاشوراء', 'ست من شوال', 'الاثنين والخميس']
                   : ['White Days (13, 14, 15)', 'Days of Dhul-Hijjah (1 to 8)', 'Day of Arafah', "Tasu'a", 'Ashura', 'Six of Shawwal', 'Mondays and Thursdays'];
  };
  /** How many are on, as the row's value. */
  T.fastValue = function (n, all) {
    if (n === 0) return this.ar ? 'متوقف' : 'Off';
    if (n === all) return this.ar ? 'الكل' : 'All';
    return this.d(this.ar ? n + ' من ' + all : n + ' of ' + all);
  };
  T.hintToggle = function () { return this.ar ? 'OK  تشغيل/إيقاف' : 'OK  On/off'; };
  T.hintDone = function () { return this.ar ? 'رجوع  تم' : 'Back  Done'; };
  T.suhoorEnds = function (time) { return this.d(this.ar ? 'السحور حتى ' + time : 'Suhoor ends ' + time); };

  T.hintOk = function (what) { return 'OK  ' + what; };

  /**
   * "in 27 min". Arabic counts take their proper forms: دقيقة واحدة، دقيقتين، ٣–١٠ دقائق، ١١+ دقيقة. An hour or
   * more reads as h:mm, as on Prayer day.
   */
  T.inMinutes = function (minutes, hoursAndMinutes) {
    if (minutes >= 60) return this.in(hoursAndMinutes);
    if (!this.ar) return this.d('in ' + minutes + ' min');
    if (minutes <= 1) return 'بعد دقيقة واحدة';
    if (minutes === 2) return 'بعد دقيقتين';
    return this.d('بعد ' + minutes + (minutes <= 10 ? ' دقائق' : ' دقيقة'));
  };

  // Reminder and call to prayer
  T.apLabel = function () { return this.ar ? 'اقتربت الصلاة' : 'PRAYER APPROACHING'; };
  /** "Asr in 13 minutes". */
  T.apTitle = function (prayer, minutes, hoursAndMinutes) {
    if (!this.ar && minutes < 60) return this.d(prayer + ' in ' + minutes + (minutes === 1 ? ' minute' : ' minutes'));
    return prayer + ' ' + this.inMinutes(minutes, hoursAndMinutes);
  };
  /** silent: that prayer's adhan is off, which Home's arch says too. */
  T.apSub = function (time, silent) { return this.adhanLine(time, silent) + this.d(this.ar ? ' · رجوع للإغلاق' : ' · Back to dismiss'); };
  T.adhanLine = function (time, silent) { return this.d(silent ? time + this.sep() + this.bell(false) : (this.ar ? 'الأذان ' : 'Adhan at ') + time); };
  T.apOk = function () { return this.ar ? 'حسنًا' : 'Got it'; };
  T.nowLabel = function () { return this.ar ? 'حان الآن وقت صلاة' : "IT'S TIME FOR"; };
  T.play = function () { return this.ar ? 'تشغيل الأذان' : 'Play adhan'; };
  T.stop = function () { return this.ar ? 'إيقاف الأذان' : 'Stop adhan'; };
  T.dismiss = function () { return this.ar ? 'إغلاق' : 'Dismiss'; };

  // LG: the system toast over other apps carries the reminder (one line) and the start of a prayer whose adhan is off.
  T.toastReminder = function (prayer, minutes, hoursAndMinutes, time, silent) {
    return this.apTitle(prayer, minutes, hoursAndMinutes) + this.sep() + this.adhanLine(time, silent);
  };
  T.toastNow = function (prayer, time) {
    return (this.ar ? 'حان الآن وقت صلاة ' + prayer : "It's time for " + prayer) + this.sep() + this.d(time);
  };

  // Radio
  T.radio = function () { return this.ar ? 'الإذاعة' : 'Radio'; };
  T.station = function (s) { return this.d(this.ar ? s.ar : s.en); };
  T.stationWhere = function (s) { return this.d(this.ar ? s.whereAr : s.whereEn); };
  /** A station in a list: its name and place, since several are called إذاعة القرآن الكريم. */
  T.stationChoice = function (s) { return s.reciter ? this.station(s) : this.station(s) + this.sep() + this.stationWhere(s); };
  T.stationRow = function () { return this.ar ? 'المحطة' : 'Station'; };
  T.stationGroups = function () {
    return this.ar ? ['إذاعات القرآن الكريم', 'القرّاء'] : ['Quran radio stations', 'Reciters'];
  };
  T.radioStatus = function (s) {
    switch (s) {
      case 2: return this.ar ? 'على الهواء' : 'On air';
      case 1: return this.ar ? 'جارٍ الاتصال…' : 'Connecting…';
      case 3: return this.ar ? 'انقطع البث · نعيد المحاولة' : 'Signal lost · retrying';
      case 4: return this.ar ? 'متوقفة للأذان' : 'Paused for the adhan';
      default: return this.ar ? 'متوقفة' : 'Off';
    }
  };
  T.radioPlay = function () { return this.ar ? 'تشغيل' : 'Play'; };
  T.radioStop = function () { return this.ar ? 'إيقاف' : 'Stop'; };
  T.screenOff = function () { return this.ar ? 'إطفاء الشاشة' : 'Screen off'; };
  // Live from Makkah and Madinah: Home's Live pill, its list and the video panel.
  T.live = function () { return this.ar ? 'مباشر' : 'Live'; };
  T.liveTitle = function () { return this.ar ? 'الحرمان الشريفان' : 'Makkah & Madinah'; };
  /** In the order of Live.CHANNELS: Makkah, Madinah. */
  T.livePlaces = function () { return this.ar ? ['مكة المكرمة', 'المدينة المنورة'] : ['Makkah', 'Madinah']; };
  /** Live.CONNECTING, PLAYING, FAILED. */
  /** dropped: connecting again after a stream that had played. */
  T.liveStatus = function (s, dropped) {
    if (s === 1 && dropped) return this.ar ? 'انقطع البث، جارٍ إعادة الاتصال…' : 'Dropped, reconnecting…';
    if (s === 2) return this.ar ? 'على الهواء' : 'On air';
    if (s === 3) return this.ar ? 'تعذّر تشغيل البث' : "Couldn't play the live stream";
    return this.ar ? 'جارٍ الاتصال…' : 'Connecting…';
  };
  // Home's hints while the panel shows: to it from the arch, from its buttons down to the apps, and back to it once folded away.
  T.hintLive = function () { return this.ar ? '◀  مباشر' : '▶  Live'; };
  T.hintAppsDown = function () { return this.ar ? '▼  التطبيقات' : '▼  Apps'; };
  T.hintBackLive = function () { return this.ar ? 'رجوع  مباشر' : 'Back  Live'; };
  T.fullScreen = function () { return this.ar ? 'ملء الشاشة' : 'Full screen'; };
  T.fullScreenHint = function () {
    return this.ar ? 'رجوع للخروج من ملء الشاشة     ▲▼  الجودة' : 'Back to exit full screen     ▲▼  Quality';
  };
  T.quality = function () { return this.ar ? 'الجودة' : 'Quality'; };
  /** A rendition in the quality list: "480p · ~750 MB/h", its data per hour from its bits per second. */
  T.qualityItem = function (height, bitsPerSecond) {
    var mb = bitsPerSecond * 3600 / 8 / 1e6, gb = mb >= 1000;
    var n = gb ? (mb / 1000).toFixed(1) : String(Math.round(mb / 10) * 10);
    if (this.eastern) n = n.replace('.', '٫');
    // In Arabic «نحو», not "~": an Arabic word between the Latin runs keeps "1080p · نحو 4.8 جيجا/ساعة" in order
    // from the right (Chromium 68 ignores the isolate marks).
    var size = height ? height + 'p' : '—';
    if (this.ar) return this.d(size + ' · نحو ' + n + (gb ? ' جيجا/ساعة' : ' ميجا/ساعة'));
    return this.d(size + ' · ~' + n + (gb ? ' GB/h' : ' MB/h'));
  };
  T.screenOffNote = function () {
    return this.d(this.ar ? 'الشاشة مطفأة والإذاعة تعمل · اضغط أي زر للعودة' : 'Screen off, radio playing · press any key to come back');
  };
  T.radioDarkRow = function () { return this.ar ? 'إطفاء الشاشة أثناء الاستماع' : 'Screen off while listening'; };
  T.radioDarkHelp = function () {
    return this.d(this.ar ? 'تستمر الإذاعة · أي زر يعيد الشاشة'
                          : 'The radio plays on · any key wakes it');
  };
  T.radioDarkChoices = function () {
    return this.ar ? ['مع شاشة التوقف', 'بعدها بـ 15 د', 'أبدًا'] : ['With screensaver', '15 min later', 'Never'];
  };
  // LG: night mode, a dimmer and warmer look (Home's moon button and Settings → Display).
  T.nightRow = function () { return this.ar ? 'الوضع الليلي' : 'Night mode'; };
  T.nightHelp = function () { return this.ar ? 'ألوان أهدأ وأخفت للمشاهدة ليلًا' : 'Calmer, dimmer colours for watching at night'; };
  T.nightOn = function () { return this.ar ? 'تشغيل الوضع الليلي' : 'Turn on night mode'; };
  T.nightOff = function () { return this.ar ? 'إيقاف الوضع الليلي' : 'Turn off night mode'; };
  // LG: turning the panel off goes through the TV's remote-control connection, which the TV asks about once.
  T.allowPanel = function () {
    return this.ar ? 'للسماح لأفنون بإطفاء الشاشة: اختر «سماح» في رسالة التلفاز (مرة واحدة فقط)'
                   : 'To let Afnon turn the screen off, choose Allow on the TV\'s message (once only)';
  };
  // LG: Afnon is an app here, not the home screen, so the radio lives while Afnon is open.
  T.radioNoteLg = function () {
    return this.d(this.ar ? 'تعمل ما دام أفنون مفتوحًا · تتوقف عند الخروج منه'
                          : 'Plays while Afnon is open · stops when you leave it');
  };
  T.hintClose = function () { return this.ar ? 'رجوع  إغلاق' : 'Back  Close'; };
  T.sectionRadio = function () { return this.ar ? 'الإذاعة' : 'Radio'; };
  T.radioRowHelp = function (s) { return this.stationWhere(s) + (this.ar ? ' · تحتاج إلى الإنترنت' : ' · needs the internet'); };
  T.afterAdhanRow = function () { return this.ar ? 'بعد الأذان' : 'After the adhan'; };
  T.afterAdhanHelp = function () { return this.ar ? 'تتوقف الإذاعة والبث المباشر أثناء الأذان ثم…' : 'The radio and Live pause for the adhan, then…'; };
  T.afterAdhanChoices = function () { return this.ar ? ['تُستأنف', 'تبقى متوقفة'] : ['Resumes', 'Stays off']; };

  T.nowHint = function (minutes) {
    if (minutes === 0) return this.ar ? 'رجوع للإغلاق · يُغلق تلقائيًا بعد الأذان' : 'Back to dismiss · closes by itself after the adhan';
    return this.d(this.ar ? 'رجوع للإغلاق · يُغلق تلقائيًا بعد ' + (minutes === 1 ? 'دقيقة' : minutes + ' دقائق')
                          : 'Back to dismiss · closes by itself after ' + minutes + ' min');
  };
  T.callCloseRow = function () { return this.ar ? 'إغلاق شاشة الأذان' : 'Close the call screen'; };
  T.callCloseHelp = function () { return this.ar ? 'ثم تعود إلى ما كنت تشاهده' : 'Then back to what you were watching'; };
  T.callCloseChoices = function () {
    return this.ar ? ['بعد الأذان', '1 د', '5 د', '10 د'] : ['After adhan', '1 min', '5 min', '10 min'];
  };
  T.voiceRow = function () { return this.ar ? 'صوت الأذان' : 'Adhan voice'; };
  T.voiceHelp = function () { return this.ar ? 'لكل الصلوات عدا الفجر · يُسمع عند التنقل في القائمة' : 'Every prayer but Fajr · plays as you move through the list'; };
  T.fajrVoiceRow = function () { return this.ar ? 'أذان الفجر' : 'Fajr adhan'; };
  T.fajrVoiceHelp = function () { return this.ar ? 'يُفضَّل أذان فيه «الصلاة خير من النوم»' : 'Best with “prayer is better than sleep”'; };

  T.back = function () { return this.ar ? 'رجوع' : 'Back'; };
  T.cancel = function () { return this.ar ? 'إلغاء' : 'Cancel'; };
  // Back on Home a second time: the open apps.
  T.openApps = function () { return this.ar ? 'التطبيقات المفتوحة' : 'Open apps'; };
  T.closeAll = function () { return this.ar ? 'إغلاق الكل' : 'Close all'; };
  T.hintOpenApps = function () { return this.ar ? 'رجوع  التطبيقات المفتوحة' : 'Back  Open apps'; };
  T.noOpenApps = function () { return this.ar ? 'لا توجد تطبيقات مفتوحة' : 'No apps are open'; };
  T.hintOpen = function () { return this.ar ? 'OK  فتح' : 'OK  Open'; };

  // Prayer day
  T.dayTitle = function () { return this.ar ? 'مواقيت اليوم' : "Today's prayers"; };
  T.home = function () { return this.ar ? 'الرئيسية' : 'Home'; };
  T.school = function (madhab) {
    if (madhab === 'hanafi') return this.ar ? 'العصر: الحنفي' : 'Asr: Hanafi';
    return this.ar ? 'العصر: الجمهور (شافعي)' : 'Asr: standard (Shafi‘i)';
  };

  T.methodName = function (m) {
    switch (m) {
      case 'UMM_AL_QURA': return this.ar ? 'أم القرى، مكة المكرمة' : 'Umm al-Qura, Makkah';
      case 'MUSLIM_WORLD_LEAGUE': return this.ar ? 'رابطة العالم الإسلامي' : 'Muslim World League';
      case 'KARACHI': return this.ar ? 'جامعة العلوم الإسلامية، كراتشي' : 'University of Islamic Sciences, Karachi';
      case 'DUBAI': return this.ar ? 'دبي' : 'Dubai';
      case 'KUWAIT': return this.ar ? 'الكويت' : 'Kuwait';
      case 'QATAR': return this.ar ? 'قطر' : 'Qatar';
      case 'NORTH_AMERICA': return this.ar ? 'الجمعية الإسلامية لأمريكا الشمالية' : 'ISNA, North America';
      case 'MOON_SIGHTING_COMMITTEE': return this.ar ? 'لجنة رؤية الهلال' : 'Moonsighting Committee';
      case 'SINGAPORE': return this.ar ? 'سنغافورة' : 'Singapore';
      case 'OMAN_AWQAF': return this.ar ? 'وزارة الأوقاف والشؤون الدينية، سلطنة عُمان' : 'Ministry of Awqaf, Oman';
      case 'MOROCCO_HABOUS': return this.ar ? 'وزارة الأوقاف والشؤون الإسلامية، المملكة المغربية' : 'Ministry of Habous, Morocco';
      default: return this.ar ? 'الهيئة المصرية العامة للمساحة' : 'Egyptian General Authority of Survey';
    }
  };

  /**
   * "Fajr angle 19.5° · Isha 17.5°", or Isha as minutes after Maghrib where the method fixes it that way, and the
   * minutes it adds to Dhuhr, Asr and Maghrib, naming only the ones it changes (most add one to Dhuhr alone).
   * a: Prayer.angles(). In Arabic the minutes are in words before the number, so no sign lands on the wrong side.
   */
  T.methodAngles = function (a) {
    var ar = this.ar, names = this.prayerNames(), extra = '', i;
    var fajr = (ar ? 'زاوية الفجر ' : 'Fajr angle ') + this.signs(a.fajr + '°');
    var isha = a.interval > 0
      ? (ar ? 'العشاء بعد المغرب بـ ' + a.interval + ' دقيقة' : 'Isha ' + a.interval + ' min after Maghrib') +
        (a.ummAlQura ? (ar ? ' (120 في رمضان)' : ' (120 in Ramadan)') : '')
      : (ar ? 'العشاء ' : 'Isha ') + this.signs(a.isha + '°');
    function more(n) { return ' بزيادة ' + (n === 1 ? 'دقيقة' : n === 2 ? 'دقيقتين' : n + (n <= 10 ? ' دقائق' : ' دقيقة')); }
    if (a.add[0] && a.add[0] === a.add[1] && a.add[0] === a.add[2]) {
      extra = ar ? ' · الظهر والعصر والمغرب' + more(a.add[0]) : ' · Dhuhr, Asr and Maghrib +' + a.add[0] + ' min';
    } else for (i = 0; i < 3; i++) if (a.add[i]) extra += ' · ' + names[2 + i] + (ar ? more(a.add[i]) : ' +' + a.add[i] + ' min');
    return this.d(fajr + ' · ' + isha + extra);
  };

  // Settings
  T.sectionPrayer = function () { return this.ar ? 'مواقيت الصلاة' : 'Prayer times'; };
  T.sectionReminders = function () { return this.ar ? 'التنبيهات والأذان' : 'Reminders & adhan'; };
  T.sectionDisplay = function () { return this.ar ? 'العرض واللغة' : 'Display & language'; };
  T.sectionNews = function () { return this.ar ? 'ما الجديد' : "What's new"; };
  /** A release's heading on the What's new page: «الإصدار 1.1.1» / "Version 1.1.1", in the chosen digits. */
  T.newsVersion = function (version) {
    return (this.ar ? 'الإصدار ' : 'Version ') + (this.eastern ? this.d(version).replace(/\./g, '٫') : version);
  };
  /**
   * Settings → What's new, newest release first: each group is a version (its heading, newsVersion), then a few
   * short lines, the same lines in the same order in both languages. Each line goes through d(), so its numbers
   * follow the digits setting. Each release puts its group on top.
   */
  T.news = function () {
    if (this.ar) return [
      ['1.6.1',
        'الشاشة الرئيسية تظهر أسرع بنحو الثلث عند فتح المشغّل',
        'العودة إلى شاشة فتحتها من قبل صارت أسرع',
        'عنوان تذكير الصيام يبقى في سطر واحد ما دام يتسع له',
        'لا تتكرر ملفات الأصوات بعد التحديث، فتقل المساحة المستخدمة'],
      ['1.6.0',
        'سبعة ألوان للشاشات، من الإعدادات ثم العرض واللغة',
        'آيات القرآن على الشاشة الخافتة: بترتيب المصحف أو النزول، أو آية كل يوم',
        'حتى ستة تطبيقات في المفضلة، بأسمائها أو أيقونات فقط',
        'إلغاء تثبيت التطبيقات من «كل التطبيقات»: اضغط مطولًا على OK',
        'اللغة الإندونيسية، والوضع الليلي أوضح للقراءة',
        'إصلاحات في عناوين رمضان، ورقم القبلة، ووقت العشاء في ليالي الصيف القصيرة'],
      ['1.5.0',
        'رمضان بعد كم يوم: يظهر في الرئيسية من أول رجب',
        'يعمل التلفاز وحده للأذان في الصلوات التي تختارها، ثم يعود إلى وضع الاستعداد',
        'حجم الخط بحسب شاشتك وبُعد مكان جلوسك، ومواقيت أكبر في الرئيسية',
        'الإصدار الجديد يظهر في الرئيسية، ولا يُثبَّت إلا باختيارك',
        '245 مدينة، منها 44 في المغرب بطريقة وزارة الأوقاف، وإذاعة القرآن الكريم من عُمان',
        'البث المباشر يعود وحده إذا انقطع، واللغة لا تتغير وحدها'],
      ['1.4.4',
        'التنبيهات أثبت: لا يفوت تنبيه جاء بعد آخر بثوانٍ، ولا تتداخل الأصوات',
        'الإذاعة تعود وحدها إذا انقطع البث، والتنقل السريع بين المحطات لا يوقفها',
        'زر Home يعود إلى الرئيسية من أي شاشة، و«رجوع» يعيدك إلى حيث كنت',
        'أعلى الرئيسية لا يتداخل مع اسم شبكة طويل، والوضع الليلي أوضح للقراءة',
        'عجلة الريموت تحرّك القوائم، والنقر على مكان فارغ لا يفتح شيئًا'],
      ['1.4.3',
        'تذكير صيام الاثنين والخميس بحديثه، كسائر الصيام',
        'الانتقال بين الصلوات في تفاصيل اليوم أهدأ، ولا يميل النص'],
      ['1.4.2',
        'تفاصيل اليوم: أوقات النهي، ووقتا الاختيار والاضطرار، والضحى والثلث الآخر من الليل',
        'ثلاثة أشكال بزر OK، ولكل وقت دليله من الحديث بنصه'],
      ['1.4.1',
        'الوضع الليلي أوضح للقراءة: النصوص الصغيرة وبطاقات التذكير'],
      ['1.4.0',
        'تذكير الصيام بعد كل صلاة قبل الصيام، والاثنين والخميس مفعّلان من البداية',
        'زر الصيام تحت التاريخ في الرئيسية يعيد عرض التذكير',
        'إذا وافق الصيام يوم الاثنين أو الخميس: «فاجمع فيه بين النيتين»',
        'عدّ تنازلي أهدأ بالساعات والدقائق، و«الأذان متوقف» إذا أوقفته',
        'الشاشة الخافتة أكبر، وحظر خوادم إعلانات LG لبلد التلفاز'],
      ['1.3.5',
        'شاشة التوقف من LG تبقى بعيدة بعد كل تحديث، لا بعد إعادة التشغيل فقط'],
      ['1.3.4',
        'إبعاد شاشة التوقف من LG يعمل من أول تشغيل بعد التحديث التلقائي'],
      ['1.3.3',
        'شاشة التوقف من LG لا تظهر فوق أفنون: تظهر الشاشة الخافتة بدلها، مع الراديو أو بدونه'],
      ['1.3.2',
        'مؤشر الريموت لا ينقل التحديد خارج بطاقة التذكير أو الصيام، فلا يفتح OK تطبيقًا آخر'],
      ['1.3.1',
        'الشاشة الخافتة تعرض الصيام بأيقونته تحت العدّ التنازلي، ثم وقت انتهاء السحور'],
      ['1.3.0',
        'تذكير بالصيام: في الليلة التي تسبق صيام التطوع، مع الحديث في فضله',
        'الاسم الآن أفنون LG',
        'التذكير قبل الصلاة بصوت لطفي خميس: «حان الآن موعد صلاة …»',
        'في القوائم صف واحد محدد، والاختيار الحالي بعلامة ✓'],
      ['1.2.0',
        'المشغّل هو الشاشة الرئيسية: زر Home يفتحه بدل شريط LG',
        'إيقاف إعلانات LG وتتبّع المشاهدة وسجلات الإرسال، في الذاكرة فقط',
        '«رجوع» في الرئيسية يعرض التطبيقات المفتوحة لإغلاقها',
        'لم يعد التنبيه قبل الصلاة يضيع بعد تحديث المشغّل أو تغيير الدقائق'],
      ['1.1.1',
        'زر Home يفتح شريط تطبيقات LG كما كان',
        'تنبيه «أوشك وقت الصلاة على الانتهاء» يوم الجمعة بصوت الظهر، بدل الصمت'],
      ['1.1.0',
        'يعمل وحده بلا تطبيق أفنون: له خدمته للأذان والتنبيهات',
        'بعد انقطاع الكهرباء يُضبط الوقت خلال ثوانٍ، ولا تظهر المواقيت قبل ضبطه',
        'الضغط المطوّل على «رجوع» أو OK يعمل مرة واحدة',
        'في قوائم الإعدادات لا يغطّي الاختيارُ الحالي الإطارَ'],
      ['1.0.0',
        'أول إصدار: الشاشة الرئيسية للتلفاز، تفتح أولًا قبل HDMI',
        'المفضلة والمزيد وكل التطبيقات بأيقوناتها، واضغط مطولًا على OK لترتيب المفضلة',
        '192 مدينة، وطريقة وزارة الأوقاف العُمانية، وتعديل كل وقت بالدقائق',
        'تنبيه بالصوت قبل خروج وقت الصلاة',
        'الجمعة حتى مغربها، وزر «مباشر» يشغّل مكة المكرمة مباشرة',
        'يتحدّث وحده من GitHub مرة في اليوم',
        'هذه الصفحة: ما الجديد في كل إصدار']
    ];
    return [
      ['1.6.1',
        'Home shows about a third sooner when the launcher starts',
        'Going back to a screen you opened before is faster',
        'A fasting reminder\'s title stays on one line when it fits',
        'An update no longer leaves a second copy of the sounds, so less space is used'],
      ['1.6.0',
        'Seven colour schemes, in Settings, Display & language',
        "The Quran's verses on the dim screen: in the mushaf's order, in the order of revelation, or one a day",
        'Up to six favourites, with their names or as icons only',
        'Uninstall apps from All apps: hold OK',
        'Bahasa Indonesia, and night mode is easier to read',
        "Fixes to Ramadan's labels, the Qibla's number, and Isha on short summer nights"],
      ['1.5.0',
        'Home counts the days to Ramadan, from 1 Rajab',
        'The TV turns on by itself for the adhan of the prayers you pick, then goes back to standby',
        'Text size for your screen and how far away you sit, and larger prayer times on Home',
        'Home shows a new version, and it installs only when you choose',
        '245 cities, 44 of them in Morocco on its ministry\'s method, and Oman\'s Quran radio',
        'The live video comes back by itself after a drop, and the language no longer changes by itself'],
      ['1.4.4',
        'Steadier reminders: one that comes seconds after another is no longer skipped, and voices never overlap',
        'The radio comes back by itself when a stream stops, and moving quickly between stations no longer stops it',
        'The Home key goes to Home from any screen, and Back returns you to where you were',
        'The top of Home makes room for a long Wi-Fi name, and night mode is easier to read',
        'The remote\'s wheel scrolls lists, and a click on an empty place opens nothing'],
      ['1.4.3',
        "Monday's and Thursday's fasting reminders show their hadith, like the other fasts",
        'Turning between prayers in the day in detail is calmer, and no text tilts'],
      ['1.4.2',
        'The day in detail: forbidden times, chosen and necessity times, Duha and the last third',
        'Three looks with OK, and every window with its hadith, word for word'],
      ['1.4.1',
        'Night mode easier to read: the small text and the reminder cards'],
      ['1.4.0',
        "Fasting reminders after each prayer before the fast; Mondays and Thursdays on from the start",
        "A fasting chip under Home's date shows the reminder again",
        "A fast on a Monday or Thursday: one fast, both intentions",
        "A calmer countdown in hours and minutes, and “Adhan off” when it is off",
        "A larger dim screen, and LG's ad servers for the TV's country blocked"],
      ['1.3.5',
        "LG's screensaver stays away after every update, not only after a restart"],
      ['1.3.4',
        "Keeping LG's screensaver away works from the first start after the automatic update"],
      ['1.3.3',
        "LG's screensaver no longer comes over Afnon: the dim screen shows instead, with or without the radio"],
      ['1.3.2',
        "The remote's pointer no longer moves the focus off the reminder or fasting card, so OK doesn't open another app"],
      ['1.3.1',
        "The dim screen shows the fast with its icon under the countdown, then when suhoor ends"],
      ['1.3.0',
        'Fasting reminders: the evening before a voluntary fast, with the hadith on its virtue',
        'The name is now Afnon LG',
        "The reminder before a prayer in Lutfi Khamis's voice: «حان الآن موعد صلاة …»",
        'Lists highlight one row; the current choice has a check'],
      ['1.2.0',
        "The launcher is the TV's Home: the Home button opens it instead of LG's bar",
        "LG's ads, viewing tracking and telemetry off, in memory only",
        'Back on Home lists the open apps to close them',
        'The reminder before a prayer is no longer lost after an update or a change of minutes'],
      ['1.1.1',
        "The Home button opens LG's app bar again, as before",
        "On Friday, the warning before Jumu'ah's time ends says Dhuhr's line instead of nothing"],
      ['1.1.0',
        'Works on its own, without the Afnon app: its own service for the adhan and reminders',
        'After a power cut the clock is set within seconds; no times are shown until it is',
        'Holding Back or OK acts once',
        "In Settings lists, the current choice no longer covers the focus ring"],
      ['1.0.0',
        'The first version: the TV\'s Home screen, first on screen before HDMI',
        'Favourites, More and All apps with their icons; hold OK to arrange favourites',
        "192 cities, Oman's Ministry of Awqaf method, and each time adjustable by minutes",
        'A spoken warning before a prayer\'s time ends',
        "Jumu'ah until its Maghrib, and the Live button plays Makkah at once",
        'Updates itself from GitHub once a day',
        "This page: what's new in each release"]
    ];
  };  T.preview = function () { return this.ar ? 'العصر اليوم بهذه الإعدادات' : 'Asr today with these settings'; };
  T.location = function () { return this.ar ? 'الموقع' : 'Location'; };
  T.country = function () { return this.ar ? 'الدولة' : 'Country'; };
  T.region = function () { return this.ar ? 'المنطقة' : 'Region'; };
  /** Location's first step, in the order of Prayer.REGIONS. */
  T.regions = function () {
    return this.ar ? ['الدول العربية', 'آسيا', 'أوروبا', 'الأمريكتان', 'أفريقيا', 'أوقيانوسيا']
      : ['Arab world', 'Asia', 'Europe', 'Americas', 'Africa', 'Oceania'];
  };
  T.locationHelp = function (lat, lng) {
    var ns = lat >= 0 ? (this.ar ? 'ش' : 'N') : (this.ar ? 'ج' : 'S');
    var ew = lng >= 0 ? (this.ar ? 'ق' : 'E') : (this.ar ? 'غ' : 'W');
    return this.d(this.signs(Math.abs(lat).toFixed(2) + '°') + ' ' + ns + ' · ' + this.signs(Math.abs(lng).toFixed(2) + '°') + ' ' + ew
      + (this.ar ? ' · يُختار من القائمة' : ' · chosen from the list'));
  };
  T.place = function (city, country) { return city + (this.ar ? '، ' : ', ') + country; };
  T.method = function () { return this.ar ? 'طريقة الحساب' : 'Calculation method'; };
  T.asrSchool = function () { return this.ar ? 'مذهب العصر' : 'Asr school'; };
  T.asrSchoolHelp = function () { return this.ar ? 'يغيّر وقت العصر فقط' : 'Only changes the Asr time'; };
  T.asrSchools = function () { return this.ar ? ['الجمهور', 'الحنفي'] : ['Standard', 'Hanafi']; };
  T.hijriAdjust = function () { return this.ar ? 'تعديل التاريخ الهجري' : 'Hijri date adjustment'; };
  T.hijriToday = function (date) { return (this.ar ? 'اليوم: ' : 'Today: ') + date; };
  T.days = function (n) {
    var sign = n > 0 ? '+' : '';
    if (!this.ar) return this.d(sign + n + (Math.abs(n) === 1 ? ' day' : ' days'));
    return this.d(this.signs(sign + n) + (Math.abs(n) === 2 ? ' يومان' : ' يوم'));
  };
  T.roomRow = function () { return this.roomTitle(); };
  T.roomHelp = function () { return this.ar ? 'لمعرفة القبلة بالنسبة لمكان جلوسك' : 'So the Qibla is shown from where you sit'; };
  T.notSet = function () { return this.ar ? 'لم يُحدَّد' : 'Not set'; };
  T.remind = function () { return this.ar ? 'التنبيه قبل الصلاة' : 'Remind me before prayer'; };
  T.remindHelp = function () { return this.ar ? 'على الرئيسية وفوق الفيديو' : 'On Home and over video'; };
  T.remindChoices = function () {
    return this.ar ? ['5 د', '10 د', '15 د', '20 د', '30 د', 'إيقاف'] : ['5 min', '10 min', '15 min', '20 min', '30 min', 'Off'];
  };
  T.remindVoiceRow = function () { return this.ar ? 'تذكير صوتي' : 'Spoken reminder'; };
  // The reminder plays «حان الآن موعد صلاة …» (BEFORE_AS_NOW in app.js and the service), as Afnon's TCL build says.
  T.remindVoiceHelp = function () { return this.ar ? '«حان الآن موعد صلاة …» مع التذكير' : 'Says «حان الآن موعد صلاة …» with the reminder'; };
  T.endRemindRow = function () { return this.ar ? 'تنبيه قبل خروج الوقت' : 'Before the time ends'; };
  T.endRemindHelp = function () {
    return this.ar ? '«أوشك وقت صلاة … على الانتهاء»، قبل نهاية وقت الصلاة الحالية'
                   : "Says «أوشك وقت صلاة … على الانتهاء» before the current prayer's time ends";
  };
  T.announceRow = function () { return this.ar ? 'إعلان دخول الوقت' : 'Announce the time'; };
  T.announceHelp = function () {
    return this.ar ? '«حان الآن موعد صلاة …» للصلاة التي أذانها متوقف' : "Says «حان الآن موعد صلاة …» when a prayer's adhan is off";
  };
  T.adhanRow = function () { return this.ar ? 'الأذان' : 'Adhan'; };
  T.adhanHelp = function () { return this.ar ? 'يُشغَّل عند دخول الوقت · يمكن إيقافه لكل صلاة' : 'Plays when the time begins · can be muted per prayer'; };
  T.language = function () { return this.ar ? 'اللغة' : 'Language'; };
  T.languageHelp = function () { return this.ar ? '«التلفاز» يتبع لغة التلفاز' : '“TV” follows the TV\'s language'; };
  /** In the order of LOCALES (app.js). */
  T.languages = function () { return [this.ar ? 'التلفاز' : 'TV', 'العربية', 'English', 'Indonesia']; };
  // Colour schemes (Settings → Display → Colours): themes() in the order of THEMES (app.js).
  T.themeRow = function () { return this.ar ? 'الألوان' : 'Colours'; };
  T.themeHelp = function () { return this.ar ? 'للوضع الليلي ألوانه الخاصة' : 'Night mode keeps its own colours'; };
  /** Over the colours' live view: by day, and while night mode is on. */
  T.themeLead = function () { return this.ar ? 'تنقّل بينها لترى كل لون على الشاشة قبل حفظه' : 'Move through them to see each one on the screen before you save it'; };
  T.themeNight = function () {
    return this.ar ? 'الوضع الليلي يعمل الآن بألوانه الخاصة، وهذه ألوان النهار' : 'Night mode is on, with its own colours. These are the colours for the day';
  };
  T.themes = function () {
    return this.ar ? ['لازوردي', 'زمردي', 'زمردي داكن', 'فيروزي', 'عنابي', 'برقوقي', 'أسود الكسوة']
      : ['Lapis', 'Emerald', 'Deep emerald', 'Turquoise', 'Burgundy', 'Plum', 'Kiswa black'];
  };
  // The dim screen: the next prayer, or the Quran's verses (js/mushaf.js). savers() in the order of SAVERS (app.js).
  T.saverRow = function () { return this.ar ? 'الشاشة الخافتة' : 'Dim screen'; };
  T.savers = function () {
    return this.ar ? ['الصلاة القادمة', 'آيات القرآن بترتيب المصحف', 'آيات القرآن بترتيب النزول', 'آية اليوم']
      : ['Next prayer', 'Quran, first surah to last', 'Quran, in order of revelation', 'Verse of the day'];
  };
  T.saverPrayerHelp = function () { return this.ar ? 'الوقت والتاريخ والصلاة القادمة' : 'The time, the date and the next prayer'; };
  /** Where the verses carry on from (ref: verseRef). */
  T.saverVerseHelp = function (ref) { return (this.ar ? 'يتابع من ' : 'Carries on from ') + ref; };
  T.saverDayHelp = function () { return this.ar ? 'آية واحدة طوال اليوم، والتي تليها غدًا' : 'The same verse all day, the next one tomorrow'; };
  T.saverStart = function () { return this.ar ? 'البدء من' : 'Start from'; };
  T.saverResume = function (ref) { return (this.ar ? 'المتابعة من ' : 'Carry on from ') + ref; };
  T.saverTimeRow = function () { return this.ar ? 'الوقت والصلاة القادمة تحت الآية' : 'Time and next prayer under the verse'; };
  T.saverTimeHelp = function () { return this.ar ? 'عند الإيقاف تظهر الآية وحدها' : 'Off: the verse alone'; };
  /** A verse's reference, as the arch's (ref): «البقرة ٢٥٥», "Al-Baqarah 2:255". */
  T.verseRef = function (name, surah, ayah) { return this.d(name + ' ' + (this.ar ? ayah : surah + ':' + ayah)); };
  T.surahChoice = function (name, surah) { return this.d(surah + '. ' + name); };
  T.favIconsRow = function () { return this.ar ? 'المفضلة أيقونات فقط' : 'Favourites as icons only'; };
  T.favIconsHelp = function () { return this.ar ? 'اسم التطبيق في التلميح أسفل الشاشة' : "The app's name shows in the hints below"; };
  T.digits = function () { return this.ar ? 'الأرقام' : 'Digits'; };
  T.clockRow = function () { return this.ar ? 'الساعة' : 'Clock'; };
  T.clockHelp = function () { return this.ar ? '«التلفاز» يتبع إعداد الوقت في التلفاز' : '“TV” follows the TV\'s time setting'; };
  T.clocks = function () { return this.ar ? ['التلفاز', '12 س', '24 س'] : ['TV', '12 h', '24 h']; };
  T.hintMove = function () { return this.ar ? '▲▼  تنقل' : '▲▼  Move'; };
  /** The adhan voices: moving plays them. */
  T.hintListen = function () { return this.ar ? '▲▼  استماع' : '▲▼  Listen'; };
  /** A list longer than it shows: as many rows at a time. */
  T.hintFaster = function () { return this.arrows('◀▶') + (this.ar ? '  تنقل أسرع' : '  Move faster'); };
  /** What lies beside the open list (the stations' other group). */
  T.hintSide = function (what) { return this.arrows('◀▶') + '  ' + what; };
  T.hintChange = function () { return this.arrows('◀▶') + (this.ar ? '  تغيير القيمة' : '  Change value'); };
  T.hintChoose = function () { return this.ar ? 'OK  اختيار' : 'OK  Choose'; };
  T.hintBackMenu = function () { return this.ar ? 'رجوع  القائمة' : 'Back  Menu'; };
  T.qibla = function () { return this.ar ? 'القبلة' : 'QIBLA'; };
  T.north = function () { return this.ar ? 'الشمال ▲' : '▲ North'; };
  T.qiblaHint = function () { return this.ar ? 'وجّه الشمال على البوصلة نحو الشمال الحقيقي' : 'Line up the compass north with true north'; };
  T.bellToggle = function () { return this.ar ? 'تشغيل/إيقاف الأذان لهذه الصلاة' : 'Adhan on/off for this prayer'; };
  T.hintBackHome = function () { return this.ar ? 'رجوع  الرئيسية' : 'Back  Home'; };
  T.bell = function (on) { return this.ar ? (on ? 'الأذان مفعّل' : 'الأذان متوقف') : (on ? 'Adhan on' : 'Adhan off'); };
  T.rowNow = function () { return this.ar ? 'الآن' : 'now'; };
  /** Sunrise is masculine in Arabic (الشروق مضى); the prayers are feminine (الصلاة مضت). */
  T.passed = function (sunrise) { return this.ar ? (sunrise ? 'مضى' : 'مضت') : 'passed'; };
  T.in = function (duration) { return this.d(this.ar ? 'بعد ' + duration : 'in ' + duration); };

  /** "South-east · from Cairo" for a bearing in degrees from true north. */
  T.qiblaDirection = function (bearing) { return this.octant(bearing) + (this.ar ? ' · من ' : ' · from ') + this.city(); };

  function sector(degrees) { return Math.round((((degrees % 360) + 360) % 360) / 45) % 8; }

  T.octant = function (bearing) {
    var names = this.ar ? ['شمال', 'شمال شرق', 'شرق', 'جنوب شرق', 'جنوب', 'جنوب غرب', 'غرب', 'شمال غرب']
                        : ['North', 'North-east', 'East', 'South-east', 'South', 'South-west', 'West', 'North-west'];
    return names[sector(bearing)];
  };

  /** Where the Qibla is for someone facing the TV, from its angle clockwise from straight ahead. */
  T.qiblaRelative = function (clockwise) {
    var where = this.ar
      ? ['أمامك', 'أمامك إلى اليمين', 'على يمينك', 'خلفك إلى اليمين', 'خلفك', 'خلفك إلى اليسار', 'على يسارك', 'أمامك إلى اليسار']
      : ['ahead of you', 'ahead, to your right', 'to your right', 'behind, to your right', 'behind you',
         'behind, to your left', 'to your left', 'ahead, to your left'];
    return (this.ar ? 'القبلة ' : 'Qibla is ') + where[sector(clockwise)];
  };

  /** "North-west · 320°". */
  T.bearingLabel = function (degrees) { return this.d(this.octant(degrees) + ' · ' + this.signs(degrees + '°')); };
  T.facingLine = function (facing) { return (this.ar ? 'تجلس مواجهًا: ' : 'You face: ') + this.bearingLabel(facing); };
  T.tvMarker = function () { return this.ar ? 'التلفاز ▲' : '▲ TV'; };
  T.roomButton = function (set) { return this.ar ? (set ? 'تغيير اتجاه الغرفة' : 'حدّد اتجاه الغرفة') : (set ? 'Change room direction' : 'Set room direction'); };
  T.roomTitle = function () { return this.ar ? 'اتجاه الغرفة' : 'Room direction'; };
  T.roomTip = function () {
    return this.ar ? 'قف مواجهًا للتلفاز، وافتح تطبيق البوصلة في هاتفك وأمسكه مستويًا أمامك، ثم اضبط الرقم هنا على ما تقرؤه. يكفي ذلك مرة واحدة ما دام التلفاز في مكانه.'
                   : 'Stand facing the TV, open the compass app on your phone and hold it flat in front of you, then set the number here to what it reads. Once is enough while the TV stays where it is.';
  };
  T.roomKeys = function () {
    // \u200f ends each part: without it the arrows, the degrees and OK make one left-to-right run, and change places.
    return this.d(this.ar ? this.arrows('◀ ▶') + '\u200f  ' + this.signs('5°') + '\u200f     ▲ ▼  ' + this.signs('45°') + '\u200f     OK  حفظ     رجوع  إلغاء'
      : '◀ ▶  5°     ▲ ▼  45°     OK  Save     Back  Cancel');
  };
  T.hintQibla = function () { return this.ar ? '◀  القبلة' : '▶  Qibla'; };
  T.hintTimes = function () { return this.ar ? '▶  المواقيت' : '◀  Times'; };
  // LG: Home's courtyard keys toward the radio card and Settings.
  T.hintRadio = function () { return this.ar ? '◀  الإذاعة' : '▶  Radio'; };

  /** Fajr, Sunrise, Dhuhr, Asr, Maghrib, Isha. */
  T.prayerNames = function () {
    return this.ar ? ['الفجر', 'الشروق', 'الظهر', 'العصر', 'المغرب', 'العشاء']
                   : ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
  };

  T.hijriMonths = function () {
    return this.ar ? ['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة',
                      'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة']
                   : ['Muharram', 'Safar', "Rabi' al-Awwal", "Rabi' al-Thani", 'Jumada al-Ula',
                      'Jumada al-Akhirah', 'Rajab', "Sha'ban", 'Ramadan', 'Shawwal', 'Dhu al-Qadah',
                      'Dhu al-Hijjah'];
  };
  T.hijriSuffix = function () { return this.ar ? ' هـ' : ' AH'; };

  // ---------------------------------------------------------------- The day in detail (Afnon's DayTimesActivity)

  /**
   * Arabic and English for the day-in-detail screen, by key, from Afnon's Text.java (day-times 0a4ec8a). The hadith
   * excerpts ("q.<id>") were matched word for word in Shamela there; keep them as they are.
   */
  var DAY = {
    "title": ["تفاصيل اليوم", "The day in detail"],
    "open": ["تفاصيل اليوم", "Day in detail"],
    "fajr": ["وقت الفجر", "Fajr time"],
    "fajr.why": ["من طلوع الفجر الصادق حتى الشروق", "From true dawn until sunrise"],
    "afterFajr": ["نهي بعد صلاة الفجر", "Forbidden after Fajr prayer"],
    "afterFajr.why": ["لا نافلة بعد أن تصلّي الفجر حتى تطلع الشمس", "No voluntary prayer after Fajr until sunrise"],
    "sunrise": ["نهي عند الشروق", "Forbidden at sunrise"],
    "sunrise.why": ["حين تطلع الشمس حتى ترتفع قيد رمح · ≈ ربع ساعة، تقدير ابن عثيمين", "From sunrise until the sun is a spear's length up · ≈ 15 min, Ibn Uthaymeen's estimate"],
    "duha": ["الضحى", "Duha"],
    "duha.why": ["لا فريضة، والنافلة جائزة", "No obligatory prayer; voluntary prayer is allowed"],
    "zenith": ["نهي عند الزوال", "Forbidden at the zenith"],
    "zenith.why": ["حين يقوم قائم الظهيرة حتى تميل الشمس · ≈ عشر دقائق، تقدير ابن عثيمين", "While the sun stands at its height, until it turns · ≈ 10 min, Ibn Uthaymeen's estimate"],
    "dhuhr": ["وقت الظهر", "Dhuhr time"],
    "dhuhr.why": ["من الزوال حتى دخول العصر", "From noon until Asr begins"],
    "asr": ["العصر · وقت الاختيار", "Asr · chosen time"],
    "asr.why": ["صلِّها قبل أن تصفرّ الشمس", "Pray it before the sun turns yellow"],
    "afterAsr": ["نهي بعد صلاة العصر", "Forbidden after Asr prayer"],
    "afterAsr.why": ["لا نافلة بعد أن تصلّي العصر حتى تغرب الشمس", "No voluntary prayer after Asr until sunset"],
    "yellow": ["العصر · وقت الاضطرار", "Asr · necessity time"],
    "yellow.why": ["وقت نهي، ولا تؤخَّر العصر إليه إلا لعذر · يبدأ حين يبقى قدر رمح، ≈ ربع ساعة", "A forbidden time: delay Asr to it only with an excuse · it starts a spear's length before sunset, ≈ 15 min"],
    "maghrib": ["وقت المغرب", "Maghrib time"],
    "maghrib.why": ["من الغروب حتى مغيب الشفق", "From sunset until the twilight is gone"],
    "isha": ["العشاء · وقت الاختيار", "Isha · chosen time"],
    "isha.why": ["حتى نصف الليل", "Until the middle of the night"],
    "ishaNeed": ["العشاء · وقت الاضطرار", "Isha · necessity time"],
    "ishaNeed.why": ["من نصف الليل حتى الفجر، لا تؤخَّر إليه إلا لعذر", "Midnight to Fajr: only with an excuse"],
    "q.fajr": ["وَوَقْتُ صَلَاةِ الصُّبْحِ مِنْ طُلُوعِ الْفَجْرِ. مَا لَمْ تَطْلُعِ الشَّمْسُ", "وَوَقْتُ صَلَاةِ الصُّبْحِ مِنْ طُلُوعِ الْفَجْرِ. مَا لَمْ تَطْلُعِ الشَّمْسُ"],
    "src.fajr": ["مسلم 612", "Muslim 612"],
    "q.afterFajr": ["لَا صَلَاةَ بَعْدَ الصُّبْحِ حَتَّى تَرْتَفِعَ الشَّمْسُ", "لَا صَلَاةَ بَعْدَ الصُّبْحِ حَتَّى تَرْتَفِعَ الشَّمْسُ"],
    "src.afterFajr": ["البخاري 586", "al-Bukhari 586"],
    "q.sunrise": ["حِينَ تَطْلُعُ الشَّمْسُ بَازِغَةً حَتَّى تَرْتَفِعَ", "حِينَ تَطْلُعُ الشَّمْسُ بَازِغَةً حَتَّى تَرْتَفِعَ"],
    "src.sunrise": ["مسلم 831", "Muslim 831"],
    "q.duha": ["ثُمَّ صَلِّ. فَإِنَّ الصَّلَاةَ مَشْهُودَةٌ مَحْضُورَةٌ. حَتَّى يَسْتَقِلَّ الظِّلُّ بِالرُّمْحِ", "ثُمَّ صَلِّ. فَإِنَّ الصَّلَاةَ مَشْهُودَةٌ مَحْضُورَةٌ. حَتَّى يَسْتَقِلَّ الظِّلُّ بِالرُّمْحِ"],
    "src.duha": ["مسلم 832", "Muslim 832"],
    "q.zenith": ["وَحِينَ يَقُومُ قَائِمُ الظَّهِيرَةِ حَتَّى تَمِيلَ الشَّمْسُ", "وَحِينَ يَقُومُ قَائِمُ الظَّهِيرَةِ حَتَّى تَمِيلَ الشَّمْسُ"],
    "src.zenith": ["مسلم 831", "Muslim 831"],
    "q.dhuhr": ["وَقْتُ الظُّهْرِ إِذَا زَالَتِ الشَّمْسُ", "وَقْتُ الظُّهْرِ إِذَا زَالَتِ الشَّمْسُ"],
    "src.dhuhr": ["مسلم 612", "Muslim 612"],
    "q.asr": ["وَوَقْتُ الْعَصْرِ مَا لَمْ تَصْفَرَّ الشَّمْسُ", "وَوَقْتُ الْعَصْرِ مَا لَمْ تَصْفَرَّ الشَّمْسُ"],
    "src.asr": ["مسلم 612", "Muslim 612"],
    "q.afterAsr": ["وَلَا صَلَاةَ بَعْدَ الْعَصْرِ حَتَّى تَغِيبَ الشَّمْسُ", "وَلَا صَلَاةَ بَعْدَ الْعَصْرِ حَتَّى تَغِيبَ الشَّمْسُ"],
    "src.afterAsr": ["البخاري 586", "al-Bukhari 586"],
    "q.yellow": ["وَحِينَ تَضَيَّفُ الشَّمْسُ للغروب حتى تغرب", "وَحِينَ تَضَيَّفُ الشَّمْسُ للغروب حتى تغرب"],
    "src.yellow": ["مسلم 831", "Muslim 831"],
    "q.maghrib": ["وَوَقْتُ صَلَاةِ الْمَغْرِبِ مَا لَمْ يَغِبْ الشَّفَقُ", "وَوَقْتُ صَلَاةِ الْمَغْرِبِ مَا لَمْ يَغِبْ الشَّفَقُ"],
    "src.maghrib": ["مسلم 612", "Muslim 612"],
    "q.isha": ["وَوَقْتُ صَلَاةِ الْعِشَاءِ إِلَى نِصْفِ اللَّيْلِ الأَوْسَطِ", "وَوَقْتُ صَلَاةِ الْعِشَاءِ إِلَى نِصْفِ اللَّيْلِ الأَوْسَطِ"],
    "src.isha": ["مسلم 612", "Muslim 612"],
    "q.ishaNeed": ["إِنَّمَا التَّفْرِيطُ عَلَى مَنْ لَمْ يُصَلِّ الصَّلَاةَ حَتَّى يَجِيءَ وَقْتُ الصَّلَاةِ الأُخْرَى", "إِنَّمَا التَّفْرِيطُ عَلَى مَنْ لَمْ يُصَلِّ الصَّلَاةَ حَتَّى يَجِيءَ وَقْتُ الصَّلَاةِ الأُخْرَى"],
    "src.ishaNeed": ["مسلم 681", "Muslim 681"],
    "q.lastThird": ["حِينَ يَبْقَى ثُلُثُ اللَّيْلِ الْآخِرُ، يَقُولُ: مَنْ يَدْعُونِي فَأَسْتَجِيبَ لَهُ", "حِينَ يَبْقَى ثُلُثُ اللَّيْلِ الْآخِرُ، يَقُولُ: مَنْ يَدْعُونِي فَأَسْتَجِيبَ لَهُ"],
    "src.lastThird": ["البخاري 1145", "al-Bukhari 1145"],
    "s.duha": ["الضحى · نافلة", "Duha"],
    "s.dhuhr": ["الظهر", "Dhuhr"],
    "s.asr": ["اختيار", "Chosen"],
    "s.maghrib": ["المغرب", "Maghrib"],
    "s.isha": ["العشاء · اختيار", "Isha · chosen"],
    "s.ishaNeed": ["اضطرار", "Necessity"],
    "s.fajr": ["الفجر", "Fajr"],
    "half": ["نصف الليل", "Midnight"],
    "lastThird": ["الثلث الآخر", "Last third"],
    "lastThird.row": ["الثلث الآخر من الليل", "Last third of the night"],
    "lastThird.why": ["وقت قيام الليل", "The time for night prayer"],
    "c.sunrise": ["نهي · الشروق", "Sunrise"],
    "c.zenith": ["نهي · الزوال", "Zenith"],
    "c.yellow": ["نهي · الاصفرار", "Yellowing"],
    "sunUp": ["ارتفاع الشمس", "Sun up"],
    "yellowing": ["الاصفرار", "Yellowing"],
    "zenithMark": ["الزوال", "Zenith"],
    "pageDuha": ["الشروق والضحى", "Sunrise & Duha"],
    "chosen": ["وقت الاختيار", "Chosen time"],
    "need": ["وقت الاضطرار", "Necessity time"],
    "needForbidden": ["وقت الاضطرار · نهي", "Necessity · forbidden"],
    "left": ["باقٍ %s", "%s left"],
    "until": ["حتى %s", "until %s"],
    "from": ["من %s", "from %s"],
    "passed": ["مضى اليوم", "Passed today"],
    "nowAt": ["الآن %s", "Now %s"],
    "leftUntil": ["باقٍ، حتى %s", "left, until %s"],
    "r.now": ["نهي الآن %s، حتى %s", "Forbidden now, %s, until %s"],
    "r.next": ["لا نهي الآن · التالي %s، %s", "Not forbidden now · next %s, %s"],
    "r.afterFajr": ["بعد صلاة الفجر", "after Fajr prayer"],
    "r.sunrise": ["عند الشروق", "at sunrise"],
    "r.zenith": ["عند الزوال", "at the zenith"],
    "r.afterAsr": ["بعد صلاة العصر", "after Asr prayer"],
    "r.yellow": ["عند اصفرار الشمس", "as the sun yellows"],
    "look0": ["نصف دائرة", "Half circle"],
    "look1": ["صلاة بصلاة", "One prayer at a time"],
    "look2": ["شريط اليوم", "Day band"],
    "hintLook": ["OK  الشكل التالي: %s", "OK  Next look: %s"],
    "hintMoveLR": ["\u200e◀ ▶\u200e  التنقّل", "◀ ▶  Move"],
    "hintPrayer": ["\u200e◀ ▶\u200e  الصلاة السابقة والتالية", "◀ ▶  Previous and next prayer"],
    "hintBack": ["رجوع  مواقيت اليوم", "Back  Today's prayers"],
    "hintNow": ["رجوع  الآن", "Back  Now"],
    "hintDetails": ["تفاصيل اليوم: أوقات النهي والاختيار", "Day in detail: forbidden and chosen times"]
  };

  /** A day-in-detail string; each %s is filled in turn from the arguments, in this screen's digits. */
  T.day = function (key) {
    var v = DAY[key], s = this.lang === 'id' && DAY_ID[key] || (v ? v[this.ar ? 0 : 1] : key), args = Array.prototype.slice.call(arguments, 1), i = 0;
    return this.d(s.replace(/%s/g, function () { return args[i++]; }));
  };

  // LG: Gregorian dates as Android's SimpleDateFormat("EEEE d MMMM yyyy") gives them (ar-EG, en-GB).
  T.weekdays = function () {
    return this.ar ? ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']
                   : ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  };
  T.months = function () {
    return this.ar ? ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر']
                   : ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  };

  // ---------------------------------------------------------------- adjusting the times (Settings → Prayer times)

  /** Home while the TV's clock isn't set yet (after a power cut, until LG's time server answers). */
  T.tryAgain = function () { return this.ar ? 'حاول مجددًا' : 'Try again'; };
  /** Home's countdown to Ramadan, from 1 Rajab: one and two in words, 3-10 أيام, 11 and up يومًا. */
  T.ramadanIn = function (days) {
    if (!this.ar) return days === 1 ? 'Ramadan tomorrow' : this.d('Ramadan in ' + days + ' days');
    if (days === 1) return 'رمضان غدًا';
    if (days === 2) return 'رمضان بعد يومين';
    return this.d('رمضان بعد ' + days + (days <= 10 ? ' أيام' : ' يومًا'));
  };
  // The TV's clock still isn't set a minute after the launcher opened.
  T.clockWrongTitle = function () { return this.ar ? 'ساعة التلفاز غير مضبوطة' : "The TV's clock isn't set"; };
  T.clockWrongBody = function () {
    return this.ar ? 'توقفت مواقيت الصلاة والأذان حتى تُضبط. يضبطها التلفاز وحده حين يتصل بالإنترنت، أو تُضبط يدويًا من إعداداته.'
      : 'Prayer times and the adhan are paused until it is. The TV sets it by itself once it is online, or set it by hand in its settings.';
  };
  T.clockSet = function () { return this.ar ? 'إعدادات التلفاز' : 'TV settings'; };
  // Settings → Reminders: the TV on from standby for the adhan (LG's On Timer, set by the boot script).
  T.wakeRow = function () { return this.ar ? 'تشغيل التلفاز للأذان' : 'Turn the TV on for the adhan'; };
  T.wakeHelp = function () {
    return this.ar ? 'يعمل وحده من وضع الاستعداد ليؤذّن، ثم يعود إليه' : 'From standby, by itself, and back to standby after it';
  };
  T.wakeTaken = function () {
    return this.ar ? 'لا يعمل: مؤقت التشغيل في إعدادات LG مستخدم' : "Not working: LG's own On Timer is in use";
  };
  T.restartOnce = function () { return this.ar ? 'أعد تشغيل التلفاز مرة ليعمل هذا' : 'Restart the TV once for this to work'; };
  T.off = function () { return this.ar ? 'متوقف' : 'Off'; };
  T.wakePrayers = function () {
    return this.ar ? ['الفجر', 'الظهر / الجمعة', 'العصر', 'المغرب', 'العشاء'] : ['Fajr', "Dhuhr / Jumu'ah", 'Asr', 'Maghrib', 'Isha'];
  };
  // Settings → Display: the text size for where the viewer sits.
  T.sizeRow = function () { return this.ar ? 'حجم الشاشة والخط' : 'Screen and text size'; };
  T.sizeHelp = function () {
    return this.ar ? 'حجم الخط يُقترح من حجم الشاشة وبُعد مكان الجلوس' : 'Text size is suggested from the screen and how far you sit';
  };
  T.screenSizeRow = function () { return this.ar ? 'حجم الشاشة' : 'Screen size'; };
  T.screenSizeHelp = function () { return this.ar ? 'قطرها بالبوصة، كما على علبة التلفاز' : "Its diagonal in inches, as on the TV's box"; };
  T.screenSizeDetected = function (n) {
    return this.ar ? this.d('يقول التلفاز إن قطره ' + n + ' بوصة، ويمكن تغييره') : 'The TV says it is ' + n + '″; change it if not';
  };
  /** Without isolates: Chromium 68 turned the digits round inside them («″23» for 32″). A choice is its own ltr box. */
  T.inches = function (n, andUp) { return this.d(n + '″' + (andUp ? '+' : '')); };
  T.distanceRow = function () { return this.ar ? 'بُعد مكان الجلوس' : 'Seat distance'; };
  T.distanceHelp = function () { return this.ar ? 'من الشاشة، تقريبًا' : 'From the screen, roughly'; };
  T.meters = function (n, andUp) {
    if (this.ar) return this.d(n + ' م') + (andUp ? ' فأكثر' : '');
    return n + (andUp ? '+' : '') + ' m';
  };
  T.textSizeRow = function () { return this.ar ? 'حجم الخط' : 'Text size'; };
  T.textSizes = function () { return this.ar ? ['عادي', 'كبير', 'الأكبر'] : ['Normal', 'Large', 'Largest']; };
  T.textSizeHelp = function (s) {
    return (this.ar ? 'المقترح لهذه الشاشة والمسافة: ' : 'Suggested for this screen and distance: ') + s;
  };
  T.homePreview = function () { return this.ar ? 'معاينة الرئيسية' : 'Home preview'; };
  // Updates: Settings' section, Home's chip and its card.
  T.sectionUpdates = function () { return this.ar ? 'التحديثات' : 'Updates'; };
  T.version = function (v) { return this.eastern ? this.d(v).replace(/\./g, '٫') : v; };
  T.updateRow = function () { return this.ar ? 'تحديث أفنون' : 'Afnon updates'; };
  T.updateOffer = function (v) { return this.ar ? 'الإصدار ' + this.version(v) + ' متاح' : 'Version ' + v + ' is out'; };
  T.updateChip = function (v) { return (this.ar ? 'تحديث ' : 'Update ') + this.version(v); };
  T.updateNow = function () { return this.ar ? 'تحديث الآن' : 'Update now'; };
  T.updateLater = function () { return this.ar ? 'لاحقًا' : 'Later'; };
  T.updateState = function (s) {
    switch (s) {
      case 'checking': return this.ar ? 'جارٍ التحقّق…' : 'Checking…';
      case 'latest': return this.ar ? 'محدَّث' : 'Up to date';
      case 'downloading': return this.ar ? 'جارٍ التنزيل…' : 'Downloading…';
      case 'installing': return this.ar ? 'جارٍ التثبيت…' : 'Installing…';
      case 'offline': case 'failed': case 'deaf': return this.tryAgain();
      default: return this.ar ? 'تحقّق' : 'Check';
    }
  };
  T.updateHelp = function (s, have, latest) {
    var now = (this.ar ? 'الإصدار ' : 'Version ') + this.version(have);
    switch (s) {
      case 'latest': return this.ar ? now + ' هو الأحدث' : now + ' is the latest';
      case 'available': return now + this.sep() + this.updateOffer(latest);
      case 'downloading': case 'installing': return this.ar ? 'يعود أفنون وحده بعد التثبيت' : 'Afnon comes back by itself once installed';
      case 'offline': return this.ar ? 'تعذّر الوصول إلى GitHub، تحقّق من الإنترنت' : "Couldn't reach GitHub; check the internet";
      case 'failed': return this.ar ? 'لم يكتمل التحديث' : "The update didn't finish";
      case 'deaf': return this.restartOnce();
      default: return now;
    }
  };
  T.updateAutoRow = function () { return this.ar ? 'التحديث التلقائي' : 'Update by itself'; };
  T.updateAutoHelp = function (on) {
    if (on) return this.ar ? 'يُثبَّت الجديد وحده حين لا يكون أفنون على الشاشة' : 'New versions install when Afnon is not on screen';
    return this.ar ? 'يظهر الجديد في الرئيسية، ولا يُثبَّت إلا باختيارك' : 'Home shows a new version; nothing installs until you choose';
  };
  T.channelRow = function () { return this.ar ? 'قناة التحديث' : 'Update channel'; };
  T.channels = function () { return this.ar ? ['ثابتة', 'تجريبية'] : ['Stable', 'Test']; };
  T.channelHelp = function (dev) {
    if (dev) return this.ar ? 'نسخ الاختبار أيضًا، قبل صدورها للجميع' : 'Test versions too, before everyone gets them';
    return this.ar ? 'الإصدارات المكتملة فقط' : 'Finished releases only';
  };
  T.settingTime = function () { return this.ar ? 'جارٍ ضبط الوقت…' : 'Setting the time…'; };
  T.sectionAdjust = function () { return this.ar ? 'تعديل المواقيت' : 'Adjust the times'; };
  /** A time's adjustment between its − and + buttons: "+2", "0", "-3" (minutes). */
  T.minutesSigned = function (n) { return this.d(n > 0 ? '+' + n : String(n)); };
  /** Under each time's name: what it is today with the adjustment, and what the buttons do. */
  T.adjustTimeHelp = function (time) {
    return this.d(this.ar ? 'اليوم ' + time + ' · بالدقائق، حتى 30 قبله أو بعده'
                          : 'Today ' + time + ' · in minutes, up to 30 earlier or later');
  };
  // Settings keys (the TCL build's fix): the arrows only move, OK edits, then OK saves or Back cancels.
  T.hintEdit = function () { return this.ar ? 'OK  تعديل' : 'OK  Edit'; };
  T.hintSwitch = function () { return this.ar ? 'OK  تشغيل/إيقاف' : 'OK  On/Off'; };
  T.hintSave = function () { return this.ar ? 'OK  حفظ' : 'OK  Save'; };
  T.hintBackCancel = function () { return this.ar ? 'رجوع  إلغاء' : 'Back  Cancel'; };
  T.saved = function () { return this.ar ? '✓  تم الحفظ' : '✓  Saved'; };

  // ---------------------------------------------------------------- launcher: Home's apps and All apps (Text.java)

  T.loadingApps = function () { return this.ar ? 'جارٍ التحميل…' : 'Loading…'; };
  T.fav = function () { return this.ar ? 'المفضلة' : 'FAVOURITES'; };
  T.more = function () { return this.ar ? 'المزيد' : 'MORE'; };
  /** Home's tile: the label over the count. */
  T.all = function (n) { return this.d((this.ar ? 'كل التطبيقات' : 'All apps') + '\n' + n); };
  T.hintApps = function () { return this.ar ? '◀  التطبيقات' : '▶  Apps'; };
  T.hintMore = function () { return this.ar ? '▼  المزيد' : '▼  More'; };
  T.hintFavs = function () { return this.ar ? '▲  المفضلة' : '▲  Favourites'; };
  T.open = function (app) { return this.ar ? 'فتح ' + app : 'Open ' + app; };
  T.network = function () { return this.ar ? 'إعدادات الشبكة' : 'Network settings'; };
  T.wired = function () { return this.ar ? 'سلكي' : 'Wired'; };
  T.allTitle = function () { return this.ar ? 'كل التطبيقات' : 'All apps'; };
  /** "Asr in", followed by the countdown. */
  T.chip = function (prayer) { return this.ar ? prayer + ' بعد' : prayer + ' in'; };
  T.favNote = function (position) {
    var ord = ['الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس'];
    return this.ar ? 'في المفضلة · ' + ord[position - 1] : this.d('In favourites · position ' + position);
  };
  T.notFav = function () { return this.ar ? 'اضغط مطولًا على OK لوضعه في المفضلة' : 'Hold OK to put it in favourites'; };
  T.hintHold = function () { return this.ar ? 'اضغط OK مطولًا  ترتيب المفضلة أو الحذف' : 'Hold OK  Arrange or uninstall'; };
  T.moveEarlier = function () { return this.ar ? 'تقديمه في المفضلة' : 'Move earlier in favourites'; };
  T.moveLater = function () { return this.ar ? 'تأخيره في المفضلة' : 'Move later in favourites'; };
  T.putInPlaceOf = function (app) { return this.ar ? 'ضعه في المفضلة مكان ' + app : 'Put in favourites instead of ' + app; };
  T.addFav = function () { return this.ar ? 'أضفه إلى المفضلة' : 'Add to favourites'; };
  T.removeFav = function () { return this.ar ? 'أزله من المفضلة' : 'Remove from favourites'; };
  T.uninstall = function () { return this.ar ? 'إلغاء تثبيت التطبيق' : 'Uninstall'; };
  // LG: Android asks to confirm by itself; here the launcher does.
  T.uninstallAsk = function (app) { return this.ar ? 'إلغاء تثبيت ' + app + '؟' : 'Uninstall ' + app + '?'; };
  /** The two answers name what happens: «إلغاء» beside «إلغاء التثبيت» would read alike. */
  T.uninstallAnswers = function () { return this.ar ? ['إبقاء التطبيق', 'إلغاء التثبيت'] : ['Keep it', 'Uninstall']; };
  T.uninstalling = function (app) { return this.ar ? 'جارٍ إلغاء تثبيت ' + app + '…' : 'Uninstalling ' + app + '…'; };
  T.uninstallFailed = function (app) { return this.ar ? 'لم يُلغَ تثبيت ' + app : app + ' was not uninstalled'; };
  /** The same as allTitle on Home's tile, which is narrow. */
  T.allShort = function () { return this.allTitle(); };
  /** LG: names for the TV's own apps where its list has none in Arabic (Apps.AR_NAMES). */
  T.appName = function (id, title) {
    var ar = {
      'youtube.leanback.v4': 'يوتيوب', 'net.mbc.shahid-lgapp': 'شاهد', 'com.webos.app.browser': 'المتصفح',
      'com.webos.app.livetv': 'التلفاز', 'com.palm.app.settings': 'الإعدادات',
      'com.webos.app.photovideo': 'الصور والفيديو', 'com.webos.app.music': 'الموسيقى',
      'com.webos.app.discovery': 'متجر LG', 'com.webos.app.hdmi1': 'HDMI 1', 'com.webos.app.hdmi2': 'HDMI 2',
      'com.webos.app.hdmi3': 'HDMI 3'
    };
    var en = { 'net.mbc.shahid-lgapp': 'Shahid', 'com.webos.app.hdmi1': 'HDMI 1',
      'com.webos.app.hdmi2': 'HDMI 2', 'com.webos.app.hdmi3': 'HDMI 3' };
    if (this.ar && ar[id]) return ar[id];
    return en[id] || title || id;
  };

  /** A city's name, and its country's, in this language (c: Prayer.CITIES). */
  T.cityOf = function (c) { return this.ar ? c.ar : c.en; };
  T.countryOf = function (c) { return this.ar ? c.countryAr : c.countryEn; };

  // ---------------------------------------------------------------- shared formatting (Screen.java)

  function two(n) { return n < 10 ? '0' + n : String(n); }

  /** mm:ss under an hour; above it h:mm:ss, or h:mm without seconds. Western digits; pass through d(). */
  Text.duration = function (seconds, withSeconds) {
    var h = Math.floor(seconds / 3600), m = Math.floor((seconds % 3600) / 60), s = seconds % 60;
    if (h === 0) return two(m) + ':' + two(s);
    return withSeconds ? h + ':' + two(m) + ':' + two(s) : h + ':' + two(m);
  };

  /** As duration without seconds, rounded up to the minute as Home's arch is, so no two places disagree. */
  Text.durationUp = function (seconds) {
    return Text.duration(seconds >= 3600 ? Math.ceil(seconds / 60) * 60 : seconds, false);
  };

  /** Seconds from now until a moment, rounded up, never negative (Screen.secondsUntil). */
  Text.secondsUntil = function (whenMs, nowMs) {
    return Math.max(0, Math.floor((whenMs - nowMs + 999) / 1000));
  };

  /**
   * A clock time from a wall Date (UTC fields are the local time): {hm, marker}; marker is empty in 24-hour.
   * In 12-hour the page draws the marker (ص/م, AM/PM) smaller, as Android's RelativeSizeSpan does.
   */
  T.clockParts = function (wall, h24) {
    var h = wall.getUTCHours(), m = wall.getUTCMinutes();
    if (h24) return { hm: this.d(two(h) + ':' + two(m)), marker: '' };
    var h12 = h % 12 === 0 ? 12 : h % 12;
    return { hm: this.d(h12 + ':' + two(m)), marker: this.ampm(h < 12) };
  };
  /** The same as running text: "3:52 م". */
  T.clock = function (wall, h24) {
    var p = this.clockParts(wall, h24);
    return p.marker ? p.hm + ' ' + p.marker : p.hm;
  };

  /** "Wednesday 21 October 2026" in the screen's language and digits, from a wall Date. */
  T.gregorian = function (wall) {
    return this.d(this.weekdays()[wall.getUTCDay()] + ' ' + wall.getUTCDate() + ' ' + this.months()[wall.getUTCMonth()] + ' ' + wall.getUTCFullYear());
  };
  /** The Gregorian date without its weekday: the weekday goes with the Hijri date, which turns at Maghrib. */
  T.gregorianDate = function (wall) {
    if (this.us) return this.months()[wall.getUTCMonth()] + ' ' + this.d(wall.getUTCDate() + ', ' + wall.getUTCFullYear());
    return this.d(wall.getUTCDate() + ' ' + this.months()[wall.getUTCMonth()] + ' ' + wall.getUTCFullYear());
  };

  // ---------------------------------------------------------------- American English

  /** The strings with a word that American English spells differently, when the city is in the United States. */
  var US = ['fav', 'hintFavs', 'favNote', 'notFav', 'moveEarlier', 'moveLater', 'putInPlaceOf', 'addFav', 'removeFav',
    'nightHelp', 'themeRow', 'themeHelp', 'themeNight', 'favIconsRow'];
  function american(f) {
    return function () {
      return f.apply(this, arguments).replace(/avourite/g, 'avorite').replace(/AVOURITE/g, 'AVORITE').replace(/olour/g, 'olor');
    };
  }

  // ---------------------------------------------------------------- Bahasa Indonesia

  /** By their English name; the rest keep it. */
  var ID_COUNTRIES = { 'Egypt': 'Mesir', 'Saudi Arabia': 'Arab Saudi', 'UAE': 'Uni Emirat Arab', 'Jordan': 'Yordania',
    'Palestine': 'Palestina', 'Syria': 'Suriah', 'Iraq': 'Irak', 'Yemen': 'Yaman', 'Morocco': 'Maroko', 'Canada': 'Kanada',
    'United States': 'Amerika Serikat', 'United Kingdom': 'Inggris', 'Turkey': 'Turki', 'Germany': 'Jerman',
    'Switzerland': 'Swiss', 'Spain': 'Spanyol', 'South Korea': 'Korea Selatan', 'South Africa': 'Afrika Selatan',
    'Singapore': 'Singapura', 'New Zealand': 'Selandia Baru', 'Netherlands': 'Belanda', 'Maldives': 'Maladewa',
    'Japan': 'Jepang', 'Italy': 'Italia', 'France': 'Prancis', 'Bosnia and Herzegovina': 'Bosnia dan Herzegovina',
    'Belgium': 'Belgia' };
  var ID_CITIES = { 'Cairo': 'Kairo', 'Alexandria': 'Iskandariah', 'Jerusalem': 'Yerusalem', 'Damascus': 'Damaskus',
    'Baghdad': 'Bagdad', 'Kuwait City': 'Kota Kuwait', 'Singapore': 'Singapura' };

  /** The day in detail (DAY), by key; a key left out (the hadiths, in Arabic) is the same as in English. */
  var DAY_ID = {
    "title": "Rincian hari ini", "open": "Rincian",
    "fajr": "Waktu Subuh", "fajr.why": "Dari terbit fajar sadik sampai matahari terbit",
    "afterFajr": "Terlarang setelah Subuh", "afterFajr.why": "Tidak ada salat sunah setelah Subuh sampai matahari terbit",
    "sunrise": "Terlarang saat matahari terbit",
    "sunrise.why": "Dari terbit sampai matahari setinggi tombak · ≈ 15 mnt, perkiraan Ibnu Utsaimin",
    "duha": "Duha", "duha.why": "Tidak ada salat wajib; salat sunah boleh",
    "zenith": "Terlarang saat istiwa",
    "zenith.why": "Saat matahari tepat di puncak sampai tergelincir · ≈ 10 mnt, perkiraan Ibnu Utsaimin",
    "dhuhr": "Waktu Zuhur", "dhuhr.why": "Dari matahari tergelincir sampai masuk Asar",
    "asr": "Asar · waktu ikhtiar", "asr.why": "Kerjakan sebelum matahari menguning",
    "afterAsr": "Terlarang setelah Asar", "afterAsr.why": "Tidak ada salat sunah setelah Asar sampai matahari terbenam",
    "yellow": "Asar · waktu darurat",
    "yellow.why": "Waktu terlarang: menunda Asar sampai sini hanya karena uzur · mulai saat matahari setinggi tombak, ≈ 15 mnt",
    "maghrib": "Waktu Magrib", "maghrib.why": "Dari matahari terbenam sampai hilang mega merah",
    "isha": "Isya · waktu ikhtiar", "isha.why": "Sampai tengah malam",
    "ishaNeed": "Isya · waktu darurat", "ishaNeed.why": "Tengah malam sampai Subuh: hanya karena uzur",
    "s.duha": "Duha", "s.dhuhr": "Zuhur", "s.asr": "Ikhtiar", "s.maghrib": "Magrib", "s.isha": "Isya · ikhtiar",
    "s.ishaNeed": "Darurat", "s.fajr": "Subuh",
    "half": "Tengah malam", "lastThird": "Sepertiga akhir", "lastThird.row": "Sepertiga malam terakhir",
    "lastThird.why": "Waktu salat malam", "c.sunrise": "Terbit", "c.zenith": "Istiwa", "c.yellow": "Menguning",
    "sunUp": "Matahari naik", "yellowing": "Menguning", "zenithMark": "Istiwa", "pageDuha": "Terbit & Duha",
    "chosen": "Waktu ikhtiar", "need": "Waktu darurat", "needForbidden": "Darurat · terlarang",
    "left": "sisa %s", "until": "hingga %s", "from": "dari %s", "passed": "Sudah lewat", "nowAt": "Kini %s",
    "leftUntil": "tersisa, hingga %s", "r.now": "Kini terlarang, %s, hingga %s", "r.next": "Tidak terlarang · berikutnya %s, %s",
    "r.afterFajr": "setelah Subuh", "r.sunrise": "saat terbit", "r.zenith": "saat istiwa", "r.afterAsr": "setelah Asar",
    "r.yellow": "saat menguning", "look0": "Setengah lingkaran", "look1": "Salat demi salat", "look2": "Pita hari",
    "hintLook": "OK  Tampilan berikutnya: %s", "hintMoveLR": "◀ ▶  Pindah", "hintPrayer": "◀ ▶  Salat sebelum dan sesudahnya",
    "hintBack": "Kembali  Jadwal hari ini", "hintNow": "Kembali  Kini", "hintDetails": "Rincian: waktu terlarang dan waktu ikhtiar"
  };

  function say(s) { return function () { return s; }; }
  /**
   * Afnon's TextId.java (by cakarip), and the LG version's own strings in the same words: prayers and months as Kemenag
   * and KBBI spell them. What's new, the stations and the adhan voices stay in English, as there. The hadiths' meanings are
   * translated from the Arabic quoted in fastVirtue; the day in detail shows its hadiths in Arabic in every language.
   */
  var ID = {
    cityOf: function (c) { return ID_CITIES[c.en] || c.en; },
    countryOf: function (c) { return ID_COUNTRIES[c.countryEn] || c.countryEn; },
    ref: function () { return this.d('QS An-Nisa 4:103'); },
    nextPrayer: say('SALAT BERIKUTNYA'), today: say('Hari ini & Kiblat'), settings: say('Pengaturan'),
    fav: say('FAVORIT'), more: say('LAINNYA'), adhanAt: say('Azan pukul'), nowTag: say('KINI'), nextTag: say('BERIKUT'),
    jumuahLabel: say('SALAT JUMAT'), jumuah: say('Jumat'), kahf: say('Surah Al-Kahfi hari ini'), kahfShort: say('Al-Kahfi hari ini'),
    iftarIn: say('BERBUKA DALAM'), iftar: say('Berbuka'), iftarTag: say('BERBUKA'), suhoorTag: say('IMSAK'),
    suhoorTomorrow: function (time) { return this.d('Sahur besok hingga ' + time); },
    suhoorEnds: function (time) { return this.d('Sahur hingga ' + time); },
    ramadanIn: function (days) { return days === 1 ? 'Ramadan besok' : this.d('Ramadan ' + days + ' hari lagi'); },
    hintApps: say('▶  Aplikasi'), hintMore: say('▼  Lainnya'), hintFavs: say('▲  Favorit'),
    open: function (app) { return 'Buka ' + app; },
    network: say('Pengaturan jaringan'), wired: say('Kabel'),
    inMinutes: function (minutes, hm) { return minutes >= 60 ? this.in(hm) : this.d('dalam ' + minutes + ' mnt'); },
    in: function (duration) { return this.d('dalam ' + duration); },
    apLabel: say('SALAT SEGERA TIBA'),
    apTitle: function (prayer, minutes, hm) {
      return minutes < 60 ? this.d(prayer + ' dalam ' + minutes + ' menit') : prayer + ' ' + this.inMinutes(minutes, hm);
    },
    apSub: function (time, silent) { return this.adhanLine(time, silent) + ' · Kembali untuk menutup'; },
    adhanLine: function (time, silent) { return this.d(silent ? time + ' · ' + this.bell(false) : 'Azan ' + time); },
    apOk: say('Oke'), nowLabel: say('TELAH MASUK WAKTU'), play: say('Putar azan'), stop: say('Hentikan azan'), dismiss: say('Tutup'),
    toastReminder: function (prayer, minutes, hm, time, silent) { return this.apTitle(prayer, minutes, hm) + this.sep() + this.adhanLine(time, silent); },
    toastNow: function (prayer, time) { return 'Telah masuk waktu ' + prayer + this.sep() + this.d(time); },
    radio: say('Radio'),
    stationWhere: function (s) {
      if (s.reciter) return this.d('Tilawah 24 jam');
      return this.d({ jordan: 'Yordania', ksa_quran: 'Arab Saudi', ksa_nida: 'Arab Saudi' }[s.id] || s.whereEn);
    },
    stationRow: say('Stasiun'), stationGroups: function () { return ["Radio Al-Qur'an", 'Qari']; },
    radioStatus: function (s) {
      return ['Mati', 'Menghubungkan…', 'Mengudara', 'Siaran terputus · mencoba lagi', 'Dijeda untuk azan'][s] || 'Mati';
    },
    radioPlay: say('Putar'), radioStop: say('Hentikan'), screenOff: say('Matikan layar'),
    live: say('Langsung'), liveTitle: say('Makkah & Madinah'),
    liveStatus: function (s, dropped) {
      if (s === 1 && dropped) return 'Terputus, menghubungkan lagi…';
      return s === 2 ? 'Mengudara' : s === 3 ? 'Siaran langsung tidak bisa diputar' : 'Menghubungkan…';
    },
    hintLive: say('▶  Langsung'), hintAppsDown: say('▼  Aplikasi'), hintBackLive: say('Kembali  Langsung'),
    fullScreen: say('Layar penuh'), fullScreenHint: say('Kembali untuk keluar dari layar penuh     ▲▼  Kualitas'), quality: say('Kualitas'),
    screenOffNote: function () { return this.d('Layar mati, radio tetap diputar · tekan tombol apa saja untuk kembali'); },
    radioDarkRow: say('Matikan layar saat mendengarkan'), radioDarkHelp: say('Radio tetap diputar'),
    radioDarkChoices: function () { return ['Screensaver', '+15 mnt', 'Tidak']; },
    allowPanel: say('Agar Afnon bisa mematikan layar, pilih izinkan pada pesan TV (sekali saja)'),
    radioNoteLg: function () { return this.d('Diputar selama Afnon terbuka · berhenti saat Anda keluar'); },
    hintClose: say('Kembali  Tutup'), sectionRadio: say('Radio'),
    radioRowHelp: function (s) { return this.stationWhere(s) + ' · perlu internet'; },
    afterAdhanRow: say('Setelah azan'), afterAdhanHelp: say('Radio dan siaran langsung dijeda selama azan, lalu…'),
    afterAdhanChoices: function () { return ['Lanjut', 'Tetap mati']; },
    nowHint: function (minutes) {
      return this.d('Kembali untuk menutup · tertutup sendiri setelah ' + (minutes === 0 ? 'azan' : minutes + ' mnt'));
    },
    callCloseRow: say('Tutup layar azan'), callCloseHelp: say('Lalu kembali ke tontonan Anda'),
    callCloseChoices: function () { return ['Setelah azan', '1 mnt', '5 mnt', '10 mnt']; },
    voiceRow: say('Suara azan'), voiceHelp: say('Semua salat kecuali Subuh · diputar saat Anda bergerak di daftar'),
    fajrVoiceRow: say('Azan Subuh'), fajrVoiceHelp: say('Sebaiknya yang memuat “salat lebih baik daripada tidur”'),
    back: say('Kembali'), cancel: say('Batal'), openApps: say('Aplikasi terbuka'), closeAll: say('Tutup semua'),
    hintOpenApps: say('Kembali  Aplikasi terbuka'), noOpenApps: say('Tidak ada aplikasi yang terbuka'), hintOpen: say('OK  Buka'),
    allShort: say('Aplikasi'), allTitle: say('Semua aplikasi'), chip: function (prayer) { return prayer + ' dalam'; },
    favNote: function (position) { return this.d('Di favorit · posisi ' + position); },
    notFav: say('Tahan OK untuk menjadikannya favorit'), hintHold: say('Tahan OK  Atur atau copot'),
    moveEarlier: say('Majukan di favorit'), moveLater: say('Mundurkan di favorit'),
    putInPlaceOf: function (app) { return 'Jadikan favorit menggantikan ' + app; },
    addFav: say('Tambahkan ke favorit'), removeFav: say('Hapus dari favorit'), uninstall: say('Copot pemasangan'),
    uninstallAsk: function (app) { return 'Copot ' + app + '?'; },
    uninstallAnswers: function () { return ['Biarkan', 'Copot']; },
    uninstalling: function (app) { return 'Mencopot ' + app + '…'; },
    uninstallFailed: function (app) { return app + ' tidak tercopot'; },
    dayTitle: say('Jadwal salat hari ini'), home: say('Beranda'),
    school: function (m) { return m === 'hanafi' ? 'Asar: Hanafi' : "Asar: jumhur (Syafi'i)"; },
    methodName: function (m) {
      return { UMM_AL_QURA: 'Umm al-Qura, Makkah', MUSLIM_WORLD_LEAGUE: 'Liga Muslim Dunia', KARACHI: 'Universitas Ilmu-Ilmu Islam, Karachi',
        DUBAI: 'Dubai', KUWAIT: 'Kuwait', QATAR: 'Qatar', NORTH_AMERICA: 'ISNA, Amerika Utara', MOON_SIGHTING_COMMITTEE: 'Moonsighting Committee',
        SINGAPORE: 'Singapura (MUIS)', OMAN_AWQAF: 'Kementerian Wakaf dan Urusan Agama, Oman',
        MOROCCO_HABOUS: 'Kementerian Habous dan Urusan Islam, Maroko' }[m] || 'Otoritas Survei Umum Mesir';
    },
    methodAngles: function (a) {
      var names = this.prayerNames(), extra = '';
      if (a.add[0] && a.add[0] === a.add[1] && a.add[0] === a.add[2]) extra = ' · Zuhur, Asar, Magrib +' + a.add[0] + ' mnt';
      else a.add.forEach(function (n, i) { if (n) extra += ' · ' + names[2 + i] + ' +' + n + ' mnt'; });
      return this.d('Subuh ' + a.fajr + '° · ' + (a.interval > 0 ? 'Isya ' + a.interval + ' mnt setelah Magrib' +
        (a.ummAlQura ? ' (120 saat Ramadan)' : '') : 'Isya ' + a.isha + '°') + extra);
    },
    sectionPrayer: say('Jadwal salat'), sectionAdjust: say('Sesuaikan waktu'), sectionReminders: say('Pengingat & azan'),
    sectionDisplay: say('Tampilan & bahasa'), sectionNews: say('Yang baru'), sectionUpdates: say('Pembaruan'),
    adjustTimeHelp: function (time) { return this.d('Hari ini ' + time + ' · dalam menit, hingga 30 lebih awal atau lebih lambat'); },
    newsVersion: function (v) { return 'Versi ' + this.version(v); },
    preview: say('Asar dengan pengaturan ini'), location: say('Lokasi'), country: say('Negara'), region: say('Wilayah'),
    regions: function () { return ['Dunia Arab', 'Asia', 'Eropa', 'Amerika', 'Afrika', 'Oseania']; },
    locationHelp: function (lat, lng) {
      return this.d(Math.abs(lat).toFixed(2) + '° ' + (lat >= 0 ? 'LU' : 'LS') + ' · ' + Math.abs(lng).toFixed(2) + '° ' +
        (lng >= 0 ? 'BT' : 'BB') + ' · dipilih dari daftar');
    },
    method: say('Metode perhitungan'), asrSchool: say('Mazhab Asar'), asrSchoolHelp: say('Hanya mengubah waktu Asar'),
    asrSchools: function () { return ['Jumhur', 'Hanafi']; }, hijriAdjust: say('Penyesuaian tanggal Hijriah'),
    hijriToday: function (date) { return 'Hari ini: ' + date; },
    days: function (n) { return this.d((n > 0 ? '+' : '') + n + ' hari'); },
    roomHelp: say('Agar arah Kiblat dihitung dari tempat Anda duduk'), notSet: say('Belum diatur'),
    remind: say('Ingatkan sebelum salat'), remindHelp: say('Di Beranda dan di atas video'),
    remindChoices: function () { return ['5 mnt', '10 mnt', '15 mnt', '20 mnt', '30 mnt', 'Mati']; },
    remindVoiceRow: say('Pengingat suara'), remindVoiceHelp: say('Mengucapkan «حان الآن موعد صلاة …» bersama pengingat'),
    endRemindRow: say('Sebelum waktu salat habis'), endRemindHelp: say('Mengucapkan «أوشك وقت صلاة … على الانتهاء»'),
    announceRow: say('Umumkan masuk waktu'), announceHelp: say('Mengucapkan «حان الآن موعد صلاة …» saat azan salat itu dimatikan'),
    adhanRow: say('Azan'), adhanHelp: say('Diputar saat masuk waktu · bisa dimatikan per salat'),
    fastRow: say('Pengingat puasa'), fastHelp: say('Setelah tiap salat sebelumnya; Senin dan Kamis setelah Magrib'),
    fastSwitches: function () {
      return ['Ayyamul Bidh (13, 14, 15)', 'Zulhijah (1 sampai 8)', 'Hari Arafah', "Tasu'a", 'Asyura', 'Enam hari Syawal', 'Senin dan Kamis'];
    },
    fastValue: function (n, all) { return n === 0 ? 'Mati' : n === all ? 'Semua' : this.d(n + ' dari ' + all); },
    fastDetail: function (kind, day) {
      return { 1: this.d('Hari ke-' + day + ' dari 9, ditutup dengan Arafah'), 2: 'Bagi yang tidak berhaji', 3: 'Esoknya hari Asyura',
        5: 'Enam hari, berurutan atau terpisah, sampai akhir Syawal' }[kind] || null;
    },
    fastVirtue: function (kind) {
      return ['“Jika engkau berpuasa tiga hari dalam sebulan, berpuasalah pada tanggal 13, 14, dan 15.”',
        '“Tidak ada amal pada hari-hari lain yang lebih utama daripada amal pada hari-hari ini.”',
        '“Puasa hari Arafah, aku berharap kepada Allah agar menghapus dosa setahun sebelumnya dan setahun sesudahnya.”',
        '“Jika aku masih hidup sampai tahun depan, sungguh aku akan berpuasa pada hari kesembilan.”',
        '“Puasa hari Asyura, aku berharap kepada Allah agar menghapus dosa setahun sebelumnya.”',
        '“Siapa yang berpuasa Ramadan lalu mengiringinya dengan enam hari Syawal, itu seperti puasa sepanjang masa.”',
        '“Itulah hari aku dilahirkan, dan hari aku diutus, atau diturunkan wahyu kepadaku.”',
        '“Amal-amal dihadapkan pada hari Senin dan Kamis, dan aku suka amalku dihadapkan saat aku berpuasa.”'][kind] || null;
    },
    fastSource: function (kind) { return kind === 0 || kind === 7 ? 'HR at-Tirmidzi' : kind === 1 ? 'HR al-Bukhari' : 'HR Muslim'; },
    fastBoth: function (weekday) { return 'Bertepatan dengan ' + this.weekdays()[weekday] + ': satu puasa, dua niat'; },
    fastBothSource: say('“Kebaikan bertemu kebaikan”: Ibnu Baz, Fatawa Nur ala al-Darb'),
    qualityItem: function (height, bits) { return T.qualityItem.call(this, height, bits).replace('B/h', 'B/jam'); },
    fastLabel: say('PENGINGAT PUASA'), fastChip: say('Pengingat puasa'),
    fastName: function (kind, day) {
      return [day === 13 ? 'Ayyamul Bidh pertama' : day === 14 ? 'Ayyamul Bidh kedua' : 'Ayyamul Bidh terakhir', 'Puasa ' + day + ' Zulhijah',
        'Puasa Arafah', "Puasa Tasu'a", 'Puasa Asyura', 'Enam hari Syawal', 'Puasa Senin', 'Puasa Kamis'][kind];
    },
    fastTitle: function (kind, day) { return this.d(this.fastName(kind, day) + ' besok'); },
    fastHome: function (kind, day, weekday, tomorrow) {
      var weekly = kind >= 6 || weekday == null;
      return this.d(this.fastName(kind, day) + (tomorrow ? ' besok' + (weekly ? '' : ', ' + this.weekdays()[weekday]) : ' hari ini'));
    },
    language: say('Bahasa'), languageHelp: say('“TV” mengikuti bahasa TV'), digits: say('Angka'), clockRow: say('Jam'),
    clockHelp: say('“TV” mengikuti pengaturan waktu TV'), clocks: function () { return ['TV', '12 j', '24 j']; },
    themeRow: say('Warna'), themeHelp: say('Mode malam punya warnanya sendiri'),
    themeLead: say('Pilih satu per satu untuk melihat warnanya di layar sebelum disimpan'),
    themeNight: say('Mode malam sedang aktif dengan warnanya sendiri. Ini warna untuk siang hari'),
    themes: function () { return ['Lazuardi', 'Zamrud', 'Zamrud tua', 'Pirus', 'Merah anggur', 'Ungu plum', 'Hitam kiswah']; },
    nightRow: say('Mode malam'), nightHelp: say('Warna lebih tenang dan redup untuk menonton di malam hari'),
    nightOn: say('Nyalakan mode malam'), nightOff: say('Matikan mode malam'), saverRow: say('Layar redup'),
    savers: function () { return ['Salat berikutnya', "Al-Qur'an, urutan mushaf", "Al-Qur'an, urutan turunnya", 'Ayat hari ini']; },
    saverPrayerHelp: say('Waktu, tanggal, dan salat berikutnya'), saverVerseHelp: function (ref) { return 'Berlanjut dari ' + ref; },
    saverDayHelp: say('Satu ayat sepanjang hari, ayat berikutnya besok'), saverStart: say('Mulai dari'),
    saverResume: function (ref) { return 'Lanjutkan dari ' + ref; },
    saverTimeRow: say('Waktu dan salat berikutnya di bawah ayat'), saverTimeHelp: say('Jika mati, hanya ayat yang tampil'),
    favIconsRow: say('Favorit hanya ikon'), favIconsHelp: say('Nama aplikasi tampil di petunjuk bawah layar'),
    hintMove: say('▲▼  Pindah'), hintListen: say('▲▼  Dengarkan'), hintFaster: say('◀▶  Pindah lebih cepat'), hintChange: say('◀▶  Ubah nilai'), hintChoose: say('OK  Pilih'), hintBackMenu: say('Kembali  Menu'),
    hintEdit: say('OK  Ubah'), hintSwitch: say('OK  Nyala/Mati'), hintToggle: say('OK  Nyala/Mati'), hintDone: say('Kembali  Selesai'),
    hintSave: say('OK  Simpan'), hintBackCancel: say('Kembali  Batal'), saved: say('✓  Tersimpan'),
    qibla: say('KIBLAT'), north: say('▲ Utara'), qiblaHint: say('Samakan utara pada kompas dengan utara sejati'),
    bellToggle: say('Azan nyala/mati untuk salat ini'), hintBackHome: say('Kembali  Beranda'),
    bell: function (on) { return on ? 'Azan nyala' : 'Azan mati'; }, rowNow: say('sekarang'), passed: say('lewat'),
    qiblaDirection: function (bearing) { return this.octant(bearing) + ' · dari ' + this.city(); },
    octant: function (bearing) {
      return ['Utara', 'Timur laut', 'Timur', 'Tenggara', 'Selatan', 'Barat daya', 'Barat', 'Barat laut'][sector(bearing)];
    },
    qiblaRelative: function (clockwise) {
      return 'Kiblat ' + ['di depan Anda', 'di depan, ke kanan', 'di sebelah kanan Anda', 'di belakang, ke kanan', 'di belakang Anda',
        'di belakang, ke kiri', 'di sebelah kiri Anda', 'di depan, ke kiri'][sector(clockwise)];
    },
    facingLine: function (facing) { return 'Anda menghadap: ' + this.bearingLabel(facing); }, tvMarker: say('▲ TV'),
    roomButton: function (set) { return set ? 'Ubah arah ruangan' : 'Atur arah ruangan'; }, roomTitle: say('Arah ruangan'),
    roomTip: say('Berdirilah menghadap TV, buka aplikasi kompas di ponsel dan pegang mendatar di depan Anda, lalu atur ' +
      'angka di sini sesuai yang terbaca. Cukup sekali selama posisi TV tidak berubah.'),
    roomKeys: function () { return this.d('◀ ▶  5°     ▲ ▼  45°     OK  Simpan     Kembali  Batal'); },
    hintQibla: say('▶  Kiblat'), hintTimes: say('◀  Jadwal'),
    prayerNames: function () { return ['Subuh', 'Terbit', 'Zuhur', 'Asar', 'Magrib', 'Isya']; },
    hijriMonths: function () {
      return ['Muharam', 'Safar', 'Rabiulawal', 'Rabiulakhir', 'Jumadilawal', 'Jumadilakhir', 'Rajab', 'Syakban', 'Ramadan', 'Syawal',
        'Zulkaidah', 'Zulhijah'];
    },
    hijriSuffix: say(' H'),
    weekdays: function () { return ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']; },
    months: function () {
      return ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    },
    tryAgain: say('Coba lagi'), clockWrongTitle: say('Jam TV belum diatur'),
    clockWrongBody: say('Jadwal salat dan azan dijeda sampai jam diatur. TV mengaturnya sendiri setelah tersambung ke internet, ' +
      'atau atur secara manual di pengaturan TV.'),
    clockSet: say('Pengaturan TV'), settingTime: say('Mengatur waktu…'),
    wakeRow: say('Nyalakan TV untuk azan'), wakeHelp: say('Dari siaga, dengan sendirinya, lalu kembali siaga'),
    wakeTaken: say('Tidak aktif: On Timer LG sedang dipakai'), restartOnce: say('Mulai ulang TV sekali agar ini berfungsi'), off: say('Mati'),
    wakePrayers: function () { return ['Subuh', 'Zuhur / Jumat', 'Asar', 'Magrib', 'Isya']; },
    sizeRow: say('Ukuran layar dan teks'), sizeHelp: say('Ukuran teks disarankan dari ukuran layar dan jarak duduk'),
    screenSizeRow: say('Ukuran layar'), screenSizeHelp: say('Diagonalnya dalam inci, seperti di kotak TV'),
    screenSizeDetected: function (n) { return 'Menurut TV ' + n + '″; ubah jika tidak sesuai'; },
    distanceRow: say('Jarak duduk'), distanceHelp: say('Dari layar, kira-kira'), textSizeRow: say('Ukuran teks'),
    textSizes: function () { return ['Normal', 'Besar', 'Terbesar']; },
    textSizeHelp: function (s) { return 'Saran untuk layar dan jarak ini: ' + s; }, homePreview: say('Pratinjau Beranda'),
    updateRow: say('Pembaruan Afnon'), updateOffer: function (v) { return 'Versi ' + this.version(v) + ' tersedia'; },
    updateChip: function (v) { return 'Perbarui ' + this.version(v); }, updateNow: say('Perbarui sekarang'), updateLater: say('Nanti'),
    updateState: function (s) {
      return { checking: 'Memeriksa…', latest: 'Terbaru', downloading: 'Mengunduh…', installing: 'Memasang…', offline: 'Coba lagi',
        failed: 'Coba lagi', deaf: 'Coba lagi' }[s] || 'Periksa';
    },
    updateHelp: function (s, have, latest) {
      var now = 'Versi ' + this.version(have);
      switch (s) {
        case 'latest': return now + ' adalah yang terbaru';
        case 'available': return now + this.sep() + this.updateOffer(latest);
        case 'downloading': case 'installing': return 'Afnon kembali sendiri setelah terpasang';
        case 'offline': return 'Tidak bisa menghubungi GitHub; periksa internet';
        case 'failed': return 'Pembaruan tidak selesai';
        case 'deaf': return this.restartOnce();
        default: return now;
      }
    },
    updateAutoRow: say('Perbarui sendiri'),
    updateAutoHelp: function (on) {
      return on ? 'Versi baru dipasang saat Afnon tidak di layar' : 'Beranda menampilkan versi baru; dipasang hanya jika Anda memilih';
    },
    channelRow: say('Saluran pembaruan'), channels: function () { return ['Stabil', 'Uji']; },
    channelHelp: function (dev) { return dev ? 'Versi uji juga, sebelum dirilis untuk semua' : 'Hanya rilis yang sudah selesai'; }
  };

  return Text;
});
