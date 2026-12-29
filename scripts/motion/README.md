# Flight renderer

The original 1280 × 320 GIF is preserved in [assets/intro.gif](../../assets/intro.gif). The scene looks over a lakeside town. The original pole in the foreground comes from the earlier sunset plate. `route.mjs` couples the path, shoulder load, body pitch and braking posture. `flight.mjs` draws the tapered body and stabilises the head. `plumage.mjs` projects the shoulder, elbow, wrist and primary feathers. `train.mjs` advances a 30-link ribbon at 100 Hz, starting at the rump. Gravity, drag and the delayed wing wake bend the ribbon while each link keeps its length. The model is an artistic approximation of flight. `effects.mjs` follows the actual beak and ribbon positions for the beam and the drifting lights. The weather has a periodic trajectory so that the loop includes no duplicate hold frame.

## How the landscape works

The seven landscapes in `paint/` share one shoreline and mountain. Each season has a separate daytime painting. `day.webp` is the summer view. At dawn, sunset and night, `seasons.mjs` lights the seasonal terrain and blends it into the corresponding sky, preserving the town lights. The four quadrants of `canopy.webp` supply snowy spruce, cherry blossom, willow and maple branches. Winter replaces the boat with ice floes. Canvas renders the scene locally.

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

The profile displays one matching pair of GIFs at a time. Both use the same clock in `water/clock.js`. Each loop contains frames 0 through N−1 at 25 fps, with a 40 ms delay on every frame and infinite repetition. The lake uses the same period as the flight, including the shorter day and sunset routes. For a preview, play one complete pair in a loop. A cut from a longer reel can reset a firework mid-flight. The daily workflow runs the calendar generator and checks whether the lake needs a new render. A separate job checks the light and date twice an hour. On most days the clock changes only README paths and alternative text. For a special scene, the job prepares the renderer and builds one matching pair of animations and posters. When Pages is enabled, `visit.mjs --site` builds all four sky phases for the current and following dates (UTC+3) that have special scenery. These additional GIFs and posters live in the Pages artifact only. The flight renderer places scenery behind the bird. For the interactive page, FFmpeg encodes one complete pass of each sky GIF as a muted H.264 loop. The lake follows the video position for play, pause, speed changes and scrubbing. The profile README continues to use GIFs. The lake checks the date at midnight (UTC+3) and on tab return. A standalone copy or a failed sky load uses a Canvas overlay in front of the standard flight. `water/details.webp` contains four painted subjects. Their crop bounds and lighting live in `water/motifs.js`. Water reflections share the positions of the light sources and sit below the surface mask.

The season changes on the first day of March, June, September and December. The four scenes start at 05:00, 09:00, 17:00 and 21:00 (UTC+3). The scene job runs at minutes 07 and 37 of every hour, including overnight for date and season changes. Every run uses its actual start time. If a check is delayed or missed, the next one selects the current scene. Repeated checks with no changes produce no commit. See [GitHub's notes on scheduled events](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule).

## Lake layers

The lake looks down through the surface. `water/trail.js` combines the seasonal pond with the matching light, using the same preparation code for the browser and the GIFs. `water/koi.js` scales the carp about its nose as it dives, refracts its silhouette and draws moving highlights and eddies. The surface layer then covers it with ice, blossoms, lily pads or maple leaves. Calendar markers remain on top for selection.

After replacing a seasonal pond painting, run `node mask.mjs` and inspect `water/cover.png` in winter, spring, summer and autumn order. The colour thresholds in `mask.mjs` are specific to these four paintings. A precomputed alpha mask lets the browser display local files without reading pixels from a canvas containing file URLs.

The profile keeps four GIFs and four stills for the current season in `assets/lake/`. At a season boundary the clock builds the next set before switching the two pictures. The renderer only retires earlier seasonal files that still match the previous manifest. The interactive player uses its own paintings and can open every season offline.

Run `node lake.mjs --all` to render all sixteen pairs in the ignored `.cache/lake/` directory. The tests prepare this cache automatically. Use `npm test` to check both layers. FFprobe checks frame delays and FFmpeg compares the last decoded frame with the first and their immediate neighbours.
