# Flight renderer

The original 1280 × 320 GIF is preserved in [assets/intro.gif](../../assets/intro.gif). The layered animation uses a new, clean sky plate made from its sunset. `route.mjs` sets position, depth, pitch and wing timing. `flight.mjs` draws the head, body and feet. `plumage.mjs` projects the feather rows and computes tail lag from the recent flight path. `effects.mjs` adds the foreground occlusion and the action for each time of day. The weather has a periodic trajectory so that the loop includes no duplicate hold frame.

Use Node.js 22 and FFmpeg with the `palettegen` and `paletteuse` filters. From this directory run

```sh
npm ci --ignore-scripts
npm test
npm run render -- summer-sunset winter-night
```

Omit the scene names to export all sixteen. The renderer writes a 25 fps GIF (240 frames at dawn and night, 192 by day and 216 at sunset) and an exact PNG of its first decoded frame to [assets/sky](../../assets/sky/). It uses a shared palette within each loop, ordered dithering and transparent delta frames. FFmpeg versions can affect encoded bytes.

The profile links to one GIF at a time. The static gallery links to all of them. The daily workflow runs the calendar generator, and the other three scheduled runs update only the image paths and alternative text in the profile. These jobs need no Node.js packages or FFmpeg. To test the clock separately, run `python3 -B scripts/sky_clock.py` from the repository root.

The season changes with the month in Moscow. Time windows begin at 05:00, 09:00, 17:00 and 21:00 UTC+3. The refresh is scheduled 17 minutes into each window. The choice is shared by visitors. A delayed job selects the scene for its actual execution time. See [GitHub's notes on scheduled events](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule).
