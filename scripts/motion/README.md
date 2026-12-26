# Flight renderer

The original 1280 × 320 GIF is preserved in [assets/intro.gif](../../assets/intro.gif). The scene looks over a lakeside town. The original pole in the foreground comes from the earlier sunset plate. `route.mjs` couples the path, shoulder load, body pitch and braking posture. `flight.mjs` draws the tapered body and stabilises the head. `plumage.mjs` projects the shoulder, elbow, wrist and primary feathers. `train.mjs` advances a 30-link ribbon at 100 Hz, starting at the rump. Gravity, drag and the delayed wing wake bend the ribbon while each link keeps its length. The model is an artistic approximation of flight. `effects.mjs` follows the actual beak and ribbon positions for the beam and the drifting lights. The weather has a periodic trajectory so that the loop includes no duplicate hold frame.

## How the landscape works

The seven paintings in `paint/` share one shoreline and mountain. Each season has a separate daytime painting. `day.webp` is the summer view. Dawn, sunset and night have their own artwork, tinted for each season. The artwork is rendered locally by Canvas. No third-party image server is used.

`firmament.mjs` paints the moon, four seasonal star patterns, an occasional meteor and the winter aurora. `lakeside.mjs` handles the train, boats, flock, fog, glints, window lights and the reflection of the ice burst. `poles.mjs` keeps the crossbar aligned with the feet. Weather particles are split into near and far layers. `verge.mjs` draws grass and a wind-blown branch over the nearest roof.

The diagrams below the profile banner still use the contribution calendar. The stars in the landscape are decorative. Their spacing and the moon phases are artistic choices. See [NASA on asterisms](https://science.nasa.gov/solar-system/skywatching/what-are-asterisms/) for the distinction between a pattern and a constellation.

The shoulder motion and flare were informed by [gliding raptor kinematics](https://pubmed.ncbi.nlm.nih.gov/34255986/) and [takeoff and landing observations](https://pubmed.ncbi.nlm.nih.gov/20435815/).

## Rendering

Use Node.js 22 and FFmpeg with the `palettegen` and `paletteuse` filters. From this directory run

```sh
npm ci --ignore-scripts
npm test
npm run render -- summer-sunset winter-night
```

Omit the scene names to export all sixteen. The renderer writes a 25 fps GIF (240 frames at dawn and night, 192 by day and 216 at sunset) and an exact PNG of its first decoded frame to [assets/sky](../../assets/sky/). It uses a shared palette within each loop, ordered dithering and transparent delta frames. FFmpeg versions can affect encoded bytes.

The profile links to one GIF at a time. The static gallery links to all of them. The daily workflow runs the calendar generator, and the other three scheduled runs update only the image paths and alternative text in the profile. These jobs need no Node.js packages or FFmpeg. To test the clock separately, run `python3 -B scripts/sky_clock.py` from the repository root.

The season changes with the month in Moscow. Time windows begin at 05:00, 09:00, 17:00 and 21:00 UTC+3. The refresh is scheduled 17 minutes into each window. The choice is shared by visitors. A delayed job selects the scene for its actual execution time. See [GitHub's notes on scheduled events](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule).
