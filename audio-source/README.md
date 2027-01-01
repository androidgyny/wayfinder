# Wayfinder interface sounds

Every layout can use every scheme under **Sound & startup**. Applying a built-in preset sets its default. Changing only the layout or Smitchish light/dark mode keeps the selected scheme. A saved user preset keeps its own selection. Older Soft selections use the Quiet playback option under Soft Terminal. Effects volume stays global when applying presets and leaves music and startup levels alone.

| Featured preset | Scheme | Interaction |
| --- | --- | --- |
| Blades | Glide | The filtered sweep tracks the sliding blade. Keep the short tick for individual rows and reserve the sweep for a category change. |
| Boxer | Pulse | A low falling tone marks tile focus. The broader page sound settles before the next category finishes moving. |
| Cognate | Pebble | Short, damped taps follow a fast list. A double tap marks a page, and a rising pair confirms a selection. |
| Crossfade | Soft Terminal (Quiet) | A very quiet tick leaves space for rapid vertical scrolling. Page and confirmation sounds stay short as the cover fades in. |
| Duality | Prism | A clean, slightly detuned chime follows Marquee focus. Only launch gets the longer suspended chord. |
| Folio Nova | Vellum | A short wooden tap marks movement. Two contacts mark a change of shelf. |
| Full House | Felt | A dry contact and a brush of paper on cloth. The page cue has two strokes 105 ms apart to match the first two cards of a deal. |
| iTomes | Dial | A 28 ms mechanical click fits rapid cover browsing. Three small contacts signal a larger jump. |
| Mixtape | Signal | A dry 34 ms tick suits a moving text list. The rising and falling pairs distinguish confirmation from Back. |
| Raincheck | Harbor | A soft mallet sound marks each tile. The three-note page cue distinguishes a shelf change from moving one position. |
| Smitchish | Pop | A rounded upward pitch bend matches a quick dock or tile move. Back reverses its contour. Both light and dark modes use the same sounds. |

Run `node audio-source/featured.cjs` to regenerate Dial, Felt, Pebble, Pop and Prism. The generator writes mono 44.1 kHz, 16-bit PCM for Android SoundPool. Use the other named scripts for the older packs. Soft uses the original interface samples at reduced volume with a pitch change. See [credits](../app/src/main/assets/sounds/CREDITS.txt).

Run `node tests/navigation-sounds.cjs` to check movement, cue routing, mute, and preset behavior across the layout registry.
