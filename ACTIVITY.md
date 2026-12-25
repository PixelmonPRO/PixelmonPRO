# Reading the activity calendar

[Back to the profile](./README.md)

The twelve Poké Balls cover the current month and the previous eleven, from left to right. Select a ball or a month below to open the corresponding activity on GitHub.

Each spark trailing Articuno marks one active day. Read from the left toward the tail. A pulse of light travels along the trail once per loop. Larger sparks mark busier days.

[Animation](./assets/flight.gif) · [Still frame](./assets/flight-still.png) · [Original GIF](./assets/intro.gif)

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
| [Dec 2026](https://github.com/PixelmonPRO?tab=overview&from=2026-12-01&to=2026-12-31) | 1 | 1 |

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

## The fjord

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./assets/midnight.svg">
  <img src="./assets/sunrise.svg" width="100%" alt="Articuno over a fjord. Each scale on the tail marks an active day.">
</picture>

The static illustration follows your GitHub theme. Read from the tip of the tail toward the wings. White scales mark 1–4 contributions, mint marks 5–19 and gold marks 20 or more.

## Updates

[GitHub Actions](./.github/workflows/profile.yml) checks once a day at 06:17 UTC and saves only changed files. A failed query leaves the previous snapshot in place. GitHub may [pause schedules after 60 days without repository activity](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule). The repository owner can enable or run the workflow from the Actions tab.

The renderer needs Python 3.10+, Go 1.22+ and an authenticated GitHub CLI. It requests dates and contribution counts from the [GraphQL calendar](./scripts/calendar.graphql). No separate service or personal access token is required for the workflow.

```sh
go test scripts/flight.go scripts/flight_test.go
python3 -B -m unittest discover -s scripts
python3 -B scripts/update_profile.py
```
