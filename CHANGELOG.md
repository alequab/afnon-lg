# Changelog

## [Unreleased]

From Afnon's `tcl-live` branch (alequab's fork, 7b8d278: its 0.10.0.1, 0.10.0.2 and 0.12.0.1, with egyjs's 0.12), and from
cleanyourtv-WebOS (MIT) up to its dev build of 2026-12-28 (7bdf63a, after 1.6.39): its fixes to the parts of the boot script that
follow it.

### Changed
- Live stays on while you use the launcher. Its sound goes on in Settings, All apps and Today's prayers, and its picture is
  back with Home; it used to stop whenever Home was left. Another app, the radio and standby still stop it.
- Live: Back no longer stops it, its Stop button does. Down from its buttons folds the picture away and shows the apps, with
  the sound still on. The Live pill, which then names the mosque that is heard, or Back shows it again. The dim screen
  names it too.
- Live: after the adhan it connects again, as the radio does (Settings → Radio → After the adhan). The call to prayer used
  to end it.
- Live starts with the mosque watched last. It always started with Makkah.
- Live: more room under the picture (24px, was 14) and between the buttons (32, was 24), clear of the key hints.
- Settings → Display → Colours is a live view, as the text size is: each colour is on the whole screen, with Home in
  miniature beside the list, as soon as the remote reaches it. OK keeps it, Back returns to the saved one. Before, a list
  covered the screen, and each colour had to be saved and looked at on Home. While night mode is on it says that night mode
  has colours of its own.
- Home's arch: on a Friday Al-Kahf and the days to Ramadan show together, and in Ramadan Al-Kahf and the suhoor. One used
  to hide the other.
- Radio stations are quicker to try. Station opens on the list that has the current one, with the other list beside it
  (◀▶). While the radio plays, OK plays a station and the list stays open for the next one. OK on the one that plays, or
  Back, closes it.
- ◀▶ move a list longer than eight rows by eight: the surahs, the adhan voices, the methods, the cities.
- Favourites as icons only: larger icons (112px, were 72) with rounded corners, from each app's larger file, which the boot
  script now copies too. With six, an icon that fills its square needs no tile.

### Fixed
- The call to prayer: as its screen comes up, the keys do nothing for two and a half seconds, and no button is lit. They
  were meant for the app that was on, and an OK pressed there just then stopped the adhan as it began. Then Stop is lit, as
  before. The time counts from when the screen is seen, also when the TV is slow to bring Afnon to the front.
- The reminder before a prayer and the fasting cards on Home wait the same way when they come up by themselves. An OK
  pressed just then closed them unread.
- Today's prayers: OK on a prayer opens its adhan's two choices, on the one it has now, so an extra OK never turns an adhan
  off. One OK used to, without a word, and the screen opens on the next prayer: a double press on Home's button cost its
  adhan. Sunrise, which has no adhan, no longer shows a bell to switch.
- A double press does only what its first press was for. For 0.4 seconds after a screen, a list, a card, the call to prayer or a dark
  screen comes or goes, OK and clicks do nothing. The time counts from when the new screen is drawn, however slow the TV. The second
  press used to reach what had just come up:
  - A double click of the Magic Remote on Uninstall removed the app before its question was seen.
  - OK twice on a new version's chip installed it before its notes were seen.
  - OK twice on All apps, on Got it or on Dismiss could open an app, and in Settings switch every adhan off. On the radio's button it
    started the radio, and on the adhan's Stop it started the adhan again.
  - A quick OK after closing one of the open apps closed them all, and OK twice on Fasting reminders switched the first of them off.
  - A double click on the Home button of Today's prayers turned night mode on.
  - After a card or a call that closes by itself, the pause is one second.
- With the adhan switched off as a whole (Settings → Reminders), Today's prayers shows every bell off and opens a prayer's list on
  "Adhan off". It showed the bells on. Switching one on there brings the adhan back for that prayer only.
- With everything switched off, nothing sounds. The adhan switched off last still sounded every day. Fasting reminders with nothing
  else on stopped after two notices.
- An adhan comes once, and only if it is on. Moving a prayer's minutes just after its adhan called it again. If you opened an app as
  the adhan began, the launcher could come back over it a few seconds later.
- Arranging the favourites keeps the saved apps that aren't installed just now, each in its place. They were forgotten, and
  installing one again didn't bring it back to Home.
- Settings: a choice being changed (◀▶, before OK), the text size and the colours are dropped when another app opens, as an open
  list was. The Home key dropped them already.
- Arabic: the vowel marks in the help lines of Settings → Reminders («يُشغَّل», «يُفضَّل») are no longer cut, nor, at the largest
  text, the dots and tails of a name on two lines in Home's More row.
- A change made just before you open an app reaches the adhan's service at once. It waited a second and a half, which the TV could
  cut short.
- Close the call screen: After adhan also closes it a minute after Stop. It stayed until Back. When the adhan has ended, Dismiss is lit:
  OK used to start the whole adhan again.
- The reminder before a prayer says "Adhan off" for a prayer whose adhan is off, on Home and over other apps. On Home its minutes go on
  while it shows.
- Where Isha comes after midnight (Zurich, 10 June to 5 July), Home counts down to it. From midnight it counted to Fajr.
- Settings:
  - A click on the row being edited saves the new value. It dropped it.
  - The city you already have, picked again, keeps your calculation method and Asr school.
  - Room direction: OK on the untouched panel no longer saves north, and a direction can be set back to "Not set".
  - A new Hijri day reaches the fasting reminders at once, not the next time the launcher starts.
- The radio, or the live video, comes back after a new language, digits or text size. It ended.
- The adhan voices: the list opens in silence, and a voice plays when the remote moves to it. It used to play the current
  adhan aloud as it opened, at any hour. The hints say that moving plays them.
- A fasting card opened from Home's chip closes as soon as the remote moves on, as well as with OK and Back.
- The Home key also closes an update's card and a fasting card opened from its chip.
- A focused row or tile is drawn over its neighbours. The next one covered the lower edge of its ring.
- Magic Remote: the pointer lights and picks the rows of a list opened from Settings or from the radio card. It did neither.
  A list that opens under the pointer keeps its own focus until the pointer really moves. Until then a click on another row
  lights it, and one more picks it.
- Magic Remote: a section of Settings opens when the pointer rests on it, not when it crosses it on the way to a row. The tabs of the
  day in detail, the room direction and What's new answer a click. Moving the pointer no longer ends the black screen, which a key or a
  click does.
- Until the TV's clock is set, Home's button opens the TV's settings from the first second. Today's prayers came from the wrong clock.
- Key hints say what each key does there: on each button of a card, on Screen off, which also starts the radio, and in the lists that
  Back leads back from. While an update downloads, no hint offers OK.
- Screen and text size: an arrow at the end of a line no longer undoes a text size picked by hand, and the pointer's first
  press on a choice that is lit already no longer closes the view.
- Home's clock at its widest times ran under the Live pill in Indonesian, and in Arabic in the morning at the largest text.
  The radio's word gives way after the network's name.
- Live: a dropped stream's message was cut beside the buttons. The panel says it, and only the mosque's name is under it.
- The dim screen's clock stays inside the arch at its widest times (10:00 AM, 10:49 PM).
- Arabic: the two arrows in the key hints point outward, and the lines of Settings → Reminders keep off their rows' edges at
  the largest text. The room direction's keys stand in their order: OK stood before 45°, and with Western digits the whole
  line was mixed up.
- Arabic on newer LG TVs and in the website's demo: a hint's last letter no longer joins the next hint's first («فتح» beside
  «اضغط»). webOS 5 shapes each by itself and never showed it.
- HBO Max and Disney+ get past their loading screen. The clean-up stopped LG's ad manager (`admanager`), which both wait for as
  they open. It runs now, and LG's ad servers stay blocked (cleanyourtv-WebOS #47, reported on webOS 5.6 and 6.5).
- The Home key keeps working. LG can end the launcher's registration as Home after some hours, and the key then did nothing
  until a restart. The launcher's stand-in for LG's Home registers again, and if LG refuses, the next press starts it afresh
  (cleanyourtv-WebOS #354, reported on webOS 5.6).
- When the TV starts its Home in the background, to have it ready, the launcher waits for the Home key. It opened at once, over
  whatever was on (cleanyourtv-WebOS #34).
- Giving Home back to LG, by hand or because the stand-in did not start, leaves the Homebrew Channel's block on LG's updates in
  place. It could be lifted until the next restart (cleanyourtv-WebOS #87).
- The boot script ends at once and does its work in the background. The Homebrew Channel takes back its failsafe flag only after
  the boot scripts have ended, and a TV that goes off before that starts the next time without them: no launcher and no adhan
  (cleanyourtv-WebOS #325).
- An update brings its own stand-in at once. The older version's stayed until the TV was restarted.

## [1.6.1] - 2026-12-23

### Changed
- The launcher opens about a third sooner: 800 to 520 ms on the TV (65UN7240PVG), from the page's start to Home on screen,
  with a quarter less CPU. Each font was loaded twice (`rel=preload` doesn't match from the TV's own files), and Home was
  laid out again for each font and each size its times were tried at. Its fonts, app list and icons now come first, and it
  is laid out once.
- Screens open again in 9 to 20 ms of work instead of 36 to 79: one that isn't on stays laid out, outside the stage. All
  apps, Today's prayers and Settings are built while Home rests.
- Hijri dates come from Umm al-Qura's table instead of the engine's calendar (100 times quicker, and the same in the
  service). `tools/hijri-table.js` prints the table and checks each of its 106,665 days. A day's prayer times are worked
  out once.
- Off unless asked for (`touch /var/lib/afnon-launcher/warm`): when LG closes the launcher behind another app, the boot script
  starts it again there, hidden, so Home comes back sooner.
- Packages carry minified scripts.

### Fixed
- On opening, a fasting card's title and the strip's tags were fitted before their font had come, so a title could take two
  lines when it fits on one.
- After an update the boot script could put a second copy of the sounds (25 MB) inside the first.

## [1.6.0] - 2026-12-23

From Afnon's `tcl-live` branch (alequab's fork, faf8336), which now has egyjs's 0.10 and after.

### Added
- Settings → Display → Colours: seven schemes (lapis stays the default). Only the ground, surfaces and grey-blue text
  change; every pair of text and ground keeps 4.5:1 or more. Night mode keeps its own colours.
- Settings → Display → Dim screen: the Quran's verses instead of the next prayer, first surah to last or in the order of
  revelation, from where they stopped or from a surah picked from a list; or one verse a day. The text is Tanzil's
  (`app/quran/quran-simple.txt`, never edited). `tools/fetch-translation.ps1` downloads the English translation, which
  isn't in the source; without it the verses show in Arabic only.
- Up to six favourites, all on Home at once, and Settings → Display → Favourites as icons only. All apps' hold-OK list
  adds and removes them.
- All apps: hold OK on an app you installed to uninstall it, after a question. Never the launcher or the Homebrew Channel.
  The boot script does it, so a TV on an older one needs one restart first.
- Bahasa Indonesia, and American English for a city in the United States.

### Fixed
- Settings → Calculation method named Dhuhr, Asr and Maghrib for methods that add a minute to Dhuhr alone. The times were
  right.
- Ramadan: by day the arch says tomorrow's suhoor (none on the last day), Friday keeps Al-Kahf until Maghrib, and the
  evening before Ramadan no longer calls that Maghrib an iftar.
- With the room direction set, the Qibla's number is how far to turn from the TV, as its needle and words.
- Day in detail: on short summer nights, when Isha comes after the middle of the night, it shows only its necessity time.
- The dim screen says that the TV's clock isn't set instead of showing prayer times.
- Time left without seconds rounds up everywhere, as on Home. After Maghrib a fast's line leaves out the weekday that the
  date beside it already shows.
- Changing the update channel during a check drops that check's answer.

### Changed
- Today's prayers keeps the arch's words and the hint line where Home has them.
- The radio card dims Home behind it; the focus ring shows on plaster cards; buttons' rings no longer touch.
- Night mode: brighter gold and small text, an edge round the current window in the day in detail, and an outline on
  switches. An "off" switch has an outline by day too.
- The dim screen's words in night mode are clearer (4.5:1 or more on black).
- Long names shrink, then take a second line on a favourite, before they are cut. Nothing is smaller than 20px. A list longer than eight rows says where the focus is.

## [1.5.0] - 2026-12-23

From Afnon's `day-times` branch (alequab's fork: 22c5bb4, 19d7fae, 6d5fecd, ca2e5ae, 7eb186a, 2f76799, 4c7e095, 54302de,
c991195, 46ec7de) and its cities and Moroccan method.

### Added
- Home counts the days to Ramadan from 1 Rajab, on the arch's second line («رمضان بعد 46 يومًا»).
- Settings → Reminders → Turn the TV on for the adhan: the prayers picked turn the TV on from standby a minute before
  their call, and it goes back to standby after it unless someone used the TV. Off by default. It sets LG's own On Timer
  (through the boot script), at the TV's current volume; a timer the user set themselves is left alone.
- Settings → Display → Screen and text size: the screen's size (read from the TV's model), the seat's distance and the
  text size they suggest (100, 108 or 115%), beside a preview of Home. Offered once on the very first start.
- Settings → Updates: check and install, update by itself or only when chosen, and a test channel (pre-releases). Home
  shows a chip for a new version; its card says what is new, with Update now and Later.
- 53 cities, now 245 in 45 countries: 44 in Morocco, eight more in Canada, and Copenhagen. Morocco's Ministry of Habous
  as a calculation method (the same minutes as Afnon's Habous.java on all 63,360 times compared). Time zones as of IANA
  tzdb 2026f: Alberta, Manitoba and British Columbia no longer change their clocks, and Morocco is on GMT.
- Oman's Quran radio.
- A minute after the launcher opens with the TV's clock still not set, Home says what is paused and opens the TV's
  settings. The service schedules nothing until it is set.

### Changed
- New versions no longer install by themselves unless Settings → Updates says so. The boot script takes over from its
  old version at once after an update, without a restart.
- The live video connects again by itself after 2, 5 and 10 s, then OK tries again.
- Home: prayer times up to 44px (was 34), each prayer's name beside its tag, bigger favourites' icons, All apps a tile
  like the others, and names under the round header buttons.

### Fixed
- The language could change by itself: when the TV opened the launcher it passed its own `locale` object, which was
  saved as the language. Only the launcher's own words are read now, and a damaged value is repaired.

## [1.4.4] - 2026-12-23

### Fixed
- The service skipped an event less than a minute after another (the "time is ending" line 10 s after a reminder),
  and spoken lines could overlap. The next event is now set before the current one acts, and lines wait their turn.
- Moving quickly between radio stations or adhan voices no longer stops the one just chosen (the player's abort of
  the old one was taken for a failure of the new one).
- A radio or live stream that stops without an error is noticed after 20 s: the radio reconnects, the video says so.
- An error on the page no longer stops the clock, and is written to the service's log.
- Focus: kept after a call over an open list or a card, and on the same app when the list of apps changes. A reminder
  waits while a list is open, and a call closes the list (OK could open Today's prayers instead).
- The Home key goes to Home from any screen, closing the dim screen, lists and full-screen video.
- The clock and the header's buttons no longer overlap with a long Wi-Fi name or while the radio connects: the name
  gets shorter, then leaves only its icon.
- LG's screensaver no longer opens the dim screen over a playing live video.
- `at=` (the preview) moves every screen, and from its first drawing.

### Changed
- Settings → What's new has 1.4.4.
- Back returns the focus to where it was on Home (the gear, a tile, All apps), and from the stations to the readers.
- The pointer: OK acts only on what is under it, and the wheel scrolls lists, All apps and What's new.
- Home's hint line says that Back shows the open apps.
- Night mode: small text in Settings and Today's prayers is easier to read (4.5:1 or more). A switch that is on is
  plaster, not gold: gold is the focus.
- A clearer compass on Today & Qibla.
- Less writing to the TV's flash: the page's once-a-minute sign is in memory, and the service's state is saved only
  when it changes, whole or not at all.

## [1.4.3] - 2026-12-09

### Added
- Monday's and Thursday's fasting cards have a hadith too, as every other fast does (Afnon has none for them):
  Monday «ذاك يوم ولدت فيه، ويوم بعثت، أو أنزل علي فيه» (Muslim 1162), Thursday «تعرض الأعمال يوم الاثنين والخميس،
  فأحب أن يعرض عملي وأنا صائم» (al-Tirmidhi 747, which he calls «حسن غريب»), both matched in the Shamela library.
  Their card stays the smaller one, and shows the hadith on its first card only, for 20 s like the others; the
  short cards after it are unchanged. The other six fasts' hadiths were checked again in Shamela: all as given.

### Changed
- Settings → What's new has 1.4.3.
- The day in detail, one prayer at a time: turning to another prayer no longer swings the whole page, words and all,
  by 24° (as in Afnon). The old page fades where it is (its words first), the new ring sweeps in along time from the
  page's start (from its end when going back), each mark's name comes as the sweep reaches its tick, and the middle
  and the table of windows fade in with a small rise, row after row. Nothing that is read ever tilts; the tabs change
  at once.

## [1.4.2] - 2026-12-09

From Afnon's `day-times` branch (alequab's fork: 0e48c6b, ef3e658, 19ee762, a8ed3a8, dc93789, 0a4ec8a).

### Added
- **The day in detail** («تفاصيل اليوم»), from a pill beside Home on Today's prayers: the day from Fajr to the next
  Fajr in three looks (half circle, one prayer at a time, day band; OK turns to the next and remembers it). It shows
  the five forbidden times (after Fajr, at sunrise, at the zenith, after Asr, as the sun yellows), the chosen and
  necessity times of Asr and Isha, Duha, midnight and the last third, the window now with its time left, and one line
  for the forbidden time now or next. The arrows pick a window (or turn the prayers); a picked window shows why, and
  the hadith it rests on word for word with its source (Muslim 612, 681, 831, 832; al-Bukhari 586, 1145). The edges
  set by estimate (sunrise +15 min, zenith −10, yellowing −15, after Ibn Uthaymeen) carry ≈. Drawn on a canvas in
  Afnon's coordinates; the ring's words are written straight along the ring, since a canvas can't bend Arabic.
  Test: `?open=daytimes&look=0..2&at=<ISO time>`.
- `DESIGN.md` (Afnon's design system, "The Lit Mihrab", with its TV checks) and `.impeccable/design.json`, for the
  impeccable skill; `tools\sweep.ps1` renders a screen in headless Edge across languages, looks, dates and times.

### Changed
- Settings → What's new has 1.4.2.
- README opens with the Bismillah and the blessing in Kufic (gold, one picture) and a smaller title.
- `at=` with `open=` keeps that screen instead of going to Home.

## [1.4.1] - 2026-11-25

### Changed
- Settings → What's new has 1.4.1.
- From a design review of every screen against Afnon's DESIGN.md: in night mode, Mist is #8C8679 (4.6:1 even on the
  radio card), the small gold words (the next prayer's tag and its ص/م, Settings' preview) take the night Dawn Gold,
  and the cards' label and secondary words reach 4.6-4.8:1 (were 3.5 and 2.9:1). The letter shown for an app with no
  icon is plaster, not gold, and 20px; Settings' preview ص/م is 20px.

## [1.4.0] - 2026-11-25

From Afnon's TCL build (alequab's fork, `tcl-features` 2f76799, 1818031, 759c683, 5b5a95e) and cleanyourtv-WebOS #286.

### Changed
- Mondays and Thursdays are on by default in Settings → Reminders → Fasting reminders (Afnon leaves them off).
  Settings already saved keep their choice.
- Fasting reminders come after each of the five prayers before a fast's suhoor: Fajr, Dhuhr and Asr of the day
  before, then Maghrib and Isha of its evening (Mondays and Thursdays once, after Maghrib). The first card for a fast
  is the full one; later ones are short (no hadith, 8 s). The service's toast over other apps follows the same
  prayers (`Prayer.fastSlot`, `fastDue`, `fastInfo`; `fastAfter` is gone).
- The card's title names the day and its weekday («غدًا الاثنين: ثاني الأيام البيض», «غدًا الخميس: صيام 3 ذي
  الحجة»); English keeps its short title. Its last row starts with the fast's weekday and Hijri date.
- A fast that falls on a Monday or Thursday adds «يوافق يوم الاثنين، فاجمع فيه بين النيتين» and Ibn Baz's «وافق
  خيرًا على خير» (Fatawa Nur ala al-Darb 16/434-435), whatever the Monday and Thursday switch says.
- Home: the gold note after the date is now a chip under the dates, gold until opened; OK shows the card again,
  until Back (2 minutes at most). Down from the header and Up from the favourites reach it.
- Home's countdown is h:mm, rounded up, until the last 15 minutes, then m:ss; Prayer day keeps its seconds.
- When the next prayer's adhan is off, the arch says «الأذان متوقف» instead of «الأذان 4:53».
- The dim screen is 1.2× larger, and its fast line names the day.
- Night mode's Mist is #847E73 (4.9:1 on the night ground, was 3.4:1).
- The clean-up also blocks the ad servers of the TV's own LG services country (`<cc>.ad.lgsmartad.com`,
  `<cc>.info.lgsmartad.com`), as cleanyourtv-WebOS does, so LG's ad manager is refused at once.
- Test hook `test=fast&fast=N` takes `&both`, `&short` and `&pinned`.
- From a design review against Afnon's DESIGN.md: the fasting chip is 48px with a lapis fill, 24px words and a
  3px gold outline until opened, on the Gregorian date's line; the night button is an outlined crescent with a
  star; the prayer cells' am/pm markers are 20px.
- Settings → What's new has 1.4.0.

## [1.3.5] - 2026-11-18

### Changed
- Settings → What's new has 1.3.5.

### Fixed
- The screensaver fix still failed after an update: LG keeps a closed launcher's registration for a while and
  refused the new one under the same name («The client is already registered»). Each start now registers under
  its own name.

## [1.3.4] - 2026-11-18

### Changed
- Settings → What's new has 1.3.4.

### Fixed
- 1.3.3's screensaver fix didn't take at the first start after the self-update: the TV reopened the launcher
  before its permissions were back, and LG refused it. The update now opens the launcher again after setting them,
  and the launcher asks LG again 30 s later if refused (logged).

## [1.3.3] - 2026-11-18

### Changed
- Settings → What's new has 1.3.3.

### Fixed
- LG's own screensaver came over Afnon after a while without a key. Afnon now says no to it while it is in front
  and shows its own dim screen instead, with or without the radio (the boot script gives the launcher the
  `tv.management` group this needs). Behind another app, LG's screensaver comes as before.

## [1.3.2] - 2026-11-14

### Changed
- Settings → What's new has 1.3.2.

### Fixed
- With the reminder or fasting card open on Home, the Magic Remote's pointer resting over a tile took the focus, so
  OK opened that app instead of closing the card (on the TV: LG's Photo & Video, which asks for the PIN). Only the
  card's buttons take the focus now, as with the radio card.
- Test hook `at=` with the dim screen: it faded and moved every second (it compared the moved clock with the real
  moment it last moved). Drifting and the radio's dark time keep real time.

## [1.3.1] - 2026-11-14

### Changed
- The dim screen shows a fast as Afnon's screensaver does on the TCL: under the time left, the fast's icon (the full
  moon, the Kaaba, Arafah's hill, a calendar for Mondays and Thursdays) and «غدًا: …», then «السحور حتى …». On a
  fast's evening the column starts higher and two gaps are smaller, so the radio row stays inside the arch.
- Settings → What's new has 1.3.1.

### Added
- Test hooks: `at=<ISO time>` now moves the dim screen's clock and the fasting card's own check with Home's (calls
  and reminders keep real time, and a test doesn't mark the fast as shown); `test=dim` shows the dim screen without
  starting the radio.

## [1.3.0] - 2026-11-14

### Added
- **Fasting reminders** (from Afnon's TCL build), Settings → Reminders → «تذكير الصيام», one switch for each: the
  evening before a voluntary fast, 10 minutes after Maghrib, a card on Home with its icon, its day among its days as
  dots, the hadith on its virtue and its source, and the fast's date with suhoor's end. Once for each date. The White
  Days (13, 14, 15), 1 to 8 Dhul-Hijjah, Arafah, Tasu'a (the Ashura switch brings it too), Ashura, the start of Six of
  Shawwal, and Mondays and Thursdays (off by default; a smaller card, title and date only). Never for Eid, the Days of
  Tashriq, Ramadan or the day of doubt; the Hijri adjustment counts. Over another app the service shows a toast instead.
  From the evening until its Fajr the fast's name is in gold after Home's date, and on the dim screen with suhoor's
  end. Test hook `test=fast&fast=0..7`. The Hijri date is now `Prayer.hijriOf`, shared by the page and the service.

### Fixed
- Lists show one highlighted row, the focused one: the current choice had a filled row as well, so two rows looked
  selected. It is now gold words and a check at the end.
- The method's help says «بزيادة 1 دقيقة», not «1 دقائق» (the methods that add a minute to Dhuhr).
- Settings → Reminders → Spoken reminder says it plays «حان الآن موعد صلاة …», as it does since the last change.
- Self-updates follow GitHub's redirects when asking for the latest release, so they keep working if the
  repository is renamed.
- Settings rows fit above the key hints when a section has nine of them (Reminders, with the fasting row).
- Settings → Radio → Screen off while listening: its English help no longer runs past the row ("Saves power · the
  radio plays on · any key wakes it").

### Changed
- Settings → What's new has 1.3.0.
- **The name is now Afnon LG** (أفنون LG), as egyjs agreed in afnon-android-tv-launcher#31: the app's title on the TV, the README and the website. This is the Home-screen edition for rooted TVs; the store edition (`tv.afnon.lg`, alequab/afnon-webos) has the same name. The app id and the repository stay as they are, so updates keep coming.
- On Friday the spoken lines use Dhuhr's recordings («حان الآن موعد صلاة الظهر» in Lutfi Khamis's voice) instead
  of the old computer voice's Jumu'ah lines, until Jumu'ah is recorded in the same voice (`JUMUAH_CLIPS`).
- The spoken reminder before a prayer says «حان الآن موعد صلاة …» in Lutfi Khamis's voice, in place of the old
  computer voice's «اقترب موعد صلاة …» (`BEFORE_AS_NOW`).

## [1.2.0] - 2026-10-30

### Added
- **The launcher is the TV's Home:** a stand-in is bind-mounted (in RAM) over LG's Home program, so the Home key
  and the end of every app open the launcher, with no LG bar. LG's Home comes back by itself if the stand-in isn't
  running within 30 s; `90-afnon-launcher lg-home` gives it back until the next restart, `no-home` for good.
- **LG's ads, LivePlus, telemetry and suggestions off** while the launcher is Home (stubs mounted in RAM over
  their programs, services stopped, ad servers in a RAM copy of /etc/hosts); `no-debloat` leaves them alone.
- **Back on Home** (a second time, with focus on the arch) lists the open apps: «إغلاق الكل» or one by one.
  These three are ideas from lasharor's cleanyourtv-WebOS (MIT), written anew here.

### Fixed
- **Reminders that never came:** when the page started or came back just after a reminder's moment (an update
  restarting it), it took the reminder as already given, while the service had left it to the page; and after
  the reminder minutes were changed (10 → 5) the same prayer's reminder was still taken as given. The same for the
  end-of-time warning and «حان الآن». The service also believes the page's "I'm in front" for 90 s, not 3 min.

### Changed
- Settings → What's new lists the launcher's own releases (1.0.0 to 1.1.1) instead of the Afnon app's, each
  headed «الإصدار …» / "Version …".

## [1.1.1] - 2026-10-30

### Changed
- The Home key opens LG's own Home bar again, as before 1.1.0: putting the launcher over it showed the bar for
  a moment first. The boot script still notes in its log when the TV closes the launcher.

### Fixed
- The warning before a prayer's time ends was silent for Jumu'ah (Friday Dhuhr), which has no recording of its
  own: it now says Dhuhr's line, since Jumu'ah's time ends at Asr too.

## [1.1.0] - 2026-10-30

### Changed
- **Standalone:** the launcher has its own service (`service/`, `tv.afnon.launcher.service`) for the adhan, the
  reminders and going back to the app or input after the call; the Afnon webOS app is no longer needed.
- **The Home key opens the launcher:** the TV's own Home bar is put back behind it as soon as it comes up.
- Holding Back or OK acts once; held Back no longer runs back through every screen.
- The demo apps in the screenshots are real TV apps; app tiles take their letter after «ال».
- README: the Homebrew Channel and how to root (SlopBro, cani.rootmy.tv).

### Fixed
- **After a power cut** the TV starts with its clock not set (1 January) and LG's time server can take minutes:
  the launcher hides the times until the clock is set, and the boot script now sets it within seconds from the
  date of an HTTPS answer. The launcher also recalculates when the clock jumps.
- Settings lists: a chosen item below the focused one no longer covers its ring.

## [1.0.0] - 2026-10-30

The first release.

### Added
- **Updates from GitHub releases, no server in between:** the boot script looks at this repository's latest
  release once a day (not while the launcher is on screen), installs its .ipk when it's newer than the TV's, and
  takes the boot script from the same release. Releases carry no adhan or voice recordings, so the TV's are kept
  in `/var/lib/afnon-launcher/sounds` and put back after every install. `90-afnon-launcher update` checks at once.
  `tools/release.ps1` builds the release package.
- **A website** on GitHub Pages: a page in Arabic and English with the screenshots, and the launcher itself as a
  live demo in the browser (`site/`; `tools/site.ps1` publishes it to the `gh-pages` branch). Screenshots in `docs/screenshots/`, rendered
  from the browser preview (`shot=1`, `cityclock=1`), so no personal data is in them.
- Test hooks `open=apps|radio`, `cityclock=1` and `shot=1`.
- **From Afnon 0.7 and its TCL build:**
  - The Oman Ministry of Awqaf's method («وزارة الأوقاف والشؤون الدينية، سلطنة عُمان»): Fajr and Isha at 18°,
    5 minutes added to Dhuhr, Asr and Maghrib, fitted to the ministry's own timetable; every Omani city uses it.
  - 56 more cities, 192 in all: 11 more in Oman, 44 more in Indonesia (each in its own time zone: Western,
    Central or Eastern Indonesia, since this TV keeps the city's clock) and Albany, NY. Muscat moved to where the
    ministry's Muscat timetable matches.
  - «أوشك وقت صلاة … على الانتهاء»: a spoken warning before the current prayer's time ends (Fajr at sunrise,
    Dhuhr, Asr and Maghrib at the next prayer, Isha at Fajr), with its own setting, Settings → Reminders → Before
    the time ends: 5 to 30 minutes, or off (15 by default). The page says it when in front, the service otherwise.
    The recordings (and «حان الآن موعد صلاة …») are Lutfi Khamis's, as on the TCL; not in the repo. Jumu'ah has no
    recording yet, so its ending is silent.
- Test hook `at=<ISO time>`: Home's clock jumps to that moment.
- **Settings → Adjust the times** («تعديل المواقيت», its own section), as in meypod/al-azan: Fajr, Sunrise,
  Dhuhr, Asr, Maghrib and Isha each on a row with − and + round the minutes («+2», «0», «-3»), up to 30 earlier
  or later, with today's adjusted time under the name. Home, Prayer day, the reminders and the adhan all use the
  adjusted times (the service gets them with the other settings).
- **Settings keys, as the TCL build's fix:** the arrows only move (▲▼ through sections or rows, toward the start
  back to the sections). OK is the only key that changes anything: a list opens, a switch flips, or a choice or
  a stepper starts editing with a ring round it; then ◀▶ move an unsaved draft, OK saves and Back cancels.
  «✓ تم الحفظ» shows at the end of the hint line for 2 s after each save.
- **The Magic Remote's pointer works:** the cursor was hidden by the page's style. Hovering focuses, clicking is
  OK; in Settings − and + and a choice's options act at once; with the radio card open only its buttons respond.
- Home as on Android: four favourites, a More row of five apps and an All apps tile with the count, in place of
  the radio card. Radio and network pills join Live in the header; the radio card opens from its pill.
- All apps: five columns, three rows in view, the next prayer's chip, and an info bar with the focused app and its
  place in favourites. Hold OK to arrange favourites.
- App icons: the boot script copies them into the launcher's folder, at boot and whenever an app comes or goes.
  An app without one shows its first letter. Night mode dims them.
- Live TV, HDMI 1 and 2 and the TV's Settings in the app list; Arabic names for the TV's own apps.
- The boot script gives the launcher its permissions (apps, network, Afnon's service), opens it when the TV turns
  on, and makes it the TV's last input as it turns off, so the TV starts on Afnon instead of HDMI.
- `tools/install-tv.ps1`: package, install over Homebrew Channel's telnet, put the boot script in place.

### Changed
- Jumu'ah replaces Dhuhr on Friday until its Maghrib, then the strip says الظهر again (Afnon's TCL build).
- The «مباشر» pill plays Makkah at once when nothing is on, and otherwise goes down to the buttons under the
  panel (Full screen, the other mosque, Stop), as the TCL build does now. No list in between.
- The arch countdown fits with ten hours or more left: in Marcellus "10:00:00" was 575 px in the 520 px arch. It
  gets a little smaller until it fits, measured with the minutes and seconds as zeros, so its size changes at
  most when the hour does.
- **The call to prayer opens in the launcher,** not in the Afnon app, so the launcher's own adhan voice and call
  settings are used. Afnon's service opens whichever app names itself to it (the launcher does on every message).
  When the call closes, the TV goes back to what was on screen (an HDMI input, YouTube…): the service notes it,
  with a permission the boot script grants. The launcher never closes itself after a call.
- The project is called **Islamic Launcher for LG TV** (the app's title on the TV too); it is built on Afnon.
- No grey loading screen when the launcher opens (`spinnerOnLaunch`, `noSplashOnLaunch`), and the first screen
  waits 1.5 s at most for its fonts.
- Back on Home no longer closes Afnon: it is the Home screen.
- The Hijri date turns at Maghrib, as the Islamic day does: from Maghrib to midnight it shows the next day's date,
  and its weekday with it (Friday evening reads السبت). The weekday moved from the Gregorian line to the Hijri
  one (Home, Prayer day, the dim screen). Ramadan follows the Hijri day, so its first night shows the suhoor and
  the night of Eid doesn't; «سورة الكهف اليوم» shows from Thursday's Maghrib to Friday's. Jumu'ah still replaces
  Dhuhr on the calendar Friday.
- Two more adhan voices: «المسجد النبوي» and «راغب مصطفى غلوش», the recordings meypod/al-azan uses (copy
  `app/sounds` from Afnon for LG webOS after its `tools\fetch-adhans.ps1`, as for the others).
- Umm al-Qura (the Saudi cities): Isha is 2 hours after Maghrib in Ramadan instead of 1½, from the first night of
  Ramadan to the last, as Saudi Arabia's calendar and meypod/al-azan have it. Checked against al-azan's setup of
  the same library for every city over a year.
- Cities above 48° (London, Birmingham, Manchester, Paris, Berlin, Frankfurt, Amsterdam, Brussels, Vienna): where
  summer nights never get dark enough for Fajr's and Isha's angles, they are now a seventh of the night from
  Maghrib and before sunrise, as al-azan has it (London, 21 June: Isha 22:25 and Fajr 03:40, both 01:02 before).
  All cities now match al-azan's times all year, except the Singapore method's, which round to the nearest minute
  as the Android app does (al-azan rounds up).
- The radio card's buttons stay on one row: Screen off no longer jumps below the others when a station is
  picked or the radio starts or stops.
- Arabic letters that drop below the line are no longer cut off in one-line names and titles.
