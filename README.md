# <img src="docs/branding/wayfinder-icon.png" width="64" height="64" alt=""> Wayfinder

**Wayfinder was created with ChatGPT Astra.**

Wayfinder puts the Android games you already own into a library you can browse with a controller or touchscreen. Open it when you want to play, or set it as your handheld’s home screen. Your categories, favorites, and portrait covers follow you when you switch layouts.

**For landscape Android devices running Android 8.0 or later.** [Download the beta APK](https://github.com/androidgyny/wayfinder/releases/tag/v0.9.258-beta.26) · [Browse the screenshot gallery](docs/GALLERY.md)

![Hades selected on a glowing purple background beneath a strip of portrait covers.](docs/screenshots/beta26/tokyo.webp)

*Duality on Tokyo brings the selected game forward while keeping its neighbors in view.*

## Add your first game

1. Download the APK on your Android device and open it. If Android prompts you, allow installation from the app you used to open the download.
2. Open Wayfinder and choose **Add game**. Fresh installs open in **Mixtape** with this button selected. Press **A** or tap it. Pick an installed game, keep or edit its title, and choose a category. Something as simple as *Puzzle games* is enough to get started.
3. Keep the installed app icon or choose a cover. You can use an image from your device, look up artwork through Google Play, or search Google Images or SteamGridDB. Portrait images fit the library’s 2:3 frames.
4. Save the entry, select its cover or title, and press **A** to play. Press **X** to edit it later. Click the **right stick** to reach screen controls such as **Add game** and **Settings**.

Wayfinder also accepts shortcuts from apps that offer **Add to home screen**. To use Wayfinder whenever you press Home, open **Settings → System & help → Set as default launcher**.

## Choose how you browse

Open **Settings → Appearance** and preview a preset. A **layout** determines how you move through the library. A **preset** pairs a layout with choices such as type, color, artwork size, and backdrop. All 38 layouts use the collection you’ve already organized.

| If you want to… | Try |
| --- | --- |
| Compare categories | **Cross Reference** on Prague remembers your place in each column. |
| Start from recent games | **Indigo** on Monterey puts up to four covers on a cube. Swipe or press LB or RB to turn it. |
| Make a wall of shortcuts | **Channel Surf** on Osaka gives each category a channel. Press X or long-press a channel to change its icon or pin covers. |
| Browse a simple text list | **Minuet** on Ulm remembers your position. Covers are on by default. With artwork off, press Right to peek at a cover and B to dismiss it. A fresh press wraps at the end of a list, while a held direction stops there. |
| Return to a favorite | **Mixtape** on Tacoma gives favorites and recently played games their own shelves. |
| Browse by box art | **Smitchish** on Kyoto lines the covers up on a bright shelf. Move left or right to pick one. |
| Browse one game at a time | **Duality** on Tokyo expands one portrait from the rail. Press Down twice for Discover, or choose Horizon in Appearance for a smaller selection. |
| Choose a genre first | **Dawn** on Taipei remembers where each illustrated category opens. Swipe across the artwork, open the grid, or choose **Surprise me** to reveal a game before deciding. |
| Browse a collection three ways | **Cognate** on Hong Kong keeps the same selection across List, Image and Grid. Tap View or hold X and choose **Change view**. |
| Find something unexpected | **Full House** on Copenhagen deals twelve covers onto a card table. Keep the games that catch your eye and shuffle the rest. |

![Copenhagen displays twelve game covers in two rows on a green card table.](docs/screenshots/beta26/copenhagen.webp)

*Full House on Copenhagen. You can keep a promising game on the table while you look for another.*

## As your collection grows

- **Find a game.** Press **Y** and type part of a title. If more games match outside your category, tap **All games** or press **Up** then **A** from the search field. [See a search example](docs/GALLERY.md#search-and-apps).
- **Tidy up in batches.** Rename, merge, or reorder categories and move several games together. Library info shows counts and entries that need attention.
- **Keep everyday apps handy.** Click the left stick to open Apps. Give apps their own sections, pin up to eight to the dock, and use an installed icon pack or your own images.
- **Personalize your handheld.** Preview a preset before keeping it, save your own combinations, or try **Leaflight** as background music in **Settings → Sound & startup**.

### Optional AI assistance

You can organize the library by hand. If you enable Gemini, **Suggest Category** helps with a single entry, **AI Sort** suggests placements in existing categories, and **AI Reorganize** proposes a new category scheme. You can review proposals before applying them and undo changes while Wayfinder remains open.

To enable it, enter your own key under **Settings → System & help → AI assistance**. Requests send titles, package names, and relevant category information to Gemini. Wayfinder encrypts the key on your device and excludes it from backups. [Get a Gemini API key](https://aistudio.google.com/apikey)

## Controller reference

These are the default controls. Navigation adapts to the active layout or menu.

| Control | Action |
|---|---|
| D-pad | Navigate |
| A | Select or launch |
| B | Go back |
| X | Edit the selected game |
| Y | Search |
| LB / RB | Previous / next category |
| LT / RT | Page up / page down |
| Hold LB or RB | Choose a category |
| Hold LT or RT | Jump between letters, date groups, or favorite sections in the displayed order |
| Hold X | View cover, category, last played and actions. Use Left or Right to switch between Game and Category, and LT / RT to browse games. |
| Left stick click | Open the app drawer |
| Right stick click | Enter or leave screen-control navigation |
| Select / Back button | Toggle favorite |
| Start | Open settings |

## Your library and backups

Your library and saved artwork stay on your device. You can browse them offline. Finding new artwork online requires an internet connection.

Use **Settings → Library → Back up** to export your titles, categories, category order, custom covers, and app drawer preferences. **Restore** replaces the current library with the contents of a backup. A library backup does not include installed games or their save files.

App drawer preferences include names, pins and their order, section assignments, hidden-from-section choices, custom images, and individually selected pack icons. Icon packs themselves are not included; reinstall them separately. Missing pack icons fall back to the app's original icon. Overall appearance settings—including the global icon pack, layout, and theme—and custom background, music, font, and startup media are not included. Restoring a library leaves those device settings in place.

## Project status

Wayfinder is beta software, tested on a Pimax Portal running Android 10. If something behaves unexpectedly, include the device, Android and Wayfinder versions, layout, controller, and steps to reproduce it. [Release notes](https://github.com/androidgyny/wayfinder/releases) · [Report an issue](https://github.com/androidgyny/wayfinder/issues)

## Credits

### Frontend themes and design inspirations

Some layouts adapt a particular screen. Others borrow a browsing idea, such as how a shelf holds its place or how a selected cover comes forward.

| Layout · preset | Design credit |
| --- | --- |
| **Taipei · Dawn** | The game-selection grid adapts **Daijishō’s game-grid layout** for portrait covers, carrying over its category heading, item count, compact footer, and controller hints. The centered category title, arrows, and line art draw on *TFT Black Next*, adapted for Daijishō by Jamesinorbit from Anthony Caccese’s EmulationStation theme. [Daijishō](https://github.com/TapiocaFox/Daijishou) · [TFT Black Next](https://daijishou.github.io/Gallery/wallpapers_pack#tft-black-next) |
| **Chicago · Fresh Ink** | Daijishō inspired the illustrated category browser. [Daijishō](https://github.com/TapiocaFox/Daijishou) |
| **Hong Kong · Cognate** | Anthony Caccese’s [Analogue OS Menu for ES-DE](https://github.com/anthonycaccese/analogue-os-menu-es-de). |
| **Bath · Field Notes** | Zoidburg’s original design, adapted for ES-DE by ant (Anthony Caccese). [Notepad Pocket](https://github.com/anthonycaccese/notepad-pocket-es-de) |
| **Milan · Homage** | Weestuarty’s [Homage for ES-DE](https://github.com/Weestuarty-es-de/homage-es-de). |
| **Sendai · Crossfade** | Anthony Caccese’s [XMB Menu for ES-DE](https://github.com/anthonycaccese/xmb-menu-es-de) inspired the crossing rows of categories and games. [RetroArch’s XMB](https://docs.libretro.com/guides/xmb/) influenced the color choices and animated backgrounds. |
| **Ulm · Minuet** | Shaun Inman’s [MinUI](https://github.com/shauninman/MinUI) inspired the compact title list, simple selection highlight and restrained controls. |
| **Alexandria · Launchbiz** | [LaunchBox](https://www.launchbox-app.com/) inspired the category sidebar and cover library. The sidebar counts and cover captions draw on raviol’s [LB Galaxy](https://forums.launchbox-app.com/files/file/3126-lb-galaxy/), and the selection controls draw on faeran’s [Big Details](https://forums.launchbox-app.com/files/file/3367-big-details/). |
| **Tokyo · Duality** | The cover rail and placement of game actions draw on S0up12’s *PS5 Core* and David Griggs’s [PS5ish Slim](https://github.com/davidkgriggs/PS5ishSlim) for Playnite, plus PlayingKarrde’s [prosperoOS](https://github.com/PlayingKarrde/prosperoOS) for Pegasus. |
| **Seattle · Raincheck** | David Griggs’s [Playnite Deck](https://github.com/davidkgriggs/Playnite-Deck) informed the design of a controller-friendly library with portrait covers. |
| **Vienna · Folio Nova** | Independent shelves draw on felixkmh’s [StartPage for Playnite](https://github.com/felixkmh/StartPage-for-Playnite). RobZombie9043’s [Horizon for ES-DE](https://github.com/RobZombie9043/horizon-es-de) helped shape the compact view for games with little metadata. |

**Visual parallels.** Two other layouts resemble familiar launchers, though their original design notes don’t establish a direct influence.

| Layout · preset | Shared design features |
| --- | --- |
| **Berlin · Playrite** | The blue cover wall and bottom action bar recall [Playnite](https://playnite.link/) in Fullscreen mode. |
| **Oxford · Niagaramond** | The spare title list and alphabet index recall [Niagara Launcher](https://niagaralauncher.app/). |

### Platform and interface tributes

| Layout · preset | Interface reference |
| --- | --- |
| **Durango · Boxer** | Microsoft’s modern Xbox dashboard, plus the Xbox app’s library and recent-games sidebar. |
| **Bellevue · Blades** | The original Xbox 360 dashboard with sliding blades. |
| **Sendai · Crossfade** | Sony’s PSP XrossMediaBar. |
| **Tokyo · Duality** | The PlayStation 5 home screen. |
| **Monterey · Indigo** | The rotating cube in Nintendo’s GameCube menu. |
| **Osaka · Channel Surf** | The Wii Menu’s wall of channels. |
| **Kyoto · Smitchish** | The Nintendo Switch HOME Menu. |
| **Seattle · Raincheck** | Valve’s [Steam Deck Gaming Mode](https://www.steamdeck.com/en/software), especially its recent games and collections. |
| **Palo Alto · Hyperstack** | The cards and stacks of Apple’s [HyperCard, created by Bill Atkinson](https://www.computerhistory.org/timeline/1987/), and classic Macintosh menus. |
| **Atlantis · Droplet** | Apple’s Finder and the Aqua interface of Mac OS X. |
| **Redmond · Experience** | Windows Explorer and the Luna visual style of Microsoft Windows XP. |
| **San Francisco · Final Frontier** | The curved panels, color blocks and typography of [Michael Okuda’s LCARS interface](https://assets.adg.org/media/submissions/2022-10-11_21-31-57/STAR_TREK_PICARD_S2_ADG_AWARDS.pdf#page=8) for *Star Trek: The Next Generation*. |
| **aBBotSford · MyNameIsMUD** | Dial-up bulletin board systems (BBSes) and the DOS-era ANSI art scene, from the block-character skyline to the text menus. |
| **Cambridge · Title Commander** | The two-pane file browsers and keyboard shortcuts of Norton Commander and Total Commander. |
| **Tacoma · Mixtape** | Microsoft’s Zune music browser and the typography of Metro. |
| **Ithaca · Scroll Wheel** | Apple’s iPod click wheel and list menus. |
| **Cupertino · iTomes** | Cover Flow in Apple’s iTunes. |
| **Sedona · Amped Up** | Winamp’s classic player, transport buttons and playlist. |

### Print, physical media and other design traditions

| Layout · preset | Design tradition |
| --- | --- |
| **Oxford · After Hours** | An alphabetical catalog with a letter index for jumping between sections. |
| **Prague · Cross Reference** | Multi-column indexes and Kanban boards, with neighboring categories visible side by side. |
| **Manhattan · Extra! Extra!** | Broadsheet newspapers, with a blackletter masthead, front-page columns and a lead story. |
| **Brussels · Graphic Content** | Golden and Silver Age comic books, with bold mastheads, halftone dots and illustrated panels. |
| **Florence · Private Collection** | Salon-style picture galleries, gilded frames and museum labels. |
| **Rochester · Exposure** | Photographic contact sheets, slide mounts and carousel projectors. The pencil marks draw on the Morgan Library & Museum’s [look at Peter Hujar’s contact sheets](https://www.youtube.com/watch?v=kynVlvL6FTg). |
| **Cannes · Now Playing** | Cinema marquees, illuminated poster cases and admission tickets. |
| **Bend · Be Kind, Rewind** | Video rental stores of the 1980s and 1990s, from numbered VHS cases and shelf labels to the rental counter. |
| **Copenhagen · Full House** | Green felt card tables and the draw-poker ritual of keeping some cards and replacing the rest. |
| **Venice · Fan Favorite** | A hand of playing cards fanned out to reveal the selected cover. |
| **Flagstaff · Stargazer** | Celestial charts, constellation diagrams and rotating star maps called planispheres. |

Wayfinder is an independent project. These acknowledgments do not imply affiliation or endorsement.

### Artwork, audio and fonts

<details>
<summary><strong>Illustrations, icons &amp; interface art</strong></summary>

- **Taipei category scenes** combine original drawings with adaptations from two MIT-licensed icon sets. [Tabler Icons](https://github.com/tabler/tabler-icons) · [Tabler license](app/src/main/assets/www/taipei/licenses/Tabler-LICENSE.txt) · [Phosphor Icons](https://github.com/phosphor-icons/core) · [Phosphor license](app/src/main/assets/www/taipei/licenses/Phosphor-LICENSE.txt)
- **Apps section icons** come from Phosphor. [Phosphor Icons](https://phosphoricons.com/) · [MIT license](app/src/main/assets/www/LICENSE-Phosphor.txt)
- **Circular app icons** in the [Apps screenshot](docs/GALLERY.md#search-and-apps) come from [Australis – Icon Pack by UNVOID](https://play.google.com/store/apps/details?id=com.unvoid.australis). The pack is available separately on Google Play.
- **Chicago’s posters** were generated for Wayfinder using OpenAI image generation, then reviewed and corrected for the layout. **Brussels** combines AI-generated comic scenery and a wordmark with an original illustrated header. [Comic scenery](app/src/main/assets/www/comic-scenes/README.md) · [Wordmark](app/src/main/assets/www/comic-wordmark.png) · [Illustrated header](app/src/main/assets/www/comic-header.svg)
- **Notebook materials** were created for Wayfinder. [Paper](app/src/main/assets/www/notebook-paper.svg) · [Wood](app/src/main/assets/www/notebook-wood.svg) · [Binding rings](app/src/main/assets/www/notebook-rings.svg) · [Tape](app/src/main/assets/www/notebook-tape.svg)
- **Frames and surfaces** created for Wayfinder include the gallery frame and plaster, rental-shelf wood, light-table styling, procedural Blades metalwork, and Tidal Waves backdrop. [Gallery frame](app/src/main/assets/www/gallery-frame.svg) · [Plaster](app/src/main/assets/www/gallery-plaster.svg) · [Rental-shelf wood](app/src/main/assets/www/rental-wood.svg) · [Tidal Waves](app/src/main/assets/www/backgrounds/tidal-waves.svg)

Game artwork belongs to its respective creators.

</details>

<details>
<summary><strong>Pixel-art backdrops</strong></summary>

Luis Zuno (ansimuz) created the pixel art adapted for Wayfinder’s animated backdrops. The *Sideview Sci-Fi* collection supplies both **Alien Environment** and **Another World**. [Artist’s portfolio](https://ansimuz.itch.io/) · [Bundled licenses and adaptation notes](app/src/main/assets/www/backgrounds/NOTICE.txt)

- [Mountain at Dusk](https://opengameart.org/content/mountain-at-dusk-background) · [Magical Road](https://opengameart.org/content/magical-road-pixel-art-environment) · [Urban Landscape](https://opengameart.org/content/urban-landscape)
- [Sideview Sci-Fi](https://opengameart.org/content/sideview-sci-fi-patreon-collection) · [Fort of Illusion](https://opengameart.org/content/fort-of-illusion) · [Underwater Diving](https://opengameart.org/content/underwater-diving-pack) · [Forest of Illusion](https://opengameart.org/content/sunnyland-forest-of-illusion)

</details>

<details>
<summary><strong>Music &amp; interface sounds</strong></summary>

| What you hear | Creator and source |
| --- | --- |
| Interface feedback | Kenney’s [Interface Sounds](https://kenney.nl/assets/interface-sounds) and Wayfinder’s original Soft Terminal sounds. The [sound generators](audio-source/) reproduce the launch cue and the Dial, Felt, Glide, Harbor, Pebble, Pop, Press, Prism, Pulse and Signal sound schemes. |
| *Another August* | The Cynic Project (Alex Smith). [Track](https://opengameart.org/node/73989) · [Artist](https://cynicmusic.com/) |
| *Chiptune: Exploration* | Luis Zuno (ansimuz). The looping track is bundled unchanged. [Track](https://opengameart.org/content/chiptune-exploration) · [Artist](https://ansimuz.itch.io/) |

These audio assets are provided under CC0. Attribution details accompany the project assets.

Wayfinder also includes *Leaflight*, an original 2:48 loop created with OpenAI Sound and mixed for the library. Select it under **Sound and startup → Soundtrack**.

</details>

<details>
<summary><strong>Typefaces &amp; font licenses</strong></summary>

Most bundled typefaces come from Google Fonts under the SIL Open Font License. Individual notices are included with the font files. [Google Fonts](https://github.com/google/fonts) · [Bundled font notices](app/src/main/assets/www/fonts/)

| Typeface | Use, source, and license |
| --- | --- |
| Doto, Caveat, Anton, Oswald | Dot-matrix titles in Sedona, notebook handwriting, bold packaging-style headlines, and condensed headings, respectively. SIL OFL 1.1. [Doto](https://github.com/google/fonts/tree/main/ofl/doto) · [Caveat](https://github.com/google/fonts/tree/main/ofl/caveat) · [Anton](https://github.com/google/fonts/tree/main/ofl/anton) · [Oswald](https://github.com/google/fonts/tree/main/ofl/oswald) |
| GamePocket | Analogue-inspired pixel lettering by mumchristmas, based on AbFarid. SIL OFL 1.1. [GamePocket](https://github.com/mumchristmas/GamePocket-font) |
| UnifrakturMaguntia and Libre Caslon Text | Newspaper masthead and serif lettering. SIL OFL 1.1. [UnifrakturMaguntia](https://github.com/google/fonts/tree/main/ofl/unifrakturmaguntia) · [Libre Caslon Text](https://github.com/google/fonts/tree/main/ofl/librecaslontext) |
| IBM VGA (PxPlus IBM VGA 8×16) | VileR’s font, distributed unmodified. [The Ultimate Oldschool PC Font Pack](https://int10h.org/oldschool-pc-fonts/) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| Wine Tahoma Regular and Bold | From Wine, under LGPL 2.1 or later. [Upstream fonts](https://github.com/wine-mirror/wine/tree/master/fonts) · [Corresponding sources and notices](docs/font-sources/wine-tahoma/) |
| Go font family | Designed by Bigelow & Holmes. [Go fonts](https://go.dev/blog/go-fonts) · [Bundled BSD-style license](app/src/main/assets/www/fonts/go-LICENSE.txt) |

</details>

## Build from source

Open this folder in Android Studio with JDK 17 or later and Android SDK 35. Let Android Studio configure your local SDK path, then build a debug APK:

```sh
./gradlew assembleDebug
```

On Windows, use `gradlew.bat assembleDebug`. The APK is written to `app/build/outputs/apk/debug/`. Fresh installations start with an empty library.

The application ID is `com.androidgyny.wayfinder`. Local release builds currently use the debug signing configuration; use your own signing key for distribution. No signing keys are included in the repository.
