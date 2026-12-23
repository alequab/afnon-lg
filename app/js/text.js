/*
 * Afnon LG: every interface string in Arabic and English, from the Android app's Text.java (verbatim), plus the
 * few the LG version needs (marked "LG"). Shared by the page (window.Text) and the service (require). ES5.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Text = factory();
})(this, function () {
  'use strict';

  function Text(ar, eastern) {
    this.ar = ar;
    /** Eastern Arabic digits (٠١٢٣). Its own setting; defaults to on in Arabic. */
    this.eastern = eastern;
    this.cityName = '';
  }
  var T = Text.prototype;

  T.d = function (s) {
    s = String(s);
    if (!this.eastern) return s;
    // "·" beside Eastern digits reads as a zero (٠); Arabic punctuation takes its own comma instead.
    s = s.split(' · ').join('، ');
    return s.replace(/[0-9]/g, function (c) { return String.fromCharCode(0x0660 + (c.charCodeAt(0) - 48)); });
  };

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
  T.iftarIn = function () { return this.ar ? 'الإفطار بعد' : 'IFTAR IN'; };
  T.iftar = function () { return this.ar ? 'الإفطار' : 'Iftar'; };
  T.iftarTag = function () { return this.ar ? 'الإفطار' : 'IFTAR'; };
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
   */
  T.fastHome = function (kind, hijriDay, weekday, tomorrow) {
    var ar = this.ar, name;
    switch (kind) {
      case 0:
        name = hijriDay === 13 ? (ar ? 'أول الأيام البيض' : 'First White Day')
          : hijriDay === 14 ? (ar ? 'ثاني الأيام البيض' : 'Second White Day') : (ar ? 'آخر الأيام البيض' : 'Last White Day');
        break;
      case 1: name = this.d(ar ? 'صيام ' + hijriDay + ' ذي الحجة' : hijriDay + ' Dhul-Hijjah'); break;
      case 2: name = ar ? 'يوم عرفة' : 'Arafah fast'; break;
      case 3: name = ar ? 'يوم تاسوعاء' : "Tasu'a fast"; break;
      case 4: name = ar ? 'يوم عاشوراء' : 'Ashura fast'; break;
      case 5: name = ar ? 'ست من شوال' : 'Six of Shawwal'; break;
      case 6: name = ar ? 'صيام الاثنين' : "Monday's fast"; break;
      default: name = ar ? 'صيام الخميس' : "Thursday's fast";
    }
    // Monday's and Thursday's own fast: the weekday is already its name.
    var weekly = kind === 6 || kind === 7, wd = this.weekdays()[weekday];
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
  T.apSub = function (time) { return this.d((this.ar ? 'الأذان ' : 'Adhan at ') + time + (this.ar ? ' · رجوع للإغلاق' : ' · Back to dismiss')); };
  T.apOk = function () { return this.ar ? 'حسنًا' : 'Got it'; };
  T.nowLabel = function () { return this.ar ? 'حان الآن وقت صلاة' : "IT'S TIME FOR"; };
  T.play = function () { return this.ar ? 'تشغيل الأذان' : 'Play adhan'; };
  T.stop = function () { return this.ar ? 'إيقاف الأذان' : 'Stop adhan'; };
  T.dismiss = function () { return this.ar ? 'إغلاق' : 'Dismiss'; };

  // LG: the system toast over other apps carries the reminder (one line) and the start of a prayer whose adhan is off.
  T.toastReminder = function (prayer, minutes, hoursAndMinutes, time) {
    return this.apTitle(prayer, minutes, hoursAndMinutes) + this.sep() + this.d((this.ar ? 'الأذان ' : 'Adhan at ') + time);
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
  T.liveNote = function () {
    return this.ar ? 'بث مباشر من قناتي القرآن الكريم والسنة النبوية على منصة الأولى · يتوقف عند مغادرة الرئيسية'
      : 'Live from the Quran and Sunnah channels on Aloula · stops when you leave Home';
  };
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
    return this.d(this.ar ? 'توفير الكهرباء: تنطفئ الشاشة وتستمر الإذاعة · أي زر يعيدها'
                          : 'Saves power · the radio plays on · any key wakes it');
  };
  T.radioDarkChoices = function () {
    return this.ar ? ['مع شاشة التوقف', 'بعدها بـ 15 د', 'أبدًا'] : ['With screensaver', '15 min later', 'Never'];
  };
  // LG: night mode, a dimmer and warmer look (Home's moon button and Settings → Display).
  T.nightRow = function () { return this.ar ? 'الوضع الليلي' : 'Night mode'; };
  T.nightHelp = function () { return this.ar ? 'ألوان أهدأ وأخفت للمشاهدة ليلًا' : 'Calmer, dimmer colours for watching at night'; };
  T.nightOn = function () { return this.ar ? 'تشغيل الوضع الليلي' : 'Night mode on'; };
  T.nightOff = function () { return this.ar ? 'إيقاف الوضع الليلي' : 'Night mode off'; };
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
  T.afterAdhanHelp = function () { return this.ar ? 'تتوقف الإذاعة أثناء الأذان ثم…' : 'The radio pauses for the adhan, then…'; };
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

  /** "Fajr angle 19.5° · Isha 17.5°", or Isha as minutes after Maghrib where the method fixes it that way. a: Prayer.angles(). */
  T.methodAngles = function (a) {
    var fajr = (this.ar ? 'زاوية الفجر ' : 'Fajr angle ') + a.fajr + '°';
    var isha = a.interval > 0
      ? (this.ar ? 'العشاء بعد المغرب بـ ' + a.interval + ' دقيقة' : 'Isha ' + a.interval + ' min after Maghrib')
      : (this.ar ? 'العشاء ' : 'Isha ') + a.isha + '°';
    // The minutes a method adds to Dhuhr, Asr and Maghrib (Oman), in words before the number in Arabic, so no sign
    // lands on the wrong side.
    var extra = a.habous ? (this.ar ? ' · الظهر بزيادة 5 دقائق · أفق كل مدينة' : ' · Dhuhr +5 min · each city\'s horizon') : !a.plus ? '' : this.ar ? ' · الظهر والعصر والمغرب بزيادة ' + a.plus +
        (a.plus === 1 ? ' دقيقة' : a.plus === 2 ? ' دقيقتين' : a.plus <= 10 ? ' دقائق' : ' دقيقة')
      : ' · Dhuhr, Asr and Maghrib +' + a.plus + ' min';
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
    return this.d(Math.abs(lat).toFixed(2) + '° ' + ns + ' · ' + Math.abs(lng).toFixed(2) + '° ' + ew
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
    return this.d(sign + n + (Math.abs(n) === 2 ? ' يومان' : ' يوم'));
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
  T.languages = function () { return [this.ar ? 'التلفاز' : 'TV', 'العربية', 'English']; };
  T.digits = function () { return this.ar ? 'الأرقام' : 'Digits'; };
  T.clockRow = function () { return this.ar ? 'الساعة' : 'Clock'; };
  T.clockHelp = function () { return this.ar ? '«التلفاز» يتبع إعداد الوقت في التلفاز' : '“TV” follows the TV\'s time setting'; };
  T.clocks = function () { return this.ar ? ['التلفاز', '12 س', '24 س'] : ['TV', '12 h', '24 h']; };
  T.hintMove = function () { return this.ar ? '▲▼  تنقل' : '▲▼  Move'; };
  T.hintChange = function () { return this.ar ? '◀▶  تغيير القيمة' : '◀▶  Change value'; };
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
  T.bearingLabel = function (degrees) { return this.d(this.octant(degrees) + ' · ' + degrees + '°'); };
  T.facingLine = function (facing) { return (this.ar ? 'تجلس مواجهًا: ' : 'You face: ') + this.bearingLabel(facing); };
  T.tvMarker = function () { return this.ar ? 'التلفاز ▲' : '▲ TV'; };
  T.roomButton = function (set) { return this.ar ? (set ? 'تغيير اتجاه الغرفة' : 'حدّد اتجاه الغرفة') : (set ? 'Change room direction' : 'Set room direction'); };
  T.roomTitle = function () { return this.ar ? 'اتجاه الغرفة' : 'Room direction'; };
  T.roomTip = function () {
    return this.ar ? 'قف مواجهًا للتلفاز، وافتح تطبيق البوصلة في هاتفك وأمسكه مستويًا أمامك، ثم اضبط الرقم هنا على ما تقرؤه. يكفي ذلك مرة واحدة ما دام التلفاز في مكانه.'
                   : 'Stand facing the TV, open the compass app on your phone and hold it flat in front of you, then set the number here to what it reads. Once is enough while the TV stays where it is.';
  };
  T.roomKeys = function () { return this.d(this.ar ? '◀ ▶  5°     ▲ ▼  45°     OK  حفظ     رجوع  إلغاء' : '◀ ▶  5°     ▲ ▼  45°     OK  Save     Back  Cancel'); };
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
    "hintMoveLR": ["◀ ▶  التنقّل", "◀ ▶  Move"],
    "hintPrayer": ["◀ ▶  الصلاة السابقة والتالية", "◀ ▶  Previous and next prayer"],
    "hintBack": ["رجوع  مواقيت اليوم", "Back  Today's prayers"],
    "hintNow": ["رجوع  الآن", "Back  Now"],
    "hintDetails": ["تفاصيل اليوم: أوقات النهي والاختيار", "Day in detail: forbidden and chosen times"]
  };

  /** A day-in-detail string; each %s is filled in turn from the arguments, in this screen's digits. */
  T.day = function (key) {
    var v = DAY[key], s = v ? v[this.ar ? 0 : 1] : key, args = Array.prototype.slice.call(arguments, 1), i = 0;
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
    return this.ar ? 'حجم الخط يُقترح من حجم الشاشة وبُعد مكان الجلوس' : 'The text size is suggested from the screen size and how far away you sit';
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
  T.textSizes = function () { return this.ar ? ['عادي', 'كبير', 'أكبر'] : ['Normal', 'Large', 'Largest']; };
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
    var ord = ['الأول', 'الثاني', 'الثالث', 'الرابع'];
    return this.ar ? 'في المفضلة · ' + ord[position - 1] : this.d('In favourites · position ' + position);
  };
  T.notFav = function () { return this.ar ? 'اضغط مطولًا على OK لوضعه في المفضلة' : 'Hold OK to put it in favourites'; };
  T.hintHold = function () { return this.ar ? 'اضغط مطولًا  ترتيب المفضلة' : 'Hold OK  Arrange favourites'; };
  T.moveEarlier = function () { return this.ar ? 'تقديمه في المفضلة' : 'Move earlier in favourites'; };
  T.moveLater = function () { return this.ar ? 'تأخيره في المفضلة' : 'Move later in favourites'; };
  T.putInPlaceOf = function (app) { return this.ar ? 'ضعه في المفضلة مكان ' + app : 'Put in favourites instead of ' + app; };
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

  // ---------------------------------------------------------------- shared formatting (Screen.java)

  function two(n) { return n < 10 ? '0' + n : String(n); }

  /** mm:ss under an hour; above it h:mm:ss, or h:mm without seconds. Western digits; pass through d(). */
  Text.duration = function (seconds, withSeconds) {
    var h = Math.floor(seconds / 3600), m = Math.floor((seconds % 3600) / 60), s = seconds % 60;
    if (h === 0) return two(m) + ':' + two(s);
    return withSeconds ? h + ':' + two(m) + ':' + two(s) : h + ':' + two(m);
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
    return this.d(wall.getUTCDate() + ' ' + this.months()[wall.getUTCMonth()] + ' ' + wall.getUTCFullYear());
  };

  return Text;
});
