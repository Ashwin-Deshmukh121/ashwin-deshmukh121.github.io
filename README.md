# Scorebook

Season totals for school basketball teams, built from the paper scorebook.
Each coach gets one page, such as `bball-scorebook.github.io/smith`, with three tabs:

- **Players**: season totals by jersey number (points, points per game, games and periods played, fouls, technicals, 2-point and 3-point field goals, free throws and FT %), sortable by any column.
- **Team**: record, team totals and per-game averages, and the game log.
- **Team vs. Opponents**: your team beside all opponents combined, per game.

Players appear only by jersey number. Opponents appear only as one combined team total.

## Jersey numbers

Each team chooses one of two modes:

- `single`: a player wears the same number home and away.
- `home-away`: a player may wear different numbers. The team's `playerLinks`
  list pairs each home number with its away number, so both count as one player
  (shown as `#12 / #21`). An away number with no link is shown as `#21 (away)`.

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
