# Changelog

## Unreleased

- **This week's muscle map on Home.** A body map that starts blank every Monday and lights up as you train, brighter the more sets a muscle gets (1–3 sets dim, 4–6 stronger, 7+ full). It counts the muscle groups trained (of 6), lists what is still to hit, and when all six have had work the whole figure glows once that week.
- **Glow-up after a workout.** Finish a workout and Home shows the muscles you just worked lighting up, with "Just lit up: Legs". It plays once, not every visit, and is off under "reduce motion".

- **New look: graphite and crimson.** The app is now dark graphite with one crimson accent (the old maroon and pink tints are gone). A matching light version is available. **Data → Appearance** switches between Dark (the default), Light and Match phone; it is saved on the phone only and is not part of the backup. The home-screen icon, status bar and splash colour match.
- **Beat last time.** Each set shows what you did in that same spot last session ("Last time 100 × 12"). While you type, it lights up when you are ahead ("Beating last time · +1 rep"), ticked sets say "Beat last time", and the finish message says how many sets beat last time. Weight and reps are compared fairly (a lighter weight for many more reps counts), timed holds compare seconds, bodyweight compares reps, and nothing is shown the first time you do an exercise.

- **Frosted glass and motion.** The page behind the side panel and the Idea box is now softly blurred, the toast and rest bar are frosted, and the top bar turns frosted once content scrolls under it (solid at the top so it joins the header). Screens slide in, ticked sets stamp, the rest bar slides up and pulses, progress bars fill, and a new personal record flashes. Trained muscles, today's date, the week's dots and the Next up card have a soft glow. Everything switches off under the phone's "reduce motion" setting; `tests/motion.js` checks that and that motion never changes the layout.

- **Ideas for Claude.** An **Idea** button at the top of every screen opens a quick note box over whatever you are doing (a half-typed workout is untouched) and remembers which screen it was written on. **Ideas** in the side panel lists them, with Edit and Delete, and **Send to Claude** opens a ready-written GitHub note (labelled `feedback`) to press Submit on; Copy and Share also work. Claude reads them with `node scripts/feedback.mjs` when asked, ignores notes from strangers, and `CLAUDE.md` tells future sessions how to turn ideas into changes. Notes are part of the backup file.

- **Updates now arrive.** GitHub Pages lets browsers reuse files for 10 minutes, and the app's offline copy could keep showing an old version long after a deploy. The app now always checks for newer files, and when it finds them it reloads itself into the new version a moment later (unless a workout is in progress). A new test, `tests/update.js`, proves this by relaunching the browser against a server that behaves like GitHub Pages.

- **Home:** a week strip with a dot for each day you trained, a "Next up" card that rotates through your routines (with a body map of what it works), and a nudge when a muscle group has had no work for a week.
- **Explained progression:** every lift says why it opened at that weight. Three sessions stuck at the same weight with no extra reps now suggests a deload (about 10%); after a break of more than 4 weeks the weight never jumps up.
- **Muscle insights:** a body map on each routine, a "last 7 days" map with sets per muscle group on Progress, and tap-a-muscle browsing in the exercise library.
- **Tests:** a GitHub Actions workflow runs the logic, end-to-end, feature, saved-data, screen-sweep and layout-clash tests on every pull request.

## 1.0

- First version: workout logging with weight and rep carry-down, routines, progress, backup and restore, offline home-screen app.
- 110-exercise library with muscle diagrams (artwork from react-body-highlighter, MIT).
- Red, maroon and white diagonal design with a slide-out side panel.
- Rest timer, screen wake lock, mid-workout swap and add, editing past workouts, PR callout.
