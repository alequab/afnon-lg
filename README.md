<div align="center">

<img src="docs/readme/opening-kufic.svg" width="560" alt="بسم الله الرحمن الرحيم، والصلاة والسلام على رسول الله">

<h4 dir="rtl">أفنون LG&rlm; · Afnon LG</h4>

<p dir="rtl"><b>مواقيت الصلاة والأذان شاشةً رئيسية لتلفاز LG بعد الروت</b></p>

<p>Afnon LG: prayer times and the adhan as the Home screen of a rooted LG TV</p>

<p dir="rtl"><a href="#العربية">العربية</a> · <a href="#المزايا">المزايا</a> · <a href="#install-ar">التثبيت</a></p>

<p><a href="#english">English</a> · <a href="#features">Features</a> · <a href="#install">Install</a></p>

</div>

---

<div dir="rtl" lang="ar">

## العربية

نسخة الشاشة الرئيسية من أفنون LG، لتلفازات LG بعد الروت. (نسخة متجر LG التي لا تحتاج روتًا في
[alequab/afnon-webos](https://github.com/alequab/afnon-webos)، ولا تُثبَّت النسختان معًا.)

**[جرّبه في المتصفح](https://alequab.github.io/afnon-lg/)** · **[أحدث إصدار](https://github.com/alequab/afnon-lg/releases/latest)** · [التثبيت](#install-ar)

مبني على أفنون، ويجعله الشاشةَ الرئيسية لتلفاز LG: يفتح وحده عند تشغيل التلفاز قبل أي مدخل HDMI، وفيه الصلاة
القادمة والعدّ التنازلي في المحراب، ومواقيت اليوم، والأذان في وقته، وإذاعات القرآن الكريم، والبث المباشر من الحرمين،
ثم تطبيقاتك المفضلة والمزيد وكل التطبيقات.

![الشاشة الرئيسية](docs/screenshots/home-ar.png)

**أفنون من إنشاء [egyjs](https://github.com/egyjs)**: &rlm;
[egyjs/afnon-android-tv-launcher](https://github.com/egyjs/afnon-android-tv-launcher). التصميم والمزايا منه،
وهذا المستودع ينقلها إلى تلفازات LG بالترخيص نفسه (MIT). شكرًا لـ egyjs.
يتولّى [alequab](https://github.com/alequab) صيانة هذا النقل، فأبلغ عن مشكلات تلفاز LG
[هنا](https://github.com/alequab/afnon-lg/issues) لا في مستودع أفنون.

يعمل على تلفازات LG بنظام webOS 5 فأحدث، **بعد الروت** ([Homebrew Channel](https://github.com/webosbrew/webos-homebrew-channel)،
والروت بأداة [SlopBro](https://github.com/throwaway96/slopbro))، ولا يحتاج أي تطبيق آخر.

## المزايا

- **يفتح أولًا** عند تشغيل التلفاز وبعد كل إطفاء وتشغيل، قبل مدخل HDMI والبث التلفزيوني.
- **تطبيقاتك:** من أربعة إلى ستة في المفضلة (بأسمائها أو أيقونات فقط)، وخمسة في «المزيد»، ثم «كل التطبيقات» بأيقوناتها، مع
  التلفاز ومدخلَي HDMI والإعدادات. اضغط مطولًا على OK لترتيب المفضلة، أو لإلغاء تثبيت تطبيق ثبّته أنت.
- **الأذان في وقته:** يفتح فوق أي تطبيق أو مدخل HDMI بالصوت الذي تختاره (١٦ صوتًا منها أذان المسجد النبوي)، ثم يعود
  إلى ما كنت تشاهده. لا تعمل الأزرار في أول ثانيتين ونصف، فلا توقفه ضغطة كانت لما على الشاشة قبله. ويمكن أن يعمل التلفاز
  وحده من وضع الاستعداد للصلوات التي تختارها، ثم يعود إليه.
- **التنبيهات بالصوت:** «حان الآن موعد صلاة …» قبل الصلاة بالمدة التي تختارها، وعند دخول وقت الصلاة التي أذانها متوقف،
  و«أوشك وقت صلاة … على الانتهاء» قبل خروج الوقت.
- **مواقيت دقيقة بلا إنترنت:** ٢٤٥ مدينة في ٤٥ دولة، ولكل مدينة طريقة الحساب المعتادة فيها، ومنها طريقتا وزارتي الأوقاف
  في عُمان والمغرب، والعشاء في رمضان بعد المغرب بساعتين في مدن السعودية، وقاعدة المدن الشمالية في الصيف. ويُعدَّل كل وقت
  بالدقائق (+ ٢ −) ليطابق مسجدك.
- **اليوم الهجري يبدأ من المغرب:** ومعه رمضان، وسورة الكهف من مغرب الخميس، والجمعة حتى مغربها.
- **تذكير بصيام التطوع:** الأيام البيض، وأيام ذي الحجة، ويوم عرفة، وتاسوعاء وعاشوراء، وست من شوال، والاثنين والخميس
  (تختار منها ما تريد). يأتي التذكير بعد كل صلاة قبل السحور، مع الحديث في فضل الصيام ووقت انتهاء السحور، ويقول إن وافق
  الصيامُ يومَ الاثنين أو الخميس. ولا تذكير في العيدين وأيام التشريق ورمضان ويوم الشك. وفي الرئيسية زر صغير يعيد
  التذكير حتى الفجر.
- **تفاصيل اليوم:** من «مواقيت اليوم»، اليوم من الفجر إلى الفجر بثلاثة أشكال (نصف دائرة، وصلاة بصلاة، وشريط اليوم):
  أوقات النهي الخمسة، ووقتا الاختيار والاضطرار للعصر والعشاء، والضحى، ونصف الليل والثلث الآخر، والوقت الباقي من الوقت
  الحالي. ولكل وقت دليله من الحديث بنصه ومصدره.
- **عدّ تنازلي هادئ:** ساعات ودقائق، ولا تظهر الثواني إلا في آخر ربع ساعة. وإن كان أذان الصلاة القادمة متوقفًا كتب
  المحراب «الأذان متوقف». ومن أول رجب يظهر كم بقي على رمضان.
- **حجم الخط:** يُقترح من حجم شاشتك وبُعد مكان جلوسك، مع معاينة قبل الحفظ.
- **التحديثات باختيارك:** يظهر الإصدار الجديد في الرئيسية وما فيه، ولا يُثبَّت إلا باختيارك، أو تلقائيًا إن أردت.
- **شاشة خافتة بدل شاشة توقف LG:** الساعة والصلاة القادمة في المحراب على خلفية سوداء، تتنقل كل دقيقة، ومعها الصيام
  القادم إن وُجد. أو آيات القرآن بدلها: بترتيب المصحف أو بترتيب النزول، تتابع من حيث توقفت، أو آية واحدة كل يوم.
- **سبعة ألوان:** لازوردي وزمردي وزمردي داكن وفيروزي وعنابي وبرقوقي وأسود الكسوة. يظهر كل لون على الشاشة كلها عند
  الانتقال إليه، ولا يُحفظ إلا بزر OK.
- **إذاعات القرآن الكريم وقنوات عشرة قرّاء،** ويمكن إطفاء الشاشة أثناء الاستماع. تُفتح القائمة على محطتك، والقرّاء
  بجانبها، وتبقى مفتوحة ما دامت الإذاعة تعمل، فتجرّب محطة بعد أخرى.
- **البث المباشر من مكة المكرمة والمدينة المنورة** بضغطة واحدة، وبدقة تصل إلى 1080p. يستمر صوته في شاشات المشغّل الأخرى،
  ويعود بعد الأذان، ويبدأ بالمسجد الذي شاهدته آخر مرة.
- **الوضع الليلي** لكل الشاشات، حتى أيقونات التطبيقات.
- **العربية والإنجليزية والإندونيسية،** بالأرقام التي تختارها.
- **الشاشة الرئيسية للتلفاز:** زر Home يفتح المشغّل بدل شريط LG، والضغط على «رجوع» في الرئيسية يعرض التطبيقات
  المفتوحة لإغلاقها واحدًا واحدًا أو كلها.
- **إيقاف إعلانات LG وتتبّعها:** ما دام المشغّل هو الشاشة الرئيسية تُحجب إعلانات LG، ولا يعمل تتبّع المشاهدة
  (LivePlus) ولا سجلات الإرسال ولا الاقتراحات، فتتوفر ذاكرة أكثر للتلفاز. كل ذلك في الذاكرة فقط، وإعادة التشغيل بدون
  البرنامج النصي للإقلاع تعيد التلفاز كما كان.
- **لا حسابات ولا إعلانات ولا تتبّع.**

<a id="install-ar"></a>
## التثبيت

**ما تحتاجه:**

- تلفاز LG بنظام webOS 5 فأحدث، بعد الروت، وعليه [Homebrew Channel](https://github.com/webosbrew/webos-homebrew-channel)
  مع تفعيل «Telnet» بصلاحيات الروت (مفعّل افتراضيًا). لعمل الروت انظر ما يناسب طراز تلفازك وإصداره في
  [cani.rootmy.tv](https://cani.rootmy.tv)؛ وللتلفازات بنظام webOS 5 التي لا تصلها الطرق القديمة استُعملت هنا أداة
  [SlopBro](https://github.com/throwaway96/slopbro)، وهي تثبّت Homebrew Channel. الروت على مسؤوليتك، فاتّبع تعليمات كل أداة وتحذيراتها.
- حاسوب ويندوز على شبكة التلفاز نفسها، وعليه [Node.js](https://nodejs.org) وأدوات LG، تثبّتها بهذا الأمر:
  `npm install -g @webos-tools/cli`

**الخطوات:**

1. نزّل هذا المستودع على الحاسوب (زر **Code** ثم **Download ZIP**، ثم فكّ الضغط)، وافتح PowerShell في مجلده.
2. ضع تسجيلات الأذان في `app/sounds/adhan` والعبارات المنطوقة في `app/sounds/announce`. هي ليست في المستودع لأنها
   بلا ترخيص: في مستودع [Afnon LG store edition](https://github.com/alequab/afnon-webos) يُنزّل الأمر `tools\fetch-adhans.ps1`
   الأذانات، ويسجّل `tools\make-voice.ps1` العبارات؛ ثم انسخ مجلد `app\sounds` منه إلى هنا. بدونها يكون الأذان صامتًا،
   وتبقى هذه الملفات على التلفاز مع كل تحديث.
3. اعرف عنوان IP للتلفاز: **الإعدادات ← الشبكة** (مثل `192.168.0.10`).
4. ثبّت التطبيق والبرنامج النصي للإقلاع بهذا الأمر، مع وضع عنوان تلفازك:

</div>

```powershell
powershell -ExecutionPolicy Bypass -File tools\install-tv.ps1 -Tv <TV IP>
```

<div dir="rtl" lang="ar">

ينزّل التلفاز الحزمة من حاسوبك، وقد يسألك ويندوز مرة واحدة أن تسمح لـ Node بالمرور من جدار الحماية.

5. أطفئ التلفاز وشغّله: يفتح المشغّل أولًا.

**بعد ذلك** يظهر كل إصدار جديد من [إصدارات هذا المستودع](https://github.com/alequab/afnon-lg/releases) في الرئيسية،
ويُثبَّت باختيارك، أو تلقائيًا من الإعدادات ثم التحديثات. ولا حاجة إلى الحاسوب.

**إن كان عندك نسخة المتجر من أفنون LG**&rlm; (`tv.afnon.lg`) فاحذفها بعد التثبيت، وإلا رُفع الأذان مرتين.

**لإرجاع شاشة LG الرئيسية** حتى إعادة التشغيل التالية: &lrm;`/var/lib/webosbrew/init.d/90-afnon-launcher lg-home`&lrm;، ولإبقائها
دائمًا: `touch /var/lib/afnon-launcher/no-home`. ولإبقاء خدمات LG تعمل مع بقاء المشغّل شاشةً رئيسية:
`touch /var/lib/afnon-launcher/no-debloat`.

**لإزالته:** شغّل أمر `lg-home` السابق، واحذف &lrm;`/var/lib/webosbrew/init.d/90-afnon-launcher`&lrm; و&lrm;`/var/lib/afnon-launcher`&lrm;
من التلفاز، ثم احذف تطبيق **Afnon LG** (`tv.afnon.launcher`) وأعد تشغيل التلفاز.

</div>

---

## English

The Home-screen edition of Afnon LG, for rooted LG TVs. (The LG Content Store edition, no root needed, is
[alequab/afnon-webos](https://github.com/alequab/afnon-webos); don't install both.)

**[Try it in your browser](https://alequab.github.io/afnon-lg/)** · **[Latest release](https://github.com/alequab/afnon-lg/releases/latest)** · [Install](#install)

Built on Afnon: Afnon as the Home screen of an LG TV. It opens by itself when the TV turns on, before any HDMI
input, with the next prayer and its countdown in a mihrab arch, today's times, the adhan at prayer time, Quran
radio and live Makkah and Madinah, then your favourite apps, more apps and All apps.

> **Afnon was created by [egyjs](https://github.com/egyjs)**:
> [egyjs/afnon-android-tv-launcher](https://github.com/egyjs/afnon-android-tv-launcher). The design and the
> features come from egyjs's Afnon; this repository brings them to LG TVs under the same MIT licence.
> This port is maintained by [alequab](https://github.com/alequab): please report LG problems
> [here](https://github.com/alequab/afnon-lg/issues), not in Afnon's repository.

Works on LG TVs with webOS 5 or newer, **rooted** with [Homebrew Channel](https://github.com/webosbrew/webos-homebrew-channel)
(see [Rooting](#rooting)). One app, nothing else to install.

## Screens

| | |
|---|---|
| ![Home in English](docs/screenshots/home-en.png) | ![All apps](docs/screenshots/apps-ar.png) |
| **Home.** The next prayer in the arch, today's six times, favourites and more apps; Live, Radio and Wi-Fi at the top. | **All apps.** Every app with its icon. Hold OK to arrange favourites or uninstall. |
| ![Today's prayers and the Qibla](docs/screenshots/day-ar.png) | ![The call to prayer](docs/screenshots/call-ar.png) |
| **Today's prayers and the Qibla**, with an adhan bell for each prayer. | **The call to prayer**, over whatever is on; then back to it. |
| ![Radio card](docs/screenshots/radio-ar.png) | ![Adjust the times](docs/screenshots/settings-ar.png) |
| **Quran radio,** from its pill: Play, Station, Screen off. | **Adjust the times:** each time minutes earlier or later, to match your mosque. |
| ![Night mode](docs/screenshots/night-ar.png) | ![The day in detail](docs/screenshots/daytimes-ar.png) |
| **Night mode,** here on Friday evening: the Hijri date is already Saturday's, and the strip says Dhuhr again. | **The day in detail:** the window now and its time left, the forbidden times and the night's marks on a half circle. |
| ![A verse on the dim screen](docs/screenshots/verse-ar.png) | |
| **The dim screen** with the Quran's verses: each stays as long as it takes to read, then the next comes in another place. | |

## Features

- **First on screen** when the TV turns on, from standby or a restart, with no HDMI input or Live TV before it.
- **Your apps:** four to six favourites on Home (with their names, or as icons only), five more apps, then **All apps**
  with their icons, plus Live TV, the HDMI inputs and the TV's Settings. Hold **OK** on an app to add, move or remove a
  favourite, or to uninstall an app you installed.
- **The adhan at prayer time** opens over any app or HDMI input with the voice you pick (16 voices, Masjid
  an-Nabawi's among them, and a separate Fajr voice), then goes back to what was on. The keys do nothing for its first
  2.5 seconds, so a press meant for what was on doesn't stop the adhan. For the prayers you pick, the TV turns on by itself
  from standby, then goes back to it.
- **Spoken lines:** «حان الآن موعد صلاة …» before a prayer and when a prayer whose adhan is off begins, and «أوشك وقت صلاة … على الانتهاء» before the current prayer's time ends (Fajr at sunrise, Isha at
  Fajr), each with its own setting.
- **Prayer times offline** for 245 cities in 45 countries, each on the method its mosques use: Umm al-Qura (with
  Isha two hours after Maghrib in Ramadan), Egypt, MWL, Karachi, ISNA, Dubai, Kuwait, Qatar, Singapore, the
  Moonsighting Committee, Oman's Ministry of Awqaf and Morocco's Ministry of Habous; the Asr school; summer nights above 48° by a seventh of the
  night. **Adjust the times** moves each one up to 30 minutes, to match your mosque.
- **The Hijri day starts at Maghrib**, and Ramadan, Surat al-Kahf (Thursday's Maghrib to Friday's) and Jumu'ah
  (Friday until its Maghrib) follow it. A Hijri adjustment of ±2 days for local moon sighting.
- **Voluntary fasting reminders:** the White Days, the days of Dhul-Hijjah, Arafah, Tasu'a and Ashura, six of
  Shawwal, and Mondays and Thursdays (pick which). A card after each prayer before the fast's suhoor, with the
  hadith on its virtue and when suhoor ends; it says so when the fast falls on a Monday or Thursday too. None on the
  two Eids, the Days of Tashriq, in Ramadan or on the day of doubt. A chip on Home shows it again until its Fajr.
- **The day in detail,** from Today's prayers: the day from Fajr to Fajr in three looks (half circle, one prayer at a
  time, day band) with the five forbidden times, the chosen and necessity times of Asr and Isha, Duha, midnight and the
  last third, and the time left in the window now. Every window shows the hadith it rests on, word for word, with its
  source.
- **A calm countdown:** hours and minutes, with seconds only in the last 15 minutes. When the next prayer's adhan
  is off, the arch says «الأذان متوقف». From 1 Rajab it counts the days to Ramadan.
- **Text size** suggested from your screen's size and how far away you sit, with a preview before you save.
- **A dim screen instead of LG's screensaver:** the clock and the next prayer in the arch on black, moving every
  minute, with the coming fast if there is one. Or the Quran's verses in its place: first surah to last or in the order
  of revelation, carrying on where they stopped, or one verse a day.
- **Seven colour schemes:** lapis, emerald, deep emerald, turquoise, burgundy, plum and Kiswa black. Each one fills the
  whole screen as you reach it, and only OK saves it.
- **Quran radio stations and ten reciters' channels**, with Screen off while listening. The list opens on your station,
  with the reciters beside it, and stays open while the radio plays, so you can try one station after another.
- **Live Makkah and Madinah** with one press, in up to 1080p. Its sound goes on in the launcher's other screens, it comes
  back after the adhan, and it starts with the mosque you watched last.
- **Night mode** on every screen, app icons dimmed too.
- **Arabic, English and Indonesian**, Western or Eastern digits, 12 or 24 hours. English is spelled the American way for
  a city in the United States.
- **The TV's Home:** the Home key opens the launcher (no LG bar), and Back on Home lists the open apps to close
  them, one or all.
- **LG's ads and tracking off:** while the launcher is Home, LG's ads are blocked, and viewing tracking (LivePlus),
  telemetry logs and suggestions don't run, which also frees memory on these small TVs.
- **Updates when you choose:** Home shows a new version and what is in it; it installs on OK, or by itself if you
  turn that on. From this repository's releases.
- **The remote:** the arrows and OK do everything; with a Magic Remote the pointer works too.
- **No accounts, ads or tracking.** Only the radio, the live video and the daily update check use the internet.

## How it works

webOS doesn't let an app become the Home screen or list other apps, so a small boot script
(`boot/90-afnon-launcher`, which Homebrew Channel runs at every boot) does what the app can't:

1. Gives the launcher the permissions to list and open apps, read the network name, use its own service and answer
   LG's screensaver (it says no while it is in front, and shows its own dim screen), and lets the service see what
   is on screen so the adhan can go back to it.
2. Copies each app's icon into the launcher's folder (the TV doesn't let a web app read other apps' folders),
   again whenever an app is installed or removed.
3. Opens the launcher when the TV turns on, and makes it the TV's "last input" as it turns off, so the TV starts
   on it.
4. Installs a new release of this repository when you choose it on the TV, or once a day by itself if Settings → Updates
   says so. It keeps the TV's adhan recordings, which releases don't carry.
   It also sets LG's On Timer for the prayers that turn the TV on, and uninstalls an app when you ask for it in All apps.
5. Makes the launcher the TV's Home. LG's Home on webOS 5 is a native program (`/usr/bin/com.webos.app.home`); a
   small stand-in script is bind-mounted over it, so whenever the TV opens Home (the Home key, the end of an app)
   the stand-in opens the launcher. If the stand-in isn't running within 30 s, LG's Home comes back by itself.
6. While the launcher is Home, a minute after boot: do-nothing stubs are bind-mounted over `adoverlay-service`,
   `acr2` (LivePlus) and `sportsalarm`; `remotelogger`, `service-logger`, `contentminer` and `nudge` are stopped; and
   LG's ad servers, with those of the TV's own LG services country, go to 127.0.0.1 in a RAM copy of `/etc/hosts`.
   `admanager` keeps running, because HBO Max and Disney+ wait for it as they open. LG's own Home needs the ad
   services, so giving Home back to LG lifts this first.

Steps 5 and 6 are mounts in RAM: nothing on the TV's disk changes, and a restart without the boot script (or
Homebrew Channel's failsafe mode) leaves the TV as it was. The idea, the list of services and several fixes come from
[lasharor/cleanyourtv-WebOS](https://github.com/lasharor/cleanyourtv-WebOS) (MIT); the code here is this
project's own. On the TV's root shell:

- `/var/lib/webosbrew/init.d/90-afnon-launcher lg-home`: LG's Home (and its services) back until the next restart.
- `touch /var/lib/afnon-launcher/no-home`: keep LG's Home at every restart (then there's no clean-up either).
- `touch /var/lib/afnon-launcher/no-debloat`: keep the launcher as Home but leave LG's services alone.

The adhan, reminders and spoken lines come on time from the launcher's own background service
(`service/`, from the store edition's): a web page can't run while it is closed or behind another app, so the
service schedules each one with the TV's Activity Manager and opens the launcher for the call. If the TV's clock
isn't set yet after a power cut, Home says «جارٍ ضبط الوقت…» instead of times until it is; the boot script sets
the clock within seconds from the date of an HTTPS answer, without waiting for LG's time server.

<a id="rooting"></a>
## Rooting

The launcher needs root, through [Homebrew Channel](https://github.com/webosbrew/webos-homebrew-channel) (0.7.3 was
used): its boot scripts (`/var/lib/webosbrew/init.d`) and its root telnet. To root a TV, see
[rootmy.tv / cani.rootmy.tv](https://cani.rootmy.tv) for what works on your model and firmware. For webOS 5 TVs
whose firmware the older exploits no longer reach, [SlopBro](https://github.com/throwaway96/slopbro) (the jsserver
exploit) is what was used here; it installs Homebrew Channel. Rooting is at your own risk: follow each tool's own
instructions and warnings.

<a id="install"></a>
## Install

You need:

- An LG TV with webOS 5 or newer, rooted, with Homebrew Channel and its root telnet on (the default; see
  [Rooting](#rooting)).
- A Windows PC on the same network with [Node.js](https://nodejs.org) and LG's tools: `npm install -g @webos-tools/cli`.

Then, from this folder:

1. Put the adhan recordings in `app/sounds/adhan` and the spoken lines in `app/sounds/announce`. They aren't in
   the repo (no licence): [Afnon LG store edition](https://github.com/alequab/afnon-webos)'s `tools\fetch-adhans.ps1`
   downloads the adhans and its `tools\make-voice.ps1` records the lines; copy its `app\sounds` here. Without them
   the adhan is silent. Updates keep these files on the TV.
2. Package and install, with the boot script:
   ```powershell
   powershell -ExecutionPolicy Bypass -File tools\install-tv.ps1 -Tv <TV IP>
   ```
   The TV downloads the package from your PC; Windows may ask once to let Node through its firewall.

From then on Home offers each new version (Settings → Updates can install them by itself). By hand, on the TV's root shell:
`/var/lib/webosbrew/init.d/90-afnon-launcher update`.

To remove it: run `/var/lib/webosbrew/init.d/90-afnon-launcher lg-home`, delete
`/var/lib/webosbrew/init.d/90-afnon-launcher` and `/var/lib/afnon-launcher` on the TV, uninstall **Afnon LG**
(`tv.afnon.launcher`), and restart the TV.

**If the store edition is installed too** (`tv.afnon.lg`, also called Afnon LG; the launcher's first version used
its service): uninstall it (Homebrew Channel or `appInstallService/dev/remove`), or both would call the adhan.

## Releasing

1. Set `version` in `app/appinfo.json`, move the changelog's Unreleased section under it, and add the version's short lines
   on top of `Text.news` in `app/js/text.js`, in Arabic and English.
2. `powershell -ExecutionPolicy Bypass -File tools\release.ps1` builds `output\release\tv.afnon.launcher_<version>_all.ipk`
   without the recordings.
3. `gh release create v<version> output\release\tv.afnon.launcher_<version>_all.ipk --title "الإصدار <version> · Version <version>" --notes-file <notes>`,
   with the notes in Arabic first (What's new's lines for that version), then English (the same lines, then the changelog's
   section). The TV's update card shows the first four lines of each language.
   TVs offer it within a day.
4. `tools\site.ps1` publishes the website with the new version as its demo.

## Trying things in a browser

`node tools/serve.js` serves the launcher at http://localhost:8720 with the TV stubbed (arrows, Enter, Esc).
Test hooks in the address: `locale=ar|en|id`, `digits=western|eastern`, `set=city:makkah,night:1,theme:emerald`,
`open=day|daytimes|settings|apps|radio|size`, `at=<ISO time>` (the clock jumps there), `test=fast&fast=0..7` (a fasting card;
`&both`, `&short`, `&pinned`), `test=dim` (the dim screen; with `set=saver:mushaf`, `verse=2:255`), `test=clock` (the TV's clock not set),
`test=update&version=9.9.9` (a new version on offer), `call=<prayer>&time=<ms>` (the call screen),
`live=makkah`, `keys=down,ok,back`, `cityclock=1` (the city's clock, not the browser's) and `shot=1` (unscaled).
The website is `site/` with the screenshots and the app itself as its demo; `tools\site.ps1` builds it and
publishes it to the `gh-pages` branch, which GitHub Pages serves.

## Project layout

```
app/                  the launcher (a webOS web app: index.html, js/, css/, fonts/)
  js/app.js           every screen: Home, All apps, Prayer day, Settings, the call, radio, live, the dim screen
  js/prayer.js        prayer times (adhan-js), the 245 cities, time zones, the fasts
  js/text.js          every string in Arabic, English and Indonesian
  js/mushaf.js        the Quran's verses for the dim screen: names, orders, reading the text
  quran/              Tanzil's Quran text, unchanged
service/              its background service (Node): the adhan, reminders and spoken lines on time
boot/90-afnon-launcher the boot script: permissions, icons, first on screen, updates, sounds, uninstalling
tools/                install-tv.ps1, release.ps1, site.ps1, sweep.ps1 (many screens at once), serve.js (the preview),
                      hijri-table.js (the Hijri table and its check), tv-shell.js (root shell over telnet), fetch-translation.ps1 (the verses in English)
DESIGN.md             the design system and the checks before a UI change
site/                 the website; docs/screenshots/ its images
```

## Credits

The same as [Afnon LG store edition](https://github.com/alequab/afnon-webos): see [THIRD_PARTY.md](THIRD_PARTY.md).
Rules from [meypod/al-azan](https://github.com/meypod/al-azan) (Umm al-Qura in Ramadan, high latitudes, adjusting
the times), rebuilt here. Released under the [MIT licence](LICENSE).
