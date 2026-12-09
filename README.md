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

## Content sources

| Content | Source |
|---|---|
| Quran text | Uthmani Hafs text of the King Fahd Glorious Quran Printing Complex, via QuranEnc (packaged by `quran-json@3.1.2`) |
| Quran font | KFGQPC Uthmanic Script HAFS (King Fahd Complex; free to use and distribute unmodified) |
| Page/juz boundaries | `quran-meta` (Hafs, Madani 604-page mushaf) |
| Adhkar | *Hisn al-Muslim*, Sa'id ibn Wahf al-Qahtani, via `rn0x/Adhkar-json`; hadith collection names matched from `osamayy/azkar-db` |
| Prayer times | `adhan` (batoulapps) astronomical calculation |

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
