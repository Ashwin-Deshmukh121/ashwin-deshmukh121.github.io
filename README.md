# Scorebook

Season totals for school basketball teams, built from the paper scorebook.
Each coach gets one page, such as `bball-scorebook.github.io/smith`, with four tabs:

- **Players**: season totals by jersey number, sortable by any column: points, points per game, points per period played, games and periods played, fouls, fouls per period played, games with 4+ fouls, technicals, 2-point and 3-point field goals, free throws and FT %. Tap a player for their game-by-game log.
- **Team**: record, team totals and per-game averages, and the game log.
- **vs. Opponents**: your team beside all opponents combined, per game.
- **By Period**: points scored and allowed in each period, team fouls in each period, and how often each team reached the 5th team foul (sending the other team to the line for two shots).

Players appear only by jersey number. Opponents appear only as one combined team total.

## Jersey numbers

Each team chooses one of two modes:

- `single`: a player wears the same number home and away.
- `home-away`: a player may wear different numbers. The team's `playerLinks`
  list pairs each home number with its away number, so both count as one player
  (shown as `#12 / #21`). An away number with no link is shown as `#21 (away)`.

## Period numbers

Each game can carry `ourPeriods` and `oppPeriods`: points per period (from the
period score boxes, each minus the one before) and team fouls per period (the
slashed team-foul boxes). The sheet has five team-foul boxes per period, so a
5 means "reached the bonus" and fouls past the fifth are not counted per period.

## Current status

The season page runs on two invented sample teams (`/sample` and
`/sample-home-away`). Next steps:

1. Supabase database and the scorekeeper's sign-in.
2. Scan and review screen: photograph a game page, read it with OpenAI vision
   through a Supabase function, check it against the scoresheet's own math
   (see `src/stats/validate.ts`), correct, and save.
3. Swap `src/data/teams.ts` from sample data to the database.

## Development

Node.js 22.18 or newer.

```sh
npm ci
npm run dev        # local site
npm test           # calculation and scoresheet-check tests
npm run build      # typecheck and production build in dist/
```

## Deployment

Pushing to `main` runs `.github/workflows/deploy-pages.yml`, which tests,
builds and publishes to GitHub Pages. In the repository settings, **Pages →
Build and deployment → Source** must be **GitHub Actions**.

The site uses hash routes (`/#/smith`). `public/404.html` turns a clean link
like `/smith` into the hash route, so coaches can be given short links.

## Project layout

```text
src/stats/       Pure data model, season totals and scoresheet checks (no React)
src/data/        Where pages get team data (sample data for now)
src/pages/       Home page and coach season page
src/components/  The three tabs and formatting helpers
tests/           node --test tests for the calculations and checks
```
