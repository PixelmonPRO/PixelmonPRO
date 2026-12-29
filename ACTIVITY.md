# Side B

[Back to the profile](./README.md) · [Lake Trail](./LAKE.md) · [All sixteen skies](./FLIGHT.md)

<!-- sleeve:start -->

[![Side B · December 2026 · 31 contributions · 4 active days](./archive/2026/12.svg)](./archive/2026/12.svg)

**December 2026 · 31 contributions · 4 active days**

<p>A save point marks a place in a game. On a button, a single word will do — “Save”.</p>

[Open the interactive collection](https://pixelmonpro.github.io/PixelmonPRO/) · [All sleeves](./archive/README.md) · [Constellation](./archive/2026/12-sky.svg) · [Arkberg](./archive/2026/12-ridge.svg)

<!-- sleeve:end -->

The stars follow the last twelve months from left to right. The year has room for 24 stars. In busy months, nearby dates share one star. Its glow reflects their combined contributions. The busiest group in each month stands out. Colour follows the busiest day in the group. Gold marks 20 or more contributions, teal marks 5–19 and pale blue marks 1–4.

Each sleeve carries a month of my GitHub calendar. Read the record clockwise from the top. A mint ray marks an active day. Its length reflects the number of contributions on that date.

Stars connect consecutive active dates. The Arkberg skyline puts a peak on every active day. The largest daily count in each year sets the scale, with a square root to keep quieter days visible.

## Twelve months

The Poké Balls open the last twelve months of activity, oldest first. The outer ring shows the share of active days. A Master Ball takes its colours from the monthly sleeve and gains a spark at 100, 250, 500 and 1,000 contributions.

<!-- months:start -->

| Month | Contributions | Active days |
| --- | ---: | ---: |
| [Jan 2026](https://github.com/PixelmonPRO?tab=overview&from=2026-01-01&to=2026-01-31) | 22 | 2 |
| [Feb 2026](https://github.com/PixelmonPRO?tab=overview&from=2026-02-01&to=2026-02-28) | 15 | 5 |
| [Mar 2026](https://github.com/PixelmonPRO?tab=overview&from=2026-03-01&to=2026-03-31) | 3 | 3 |
| [Apr 2026](https://github.com/PixelmonPRO?tab=overview&from=2026-04-01&to=2026-04-30) | 212 | 5 |
| [May 2026](https://github.com/PixelmonPRO?tab=overview&from=2026-05-01&to=2026-05-31) | 0 | 0 |
| [Jun 2026](https://github.com/PixelmonPRO?tab=overview&from=2026-06-01&to=2026-06-30) | 0 | 0 |
| [Jul 2026](https://github.com/PixelmonPRO?tab=overview&from=2026-07-01&to=2026-07-31) | 0 | 0 |
| [Aug 2026](https://github.com/PixelmonPRO?tab=overview&from=2026-08-01&to=2026-08-31) | 4 | 3 |
| [Sep 2026](https://github.com/PixelmonPRO?tab=overview&from=2026-09-01&to=2026-09-30) | 1 | 1 |
| [Oct 2026](https://github.com/PixelmonPRO?tab=overview&from=2026-10-01&to=2026-10-31) | 0 | 0 |
| [Nov 2026](https://github.com/PixelmonPRO?tab=overview&from=2026-11-01&to=2026-11-30) | 0 | 0 |
| [Dec 2026](https://github.com/PixelmonPRO?tab=overview&from=2026-12-01&to=2026-12-31) | 31 | 4 |

<!-- months:end -->

## Reading the Poké Balls

| Monthly contributions | Poké Ball |
| --- | --- |
| 0 | ![Empty](./assets/balls/empty.svg) Empty slot |
| 1–4 | ![Poké Ball](./assets/balls/poke.svg) Poké Ball |
| 5–19 | ![Great Ball](./assets/balls/great.svg) Great Ball |
| 20–49 | ![Ultra Ball](./assets/balls/ultra.svg) Ultra Ball |
| 50 or more | ![Master Ball](./assets/balls/master.svg) Master Ball |

Counts come from the [GitHub contribution calendar](https://docs.github.com/en/account-and-profile/reference/profile-contributions-reference). They include qualifying commits, issues, pull requests and reviews.

<details>
<summary>From the original sunset to a trail of sparks</summary>

![The trail at sunset](./assets/flight-still.png)

The [seasonal portraits](./FLIGHT.md) follow the same flight across four seasons. The moving flecks in the sky represent the weather. The star chart below the biography carries the activity data.

The [original loop](./assets/intro.gif) shows Articuno above the city. In [the calendar version](./assets/flight.gif), one spark appears for each active day. Follow the trail from the left toward the tail. A pulse travels along it once per loop.

### The fjord

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./assets/midnight.svg">
  <img src="./assets/sunrise.svg" width="100%" alt="Articuno over a fjord. Each scale on the tail marks an active day.">
</picture>

The static illustration follows your GitHub theme. Read from the tip of the tail toward the wings. White scales mark 1–4 contributions, mint marks 5–19 and gold marks 20 or more.

</details>

## Updates

[GitHub Actions](./.github/workflows/profile.yml) checks the [flight and lake scene](./FLIGHT.md) twice an hour. The calendar refresh is scheduled separately at 06:17 UTC each day. A delayed run selects the scene for the time it starts. Only changed files are saved. A failed query leaves the previous snapshot in place. GitHub may [pause schedules after 60 days without repository activity](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule). The repository owner can enable or run the workflow from the Actions tab.

[Editing the collection, publishing the interactive edition and opening a seasonal poll](./scripts/EDITIONS.md)

The renderer needs Python 3.10+, Go 1.22+, Node.js 22, FFmpeg and an authenticated GitHub CLI. It requests dates and contribution counts from the [GraphQL calendar](./scripts/calendar.graphql). No separate service or personal access token is required for the workflow.

```sh
npm ci --prefix scripts/motion --ignore-scripts
go test scripts/flight.go scripts/flight_test.go
python3 -B -m unittest discover -s scripts
python3 -B scripts/update_profile.py
```
