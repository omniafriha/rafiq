# رفيق | Rafiq

> خطوة صغيرة كل يوم، تقرّبك من ربنا.

A personal Islamic worship companion: an installable, Arabic-first (RTL) Progressive Web App.

## Phase 1 (done)

- **رحلتي اليوم** dashboard: Gregorian + Hijri date, next prayer with a live countdown, daily Quran goal, adhkar status, night prayer, last 7 days. Cards can be reordered or hidden.
- **Prayer times** (Adhan library, Egyptian General Authority of Survey by default, Africa/Cairo), city list or device location, method and Asr choice, per-prayer minute adjustments.
- **Three-level prayer tracker**: in time calmly (green ✓), in time but rushed (orange ✓), after its time (red clock). Editable, any prayer can stay unrecorded. Stats per day/week/month/quarter/year, per prayer, 8-week trend, monthly calendar heatmap.
- **Quran reader**: all 604 Madani pages, surah/juz/page navigation, last position, bookmarks, saved verses with personal notes, reading history, font size, swipe.
- **Reading accounting**: actual pages read and goals covered are tracked separately. With "flexible balance" on, extra pages may cover future goals; they are never recorded as pages read on those days. Strict mode needs reading every day.
- **Adhkar** from Hisn al-Muslim: morning, evening, after prayer, sleep, waking, tasbeeh/tahmid, istighfar, rain/wind/travel, favourites, tasbeeh counter. Each shows count, chapter of Hisn al-Muslim and the hadith collection where known.
- **Motivation**: encouraging, never guilt-based messages and milestones (1, 3, 7, 14, 30, 90, 365 days).
- **Six themes** (Galaxy, Pink, Nature, Classic, Midnight, Sky), each light and dark.
- **PWA**: installable, works offline (Quran text and fonts are cached), data saved on the device, JSON backup/restore.

## Phase 3.5 (done)

- **Memorization (جزء الحفظ)**: pick any surah; it is split into rub' al-hizb units (short surahs are one unit), one per week, weeks start on Saturday. Tarteel-style session: tap an ayah to play from there, repeat each ayah 1/3/5/10 times, repeat the whole range 1/2/3 times or continuously, speed, reciter (default Mishary Rashid Alafasy). Self-test mode hides the words, reveals word by word, and lets her mark each ayah right / needs review.
- **Voice recitation (تسميع بالصوت)**: in the self-test mode she taps «سمّعي بصوتك» and recites. The browser's speech recognition (Apple in iPhone Safari, Google in Chrome; needs internet) turns her voice into words, and each hidden word appears when she says it. A wrong or skipped word stays hidden until the end of the ayah; then it turns red with a short tone, the ayah is marked «محتاجة مراجعة», and it waits before the next ayah. A correct ayah is marked «صح ✓» and it goes on by itself. «مش فاكرة» reveals the next word. Matching logic is in `src/lib/tasmee.ts` (tests in `tests/tasmee.test.ts`). It does not check tajweed, and a general speech recognizer can mishear a correct word. "Listen to all memorized" plays every memorized unit in order.
- **Tajweed colours** in the mushaf and the memorization view, with a legend.
- **Sunnah/nawafil** toggle next to each prayer.
- **Nightly review** («عملتي إيه النهارده؟») at a chosen time (default 22:00): fill prayers, sunnah, Quran, memorization, adhkar, night prayer and two short notes; ends with a kind message. Until push exists it shows as a card on the home screen after that time, and at `#review`.
- **Reading start point**: the wird can start from any surah or page.
- **Celebrations**: confetti and an encouraging message once a day when the wird, an adhkar section or all five prayers are done, and when a memorization unit is marked memorized.
- **Royal theme** (emerald and gold, new default) and a richer look for all themes.

## Streaks and separate memorization tab

- **استمراريتي** (first card on the home screen, also at the top of «رحلتي»): days in a row and the longest run for the four daily basics. A day counts when the whole morning / evening adhkar section is finished, at least one Quran page is read, or all five prayers are recorded. A run only breaks after a whole day passes without it. One kind line names what is left today, or the run that would break. Logic in `src/lib/habits.ts` (tests in `tests/habits.test.ts`).
- **الحفظ** has its own tab, so memorization (e.g. Al-Baqarah) is kept apart from «ورد اليوم», the daily khatma wird.

## الشرح البسيط (simple explanation)

Tapping an ayah shows the documented tafsir, then a short Egyptian Arabic reflection: what the ayah says, a real-life situation, and one small step for today. It is written for the app, is labelled as not tafsir and not a fatwa, and names the tafsirs it relies on. Texts are in `public/data/simple/{surah}.json` (offline); a new surah also needs its number in `SIMPLE_SURAHS` in `src/lib/tafsir.ts`. Quoted words between ﴿ ﴾ must be copied exactly from the mushaf text (a test checks this). Done so far: Al-Baqarah 1-25.

## Content sources

| Content | Source |
|---|---|
| Quran text | Uthmani Hafs text of the King Fahd Glorious Quran Printing Complex, via QuranEnc (packaged by `quran-json@3.1.2`) |
| Quran font | KFGQPC Uthmanic Script HAFS (King Fahd Complex; free to use and distribute unmodified) |
| Page/juz boundaries | `quran-meta` (Hafs, Madani 604-page mushaf) |
| Adhkar | *Hisn al-Muslim*, Sa'id ibn Wahf al-Qahtani, via `rn0x/Adhkar-json`; hadith collection names matched from `osamayy/azkar-db` |
| Prayer times | `adhan` (batoulapps) astronomical calculation |
| Tajweed colours | Tanzil Uthmani text (tanzil.net) with GlobalQuran tajweed marks, via npm `@kmaslesa/tajweed` (U+0672 written back as U+0670 so fonts draw it) |
| Memorization units | rub' al-hizb starts from `quran-meta` HizbQuarterList |
| Recitation audio | EveryAyah.com per-ayah MP3 files (streamed, or downloaded by the user to her own phone; no files are kept in this repo) |

Hadith authenticity grading is not shown yet (it is in the book's footnotes); the app says so instead of guessing.

## Known limits (honest list)

- **Reminders/notifications** are not active yet: a closed PWA cannot run timers, so they need server push (Phase 2). Preferences are saved already.
- **iOS**: web push works only after installing to the Home Screen (iOS 16.4+). A PWA cannot make a real iOS Home Screen widget; that needs the native app (Phase 5).
- **Hijri date** uses Umm al-Qura; Egypt announces months by sighting, so a ±2 day offset is in settings.
- Data lives on the phone until Supabase is connected (`supabase/schema.sql` is ready, with Row Level Security).

## Develop

```bash
npm install
npm run dev        # local dev server
npm test           # unit tests (reading accounting, dates, prayer times, stats, data)
npm run build      # production build in dist/
node scripts/prep-quran.mjs && node scripts/prep-adhkar.mjs   # rebuild content data
```

The AI assistant planned for Phase 4 is called **دليل (Dalil)**.

## Morning and evening adhkar wording
The morning section shows the book's text without the «وإذا أمسى قال» brackets, and leaves out the dhikr the book marks «إذا أمسى». The evening section shows only the evening wording, written out in full (`EVENING_TEXT` in `src/data/adhkar.ts`), and leaves out the two adhkar the book marks «إذا أصبح». Al-Ikhlas, Al-Falaq and An-Nas each have their own page and counter in both sections; progress saved before that split is carried over when the app loads. `tests/adhkar.test.ts` checks the words against the evening list in `scripts/src-azkar-osamayy.json`.

## Adhkar countdown
Each dhikr shows how many times it should be said (chip at the top). The big circle starts at that number and counts down with every tap, with a ring that fills up; at zero it shows ✓ and moves to the next dhikr.

## Notifications

Settings → الإشعارات: daily «ها عملتي إيه النهارده؟» (22:00), Friday Surat Al-Kahf, a weekly memorization reminder (Wednesday by default), and optional morning, evening and sleep adhkar and Quran wird. Each has its own time. They are sent by the small worker in `push/` (see `push/README.md`). Tapping a notification opens the matching screen.

## Offline recitation (اسمعي من غير نت)

In «الحفظ» she can download the current rub', the whole surah, or any other surah, in the chosen reciter's voice, and play it with no internet. `src/lib/audio.ts` does the work and `src/components/OfflineAudio.tsx` is the card and the downloads list.

- One MP3 per ayah in Cache Storage (`rafiq-audio-v1`), so a rub' and its surah share files and a stopped download continues where it was. The app's own data (`rafiq.v1`) is never touched.
- Downloads stop when the phone suspends the app; they continue by themselves when the internet or the app comes back, or with «كمّلي» after a full close.
- Sizes shown before a download are estimates (letters in the ayat × bytes per letter); after 20 files they are based on her own downloads. Sizes of saved files are exact.
- iPhone: the home-screen app and Safari have separate storage, so download from the home-screen app. Removing the app from the home screen removes the downloads.
- Source: EveryAyah.com publishes no licence text. Recitations belong to their reciters, so files go straight from the source to the phone, for personal listening, and are not re-hosted. Ask for permission before making Rafiq a public or paid product.
