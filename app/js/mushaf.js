/*
 * The Quran for the dim screen's verses (Afnon's Mushaf.java): the whole Arabic text exactly as Tanzil publishes it
 * (quran/quran-simple.txt, the "simple" edition, CC BY 3.0: never edited, its notice kept) and, in English, Saheeh
 * International's translation, which tools/fetch-translation.ps1 downloads (Tanzil allows it for non-commercial use
 * only, so it isn't in the repo; without it the verses show in Arabic only). Read when the dim screen opens and
 * dropped when it closes: about 1.4 MB in memory. ES5.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Mushaf = factory();
})(this, function () {
  'use strict';

  // Surah names and the order of revelation: Tanzil's metadata (quran-data.js, CC BY 3.0). The order is the
  // traditional one, by each surah's first verses. Indonesian names as the Kemenag mushaf spells them.
  var NAMES = { ar: [
    'الفاتحة', 'البقرة', 'آل عمران', 'النساء', 'المائدة', 'الأنعام', 'الأعراف', 'الأنفال', 'التوبة', 'يونس',
    'هود', 'يوسف', 'الرعد', 'إبراهيم', 'الحجر', 'النحل', 'الإسراء', 'الكهف', 'مريم', 'طه', 'الأنبياء', 'الحج',
    'المؤمنون', 'النور', 'الفرقان', 'الشعراء', 'النمل', 'القصص', 'العنكبوت', 'الروم', 'لقمان', 'السجدة',
    'الأحزاب', 'سبأ', 'فاطر', 'يس', 'الصافات', 'ص', 'الزمر', 'غافر', 'فصلت', 'الشورى', 'الزخرف', 'الدخان',
    'الجاثية', 'الأحقاف', 'محمد', 'الفتح', 'الحجرات', 'ق', 'الذاريات', 'الطور', 'النجم', 'القمر', 'الرحمن',
    'الواقعة', 'الحديد', 'المجادلة', 'الحشر', 'الممتحنة', 'الصف', 'الجمعة', 'المنافقون', 'التغابن', 'الطلاق',
    'التحريم', 'الملك', 'القلم', 'الحاقة', 'المعارج', 'نوح', 'الجن', 'المزمل', 'المدثر', 'القيامة', 'الإنسان',
    'المرسلات', 'النبأ', 'النازعات', 'عبس', 'التكوير', 'الانفطار', 'المطففين', 'الانشقاق', 'البروج', 'الطارق',
    'الأعلى', 'الغاشية', 'الفجر', 'البلد', 'الشمس', 'الليل', 'الضحى', 'الشرح', 'التين', 'العلق', 'القدر',
    'البينة', 'الزلزلة', 'العاديات', 'القارعة', 'التكاثر', 'العصر', 'الهمزة', 'الفيل', 'قريش', 'الماعون',
    'الكوثر', 'الكافرون', 'النصر', 'المسد', 'الإخلاص', 'الفلق', 'الناس'
  ], en: [
    'Al-Fatihah', 'Al-Baqarah', "Ali 'Imran", 'An-Nisa', "Al-Ma'idah", "Al-An'am", "Al-A'raf", 'Al-Anfal',
    'At-Tawbah', 'Yunus', 'Hud', 'Yusuf', "Ar-Ra'd", 'Ibrahim', 'Al-Hijr', 'An-Nahl', 'Al-Isra', 'Al-Kahf',
    'Maryam', 'Ta-Ha', 'Al-Anbiya', 'Al-Hajj', "Al-Mu'minun", 'An-Nur', 'Al-Furqan', "Ash-Shu'ara", 'An-Naml',
    'Al-Qasas', "Al-'Ankabut", 'Ar-Rum', 'Luqman', 'As-Sajdah', 'Al-Ahzab', 'Saba', 'Fatir', 'Ya-Sin',
    'As-Saffat', 'Sad', 'Az-Zumar', 'Ghafir', 'Fussilat', 'Ash-Shura', 'Az-Zukhruf', 'Ad-Dukhan', 'Al-Jathiyah',
    'Al-Ahqaf', 'Muhammad', 'Al-Fath', 'Al-Hujurat', 'Qaf', 'Adh-Dhariyat', 'At-Tur', 'An-Najm', 'Al-Qamar',
    'Ar-Rahman', "Al-Waqi'ah", 'Al-Hadid', 'Al-Mujadilah', 'Al-Hashr', 'Al-Mumtahanah', 'As-Saff', "Al-Jumu'ah",
    'Al-Munafiqun', 'At-Taghabun', 'At-Talaq', 'At-Tahrim', 'Al-Mulk', 'Al-Qalam', 'Al-Haqqah', "Al-Ma'arij",
    'Nuh', 'Al-Jinn', 'Al-Muzzammil', 'Al-Muddaththir', 'Al-Qiyamah', 'Al-Insan', 'Al-Mursalat', 'An-Naba',
    "An-Nazi'at", "'Abasa", 'At-Takwir', 'Al-Infitar', 'Al-Mutaffifin', 'Al-Inshiqaq', 'Al-Buruj', 'At-Tariq',
    "Al-A'la", 'Al-Ghashiyah', 'Al-Fajr', 'Al-Balad', 'Ash-Shams', 'Al-Layl', 'Ad-Duha', 'Ash-Sharh', 'At-Tin',
    "Al-'Alaq", 'Al-Qadr', 'Al-Bayyinah', 'Az-Zalzalah', "Al-'Adiyat", "Al-Qari'ah", 'At-Takathur', "Al-'Asr",
    'Al-Humazah', 'Al-Fil', 'Quraysh', "Al-Ma'un", 'Al-Kawthar', 'Al-Kafirun', 'An-Nasr', 'Al-Masad',
    'Al-Ikhlas', 'Al-Falaq', 'An-Nas'
  ], id: [
    'Al-Fatihah', 'Al-Baqarah', "Ali 'Imran", "An-Nisa'", "Al-Ma'idah", "Al-An'am", "Al-A'raf", 'Al-Anfal',
    'At-Taubah', 'Yunus', 'Hud', 'Yusuf', "Ar-Ra'd", 'Ibrahim', 'Al-Hijr', 'An-Nahl', "Al-Isra'", 'Al-Kahf',
    'Maryam', 'Taha', "Al-Anbiya'", 'Al-Hajj', "Al-Mu'minun", 'An-Nur', 'Al-Furqan', "Asy-Syu'ara'", 'An-Naml',
    'Al-Qasas', "Al-'Ankabut", 'Ar-Rum', 'Luqman', 'As-Sajdah', 'Al-Ahzab', "Saba'", 'Fatir', 'Yasin',
    'As-Saffat', 'Sad', 'Az-Zumar', 'Gafir', 'Fussilat', 'Asy-Syura', 'Az-Zukhruf', 'Ad-Dukhan', 'Al-Jasiyah',
    'Al-Ahqaf', 'Muhammad', 'Al-Fath', 'Al-Hujurat', 'Qaf', 'Az-Zariyat', 'At-Tur', 'An-Najm', 'Al-Qamar',
    'Ar-Rahman', "Al-Waqi'ah", 'Al-Hadid', 'Al-Mujadalah', 'Al-Hasyr', 'Al-Mumtahanah', 'As-Saff', "Al-Jumu'ah",
    'Al-Munafiqun', 'At-Tagabun', 'At-Talaq', 'At-Tahrim', 'Al-Mulk', 'Al-Qalam', 'Al-Haqqah', "Al-Ma'arij",
    'Nuh', 'Al-Jinn', 'Al-Muzzammil', 'Al-Muddassir', 'Al-Qiyamah', 'Al-Insan', 'Al-Mursalat', "An-Naba'",
    "An-Nazi'at", "'Abasa", 'At-Takwir', 'Al-Infitar', 'Al-Mutaffifin', 'Al-Insyiqaq', 'Al-Buruj', 'At-Tariq',
    "Al-A'la", 'Al-Gasyiyah', 'Al-Fajr', 'Al-Balad', 'Asy-Syams', 'Al-Lail', 'Ad-Duha', 'Asy-Syarh', 'At-Tin',
    "Al-'Alaq", 'Al-Qadr', 'Al-Bayyinah', 'Az-Zalzalah', "Al-'Adiyat", "Al-Qari'ah", 'At-Takasur', "Al-'Asr",
    'Al-Humazah', 'Al-Fil', 'Quraisy', "Al-Ma'un", 'Al-Kausar', 'Al-Kafirun', 'An-Nasr', 'Al-Lahab',
    'Al-Ikhlas', 'Al-Falaq', 'An-Nas'
  ] };
  /** Surah numbers in the order they were revealed. */
  var REVELATION = [
    96, 68, 73, 74, 1, 111, 81, 87, 92, 89, 93, 94, 103, 100, 108, 102, 107, 109, 105, 113, 114, 112, 53, 80,
    97, 91, 85, 95, 106, 101, 75, 104, 77, 50, 90, 86, 54, 38, 7, 72, 36, 25, 35, 19, 20, 56, 26, 27, 28, 17,
    10, 11, 12, 15, 6, 37, 31, 34, 39, 40, 41, 42, 43, 44, 45, 46, 51, 88, 18, 16, 71, 14, 21, 23, 32, 52, 67,
    69, 70, 78, 79, 82, 84, 30, 29, 83, 2, 8, 3, 33, 60, 4, 99, 57, 47, 13, 55, 76, 65, 98, 59, 24, 22, 63, 58,
    49, 66, 64, 61, 62, 48, 5, 9, 110
  ];
  /** The ayahs in the whole Quran, as Tanzil counts them. */
  var AYAHS = 6236, SURAHS = 114;

  /** "surah|ayah|text" lines into each surah's ayahs; null if any is out of its place. */
  function parse(text) {
    var out = [], lines = String(text || '').split(/\r?\n/);
    for (var i = 0; i < SURAHS; i++) out.push([]);
    for (var k = 0; k < lines.length; k++) {
      var m = /^(\d+)\|(\d+)\|(.+)$/.exec(lines[k]);
      if (!m) continue;   // Tanzil's notice at the end
      var surah = out[m[1] - 1];
      if (!surah || surah.length !== m[2] - 1) return null;
      surah.push(m[3]);
    }
    return out;
  }

  /** Tanzil writes the basmala before each surah's first ayah (it is ayah 1 of Al-Fatihah; At-Tawbah has none). */
  function basmalaBefore(surah) { return surah !== 1 && surah !== 9; }

  /** From the two files' texts (the translation's may be null); null if the Arabic isn't all there. */
  function make(arabic, translation) {
    var ar = parse(arabic), en = translation ? parse(translation) : null, n = 0;
    if (!ar) return null;
    for (var s = 0; s < SURAHS; s++) {
      if (!ar[s].length || (basmalaBefore(s + 1) && ar[s][0].split(' ').length < 5)) return null;
      n += ar[s].length;
    }
    if (n !== AYAHS) return null;
    var M = {};
    M.ayahs = function (surah) { return ar[surah - 1].length; };
    /** One ayah: basmala is the line before a surah's first ayah, shown above it, or ''. */
    M.get = function (surah, ayah) {
      if (!(surah >= 1 && surah <= SURAHS && ayah >= 1 && ayah <= M.ayahs(surah))) surah = ayah = 1;
      var text = ar[surah - 1][ayah - 1], basmala = '';
      if (ayah === 1 && basmalaBefore(surah)) {
        var cut = 0;
        for (var w = 0; w < 4; w++) cut = text.indexOf(' ', cut) + 1;
        basmala = text.slice(0, cut - 1);
        text = text.slice(cut);
      }
      // A surah whose translation doesn't have every ayah isn't shown beside the wrong verse.
      var t = en && en[surah - 1].length === ar[surah - 1].length ? en[surah - 1][ayah - 1] : '';
      return { surah: surah, ayah: ayah, basmala: basmala, arabic: text, translation: t };
    };
    /** The verse of a day (days since 1970): one ayah on each day, first surah to last, round to the start. */
    M.ofDay = function (day) {
      var k = ((day % AYAHS) + AYAHS) % AYAHS, s = 1;
      while (k >= M.ayahs(s)) k -= M.ayahs(s++);
      return [s, k + 1];
    };
    /** The ayah after this one: the next in the surah, else the next surah's first, round to the start at the end. */
    M.next = function (surah, ayah, byRevelation) {
      if (ayah < M.ayahs(surah)) return [surah, ayah + 1];
      if (!byRevelation) return [surah % SURAHS + 1, 1];
      return [REVELATION[(REVELATION.indexOf(surah) + 1) % SURAHS], 1];
    };
    return M;
  }

  return { NAMES: NAMES, REVELATION: REVELATION, SURAHS: SURAHS, AYAHS: AYAHS, make: make };
});
