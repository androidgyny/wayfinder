# Regression checks

Run `minuet.cjs` for Ulm row sizing, endpoint wrapping, cover peek, search restoration and persistence.

Run both `library-actions.cjs` and `category-sidebar.cjs` when changing the shared Hold X and Hold LB/RB menus. Check both on light and dark layouts with long labels and small screens.

## First launch and layout checks

- `alexandria-regressions.cjs` exercises Launchbiz’s densities, optional pane, play history, category pins, search return, per-section order, deep scrolling and preview restoration.

- `mixtape-first-run.cjs` checks a new library, the first save, the empty Favorites shortcut and a saved alternative preset.
- `first-save-layouts.cjs` opens the picker with the controller in each layout, saves a game and checks focus after reload. `compact-first-game.cjs` also checks touch targets at four sizes.
- `launchbiz-search.cjs` verifies that the first result stays visible when the keyboard closes. `empty-search-controls.cjs` checks the actions, count and contrast around empty results.
- `missing-local-covers.cjs` checks icon fallback and replacement artwork in Mixtape and shared cover cards.
- `itomes-held.cjs` exercises held navigation with delayed artwork and checks the Index view.
- `text-list-window.cjs` and `vienna-window.cjs` use 5,000 games to check scroll extent, distant selections, resizing and the number of mounted rows or covers.

## Other regression checks

`native-shelf-touch.cjs` uses Chromium touch events to check momentum, repeated swipes, controller handoff and launch targets in 17 native scrolling layouts. It also checks the focus ring after an exact carousel snap in Cognate.

`shelf-positions.cjs` checks search recovery in all layouts, including kept cards in Copenhagen. It checks Dawn’s density controls after resizing and Fresh Ink’s column selection after visiting a short final row.

`navigation-covers.cjs` checks visible covers after rapid navigation across all layouts and additional Hong Kong and Tacoma views. `prague-covers.cjs` uses 1,200 games with distinct, delayed cover requests. It checks that rapid horizontal reversals finish loading the current rows without vertical input and that only nearby rows request artwork.

`large-list-navigation.cjs` covers Oxford and Prague with 1,200 titles at six viewport sizes, including distant jumps, native scroll extents, category memory and focus. The isolated Android performance mode checks the last game in each layout and Palo Alto's preview frame outside the timed section.

`raincheck.cjs` checks Seattle Home, game pages, search, grid focus, persistence, touch flicks, density, direct play and empty libraries. Seattle handles gestures separately from the native shelf scrollers.

`long-shelf-regressions.cjs` checks bounded rendering in Seattle, Hong Kong's list and Ulm with 1,200 games. It covers rapid navigation, distant jumps, scrolling away from a focused game, resizing and category returns. It also checks Seattle's discovery shuffle and pinned apps, and verifies that Vienna keeps unrelated previews mounted.

`preview-frames.cjs` compares rendered artwork and frame treatments, including shadows, selected artwork, aspect ratio and caption clearance at desktop and compact sizes. It also checks Taipei's grid and Abbotsford's text-only settings.

`appearance-isolation.cjs` compares hidden and selectable preferences across every layout, including cold start, custom fonts and artwork toggles. `backdrop-compatibility.cjs` covers image, gradient, custom and flat backgrounds plus Taipei's separate grid. `apps-layout-isolation.cjs` checks the Apps section manager and editor buttons across layouts at four screen sizes. Use `-e mode appearance` in the isolated Android runner to verify the rendered preferences and Apps button hit areas in the device WebView.

`interaction-feedback.cjs` uses 1,200 games to check all layouts for a single visible, held press, stable hit areas and cancellation. It compares settled frames in Bath, Taipei and Sedona and checks favorite feedback, failed saves, reduced motion and persistence.

`keyboard-shelf.cjs` opens library search across every layout, checks the keyboard shelf, and taps a search result to verify the restored selection.

`search-focus-regressions.cjs` checks every layout with matching results, no matches and an empty library. It covers controller and keyboard shortcuts, touch entry, focus after keyboard dismissal and Back. The isolated Android keyboard audit also checks Bath with the real IME.

`mixtape-motion.cjs` checks Tacoma’s bounded 1,200-game list, deep shelf and category returns, search cancellation, jump groups, artwork after fast reversals, restart persistence, and resizing.

`tacoma-artwork-regressions.cjs` checks Fill/Fit in favorites, recently played,
category previews, title-view artwork, and settings previews at six screen sizes.
It covers small app icons, square/landscape/portrait images, resolution-independent
frame sizing, 2:3 cover geometry, and containment within the artwork panel.

`portland-regressions.cjs` checks the category browser and game shelf with 1,200
synthetic games, all 47 Chicago illustrations, seven viewport sizes, deep-selection
resizing, 2:3 cover geometry, controller and two-tap touch behavior, favorites,
saved category/selection, artwork picking, preset Revert, empty libraries, and
search matches in other categories. `BROWSER_EXECUTABLE` can select an installed
Chromium executable. It never reads the device's library.

`button-press-regressions.cjs` checks tactile feedback on raised controls in
Sedona, Atlantis, Redmond and Palo Alto: touch/controller activation, immediate
actions, single pulses, cleanup, canceled gestures, disabled controls, reduced
motion, and isolation from game rows in every offered layout and dialog controls.
It also checks the real Sedona Favorite action, touch-to-controller handoff,
and distinct on/off star colors. The isolated Android runner's `-e mode buttons`
uses finger taps and controller keys to verify favorites, dialog focus return,
and animation cleanup in all four raised-button layouts, restoring its records.

The isolated Android runner supports `-e mode direction` to check held D-pad
repeat without new axis events, acceleration, neutral release, direction reversal,
focus loss, controller removal, startup overlays, and combined button/hat input.
The isolated runner also supports `-e mode ambient`. It selects all three bundled
tracks at zero app volume, crosses the Leaflight loop boundary, and verifies
pause, resume, and disable. Stop other media before running it because Wayfinder
waits for other playback to finish before requesting audio focus.

`layout-settings-regressions.cjs` audits every offered layout at two
widths, including artwork on/off and Recent states in Cambridge and Ulm.
It checks which settings are visible, exclusion of hidden controls from
controller navigation, Oxford's title-brightness wording, and dialog overflow.
Set `SETTINGS_AUDIT_REPORT` to save the visibility matrix as JSON.


`keyboard-layout-regressions.cjs` checks every offered layout at 320, 260, and 220
pixels of available height at 640 and 1097 pixels wide with a text field focused,
both carousel title positions, search recovery actions,
restoration after keyboard dismissal, and visibility of text fields in dialogs.
It uses synthetic data and writes representative images to `output/keyboard-audit/`.

`keyboard-interactions-regressions.cjs` covers focus moving to buttons while
the IME is open, dismissal on short displays, native keyboard visibility,
initialization with an already-open IME, and preservation of deep selections,
search filters and appearance across keyboard transitions in seven layouts.
The isolated Android runner also accepts `-e mode keyboard` for real IME
opening, focus transfers, settings-field visibility and dismissal checks.

The browser suites use synthetic data, Node.js, Playwright, and Microsoft Edge
(`BROWSER_CHANNEL` can select another installed Playwright browser).
Run each `tests/*.cjs` file with Node. They do not connect to the handheld.

`ai-category-regressions.cjs` covers the 1,200-game detached AI review, edits,
validation, replacement confirmation, Apply/Undo, canceled and stale requests,
and game/app suggestions using a synthetic bridge. Set `AI_SCREENSHOT` to save
a preview image. It does not call Gemini. The native audit additionally checks
v2-to-v3 category-order migration, transactional rollback, native proposal
validation, preservation of current record details, and encrypted key storage.
The suggestion checks include Add to game library from the app editor, edited
titles and artwork, independent app/game saves, pending manual edits, canceled
and invalid responses, rapid editor reopening, and controller focus after a
preview correction. The isolated Android audit also exercises the actual
editor/bridge/worker/event suggestion path with synthetic HTTPS responses,
and verifies that backups exclude credentials while restores retain the
device's saved key.

`GeminiTransportAudit.java` exercises the production native transport on the
host with synthetic responses and a fake key; it never calls Google. Compile
it and `GeminiCategories.java` with the installed Android SDK's `android.jar`
and an `org.json` JVM jar, then run
`com.androidgyny.wayfinder.GeminiTransportAudit` with the JVM JSON jar ahead of
`android.jar` on the classpath. It checks a 1,200-game category fit audit, preservation of fit/unknown assignments,
whole-library Reorganize, reordered ID mapping, recovery in bounded groups, RetryInfo, cancellation, incomplete
and malformed responses, credential redaction, and unchanged validation rules.
Cancellation tests cover key retrieval and disconnecting an active read during
shutdown, without waiting for the network timeout.

`tokyo.cjs` exercises Duality, both Tokyo arrangements, controller and touch navigation, Discover, category memory, preview rollback, search and reload with 1,200 synthetic games.

## Responsiveness checks

`responsiveness-benchmark.cjs` reports median update times for a synthetic
1,200-game library and 500 installed apps. It also checks sorting equivalence,
search-cache invalidation after renames, and release of temporary app lookups.

`navigation-performance.cjs` measures selection updates in Cambridge, Prague,
and Vienna. It verifies bounded row mutations, unique selection and keyboard
focus, paging, favorite changes, empty searches, and unusual game IDs.

Run benchmarks individually, without other test suites competing for CPU.
Compare timings on the same device and browser; timing values are diagnostic,
not pass/fail thresholds. These measurements exclude cold startup and artwork
decoding.

## Isolated Android backup and upgrade audit

Build with the audit initializer:

```sh
./gradlew -I tests/release-audit.init.gradle assembleDebug assembleDebugAndroidTest
```

It uses `com.androidgyny.wayfinder.audit`, writes APKs under
`output/native-audit/outputs/apk/`, and does not replace the normal installation.
Install its debug APK and androidTest APK on an Android device. The runner refuses
to proceed unless the target application ID is the isolated audit ID.

On a fresh audit installation, run:

```sh
adb shell am instrument -w com.androidgyny.wayfinder.audit.test/com.androidgyny.wayfinder.ReleaseAudit
```

This seeds synthetic games and eight pinned apps, exercises export/import,
cancellation, invalid backups, old backup compatibility, missing-pack fallback,
and saves appearance settings through the UI. For a repeat run, clear **only**
the audit application's data first. Then reinstall the audit debug APK with
`adb install -r` and verify data preservation:

```sh
adb shell am instrument -w -e mode verify com.androidgyny.wayfinder.audit.test/com.androidgyny.wayfinder.ReleaseAudit
```

Require every check to print `PASS`; a stack trace or `Process crashed` is a
failure even when the shell exit code is zero. Uninstall both audit packages
when finished. Build production APKs without the initializer.

After the initial audit seeds its synthetic library, the runner also supports
`-e mode artwork` (fresh cover URL, rendered pixels, reload and SQLite
persistence), `-e mode smoke` (native controller editing/cancel, touch search,
launch/return and layout/settings transitions), and `-e mode performance`
(1,200 synthetic games, three rounds of four navigation actions per registered layout).
The performance mode restores its original audit records in a `finally` block.
Its timing and app-process PSS values are diagnostic; they exclude renderer
process memory and do not establish a long-duration leak test. Wake the device
before IME/input tests; the smoke audit waits for startup playback to finish.

`global-state-regressions.cjs` runs 360 deterministic mixed interactions with
1,200 synthetic games: layout/category/search/sort changes, controller movement,
canceled edits, preset preview/Revert, dialogs, persistence and reload. It checks
record preservation, valid rendered IDs, dialog cleanup and JavaScript errors.

Additional isolated Android modes are `cover-reset` (legacy missing-art repair,
custom/missing-app preservation, actual icon decoding and editor persistence),
`startup` (16 startup/dismiss cycles, content visibility and Android 10 status-bar
restoration), and `sustained` (eight four-second holds through 1,200 games in
Kyoto, release behavior and matching visual/keyboard selection). Artwork and
sustained modes restore their original synthetic records after testing.

`settings-navigation-regressions.cjs` checks the five settings sections, hidden
controls, controller enter/back and focus memory, preset management, preview and
Revert, AI/startup submenus, unique control IDs and responsive geometry. The
isolated Android runner accepts `-e mode settings` for native key dispatch and
submenu focus checks; wake and unlock the device before running. The keyboard
mode also checks the preset-name field in its new submenu.

`all-layout-responsiveness.cjs` measures every offered layout with 1,200 synthetic
games and 24 categories. It separates full updates, game navigation, category
switching and search; navigation must actually visit multiple games. It also
checks date-label equivalence for the shared desktop browser. `AUDIT_TAG` names
the JSON report under `output/`. Timings include synchronous work and forced
layout, not image decoding, GPU presentation or end-to-end input latency; they
are diagnostics rather than machine-independent performance thresholds.

The settings suite also covers independent section scroll positions, navigation
focus synchronization, empty-heading suppression with artwork disabled, return
from Categories/Library Info/Help, canceling controller dropdowns, and modal
cleanup without changing game records. Native settings mode additionally checks
returning from a startup preview to the nested Startup submenu.
# aBBotSford layout

`node tests/abbotsford-regressions.cjs` checks the ANSI directory with 1,200 synthetic games: search across categories, reading positions, favorites, cover details and launch, persistence, settings isolation, empty collections, keyboard space, frame stacking, and responsive sizes. It writes screenshots to `output/abbotsford/`.

`desktop-list-regressions.cjs` exercises Atlantis, Redmond, and San Francisco with a
5,000-game stress fixture at four viewport sizes. It checks native scroll extent,
row positions, focus retention, deep taps, launch targets, alternating stripes,
sidebar boundaries, and ordering after edits. For Android WebView timing, run
`-e mode desktop-performance` in the isolated audit runner described below.
It uses 1,200 synthetic games in memory by default. Pass `-e size 300` for a
smaller collection. Each result reports the mounted row count and median
JavaScript plus synchronous layout time in milliseconds over 11 samples after
two warm-up cycles. Compare builds on the same device with the same settings.

`redmond-regressions.cjs`, `atlantis-regressions.cjs`, and `sanfrancisco-regressions.cjs` cover the
directory layouts with 1,200 games: category focus, selection, search recovery,
favorites, empty states, reload, scroll restoration, preview controls and keyboard
geometry. The San Francisco suite also checks light-palette label contrast,
title weight, Recent updates, and suppression of inherited backdrops.
The Atlantis suite also checks switching between the shared desktop-browser
instances and cancelling preset previews, including independent category focus
and selection restoration.

`dashboard-regressions.cjs` checks Boxer’s Durango layout with 1,200
synthetic games: windowed cover rendering, independent recent-game navigation,
category focus, search counts and recovery, favorites, preset-preview cancellation,
reload, touch scroll stability, five viewport sizes, and empty collections.
The layout is labeled “Durango” in settings;
Launchbiz continues to use Alexandria (Library).
# Notebook layout

`node tests/bath-regressions.cjs` checks Field Notes/Bath with 1,200 synthetic games: text-only paging, category focus, search recovery, editing, favorites, preset cancellation, persistence, artwork preview, small screens, and empty libraries. It writes screenshots to `output/bath-audit/`. The shared settings, keyboard, and recent-cover-preview suites also cover Bath.

The notebook suite also compares shared UI styling before and after visits to Bath for all other layouts, checks Notebook palette isolation in dialogs and Apps, empty-search Back behavior, compact-screen wordmark visibility, attached category tabs, favorite-star consistency, and masking tape in the appearance preview.

`missing-presets-regressions.cjs` verifies Cross Reference and Raincheck from every built-in preset, explicit A–Z ordering, preset recognition, preview cancellation, restart persistence, three screen sizes, and preset coverage for every layout.

- `showcase-regressions.cjs`: Milan/Homage and Bellevue/Blades navigation, page boundaries, search across categories, launch/edit/favorites, saved focus, preview cancellation, five screen sizes, Fit/Fill and border/corner preview parity, Apps isolation, layout switching, and empty libraries. Uses synthetic data only.

The showcase suite also checks whole-category paging arrows, vertical label bounds, non-overlapping search counts, singular search wording, and bounded bevel-cache reuse with unchanged SVG output.

## UI placement audit

`placement-audit.cjs` exercises every offered layout with its built-in preset styling,
normal and keyboard-open empty searches, hardware-keyboard searches in the floating-search
layouts, and Edit, Settings, and populated Apps dialogs while the keyboard is open.
It writes screenshots and a geometry report to `output/placement-audit/`.

`populated-placement-audit.cjs` checks every offered layout with populated searches at
320px and 220px available height. It rejects rows shorter than their text and
verifies that controller selection remains visible in the paged text layouts.

Use `-e mode apps` for the continuous 1,348-app fixture, trigger paging, letter jumps and mixed touch/controller focus recovery. Launch and edit calls are intercepted in the test WebView.

The isolated Android runner accepts `-e mode placement` to repeat search-field,
empty-message checks with the real Android IME in all registered layouts, plus
selected-row placement after dismissing the keyboard on four list layouts. Synthetic records stay in the test WebView; the stored library must
remain unchanged. Use the isolated build and installation instructions above.

## Handheld aspect-ratio audit

- `aspect-ratio-regressions.cjs`: every offered layout at Pocket DMG (551 x 456 CSS pixels), 4:3, 3:2, 16:10, and 21:9 landscape profiles, including smaller displays. Profile heights allow 24 pixels for the system bar. Screenshots and geometry reports go to `output/aspect-audit/`.
- `opening-aspect-regressions.cjs`: the complete startup console must fit and remain centered at every target ratio.
- `placement-audit.cjs`: accepts `AUDIT_WIDTH`, `AUDIT_HEIGHT`, `AUDIT_IME_HEIGHT`, and `AUDIT_PROFILE` for empty search, keyboard and dialog checks.
- `populated-placement-audit.cjs`: accepts the same width/normal-height/profile variables and `AUDIT_HEIGHTS` (comma-separated remaining app heights). Stress coverage includes 160, 180, 220, 260 and 320 pixels. These are test boundaries, not assumed keyboard dimensions.
- The isolated Android runner's `aspect-seed` mode persistently creates 1,200 synthetic games in 16 categories, with generated portrait covers, favorites, long names and recent-play history. Its package guard prevents seeding the regular app. The isolated app is labeled **Wayfinder Audit**; synthetic entries do not launch real games.
- `device-aspect-audit.cjs SERIAL` captures a populated category in every layout in that isolated app after `aspect-seed`. Leave the device awake and unlocked. The script allocates and closes its own adb port. `ADB` may override the adb executable. It does not alter the regular app.
- Native `opening-fit` checks actual animation bounds and saves `opening-fit.png` in the audit app's external files folder. Native `placement` and `settings` exercise the actual Android IME and controller/dialog paths.

Android recommends reading the actual IME insets rather than assuming a keyboard height: [software keyboard guidance](https://developer.android.com/develop/ui/views/layout/sw-keyboard). Keyboard apps can also be resized independently of screen ratio: [Microsoft SwiftKey resizing](https://support.microsoft.com/en-us/swiftkey-keyboard/how-to-resize-microsoft-swiftkey-keyboard). Consequently the simulated matrix covers a range of remaining viewport heights; it does not claim to reproduce every keyboard, floating-keyboard placement, cutout or manufacturer configuration.

## Collection layouts and controller access

Run `node tests/monterey.cjs` for Indigo. The synthetic library exercises quick launch, side taps, canceling a preset tour, memory cards, the game and category menus, direct search, history fallbacks, paging, directional swipes and saved appearance. On hardware check that the face, title and selected game agree during rapid browsing. Use a dummy launch target for launch tests.

Run `node tests/osaka.cjs` for Channel Surf. It exercises channel order, icon and broadcast choices, pinned artwork across pages, letter jumps, canceled and reversed swipes, partial final pages, Start screen navigation, search restoration and Quick launch with a simulated library. For hardware checks, compare single turns with repeated turns and confirm that a swipe through the Start screen never launches a game.

The Manhattan, Bend, Florence, Brussels, and Rochester audit scripts check their layout geometry, portrait artwork, paging, search, and controller behavior across multiple screen sizes. `new-layout-interactions.cjs` checks dialog return focus, search dismissal, layout switching, and preview fidelity across those five layouts.

`gamepad-access-audit.cjs` covers Add game, settings, search, Apps, nested artwork controls, and empty libraries across every offered layout. `controller-focus-audit.cjs` and `layout-spacing-audit.cjs` check focus visibility and clipped category controls; Rochester’s shaped focus rim is checked alongside rectangular outlines. `layout-settings-regressions.cjs` covers the settings states of every offered layout.

`cannes-regressions.cjs` checks Cannes (Now Playing preset) with 1,200 synthetic games in 24 categories, including a 66-character category name. At seven screen sizes, from Pocket DMG and a 640 × 360 keyboard-height view up to 21:9, it confirms 2:3 poster cases, that only cases near the view are mounted, that the selected case and its nameplate stay above the footer, that the marquee lettering uses Anton and fits at a legible size, and that footer and header controls do not overlap. It also covers held, reversed and paged movement at both ends of a row; changing categories with the bumpers or the vertical D-pad; favorites keeping the row still; empty Favorites; search recovery and Back; editing; layout switching; which appearance settings are shown; the settings preview; and restoring position after a reload. Screenshots go to `output/cannes-audit/`.

`shortcut-editor-audit.cjs` uses synthetic pin requests to check supplied titles and icons, cancellation, save, category refresh, duplicates, and expired requests. It complements the device check of Android’s shortcut request flow; it does not emulate the Android shortcut service.

## Apps, navigation, and preview checks

- `flagstaff.cjs` checks the Stargazer preset with 1,200 games, including chart swipes, Wish, controller navigation, both side menus, cover geometry, and sky preferences.

- `app-sections-regressions.cjs` and `apps-spacing-audit.cjs` cover custom sections, built-in colors and ordering, search by Android and library titles, editor interactions, persistent docks, and controller focus at multiple viewport sizes.
- `category-track-motion.cjs` checks retargeted Vienna/Prague scrolling, reversal, reduced motion, touch cancellation, and coalesced saves. `all-layout-held-navigation.cjs` exercises repeated navigation across every offered layout; reported timings are diagnostic, not device frame-rate measurements.
- `preview-contrast-audit.cjs` checks the appearance-preview heading in all built-in presets against solid backgrounds and opaque gradient stops. It does not substitute for pixel-level testing over arbitrary user artwork.
- `recent-polish-audit.cjs`, `bend-launch-audit.cjs`, `milan-marquee-audit.cjs`, and `bellevue-marquee-audit.cjs` cover animation lifecycle, clipping, long labels, dialog isolation, and reduced motion.

The isolated native backup audit also checks version 3 app sections, colors and order, restoration into an empty configuration, invalid section colors, and automatic reassignment when a custom section is deleted.

`taipei-regressions.cjs` checks the Taipei artwork picker, category palettes, logo accents, dark grid surfaces, controller focus, two-line title clearance, and saved settings with 1,200 synthetic games.
