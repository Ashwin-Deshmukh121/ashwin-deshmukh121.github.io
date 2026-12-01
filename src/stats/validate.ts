import type { Game } from './types.ts';
import { linePoints } from './season.ts';

/**
 * Checks built into the paper scoresheet. The scan review screen uses these to
 * flag likely misreads before a game is saved; nothing here changes the data.
 */
export interface Issue {
  readonly level: 'error' | 'warning';
  readonly where: string;
  readonly message: string;
}

const MAX_PERIODS = 5;
const MAX_FOULS = 5;

export function checkGame(game: Game): Issue[] {
  const issues: Issue[] = [];
  const seen = new Set<string>();
  for (const l of game.players) {
    const where = `#${l.jersey}`;
    if (seen.has(l.jersey)) issues.push({ level: 'error', where, message: 'This jersey number appears twice.' });
    seen.add(l.jersey);
    for (const [k, v] of Object.entries({ periods: l.periods, fouls: l.fouls, techs: l.techs, fg2: l.fg2, fg3: l.fg3, fta: l.fta, ftm: l.ftm })) {
      if (!Number.isInteger(v) || v < 0) issues.push({ level: 'error', where, message: `${k} must be a whole number of zero or more.` });
    }
    if (l.ftm > l.fta) issues.push({ level: 'error', where, message: `Free throws made (${l.ftm}) is more than attempted (${l.fta}).` });
    if (l.periods > MAX_PERIODS) issues.push({ level: 'error', where, message: `Periods played (${l.periods}) is more than ${MAX_PERIODS}.` });
    if (l.fouls > MAX_FOULS) issues.push({ level: 'warning', where, message: `${l.fouls} personal fouls; a player is out after ${MAX_FOULS}.` });
  }
  const total = game.players.reduce((s, l) => s + linePoints(l), 0);
  if (total !== game.ourScore) {
    issues.push({ level: 'error', where: 'Team', message: `Player points add up to ${total}, but the final score says ${game.ourScore}.` });
  }
  const o = game.opponentTotals;
  if (o) {
    if (o.ftm > o.fta) issues.push({ level: 'error', where: 'Opponent', message: `Free throws made (${o.ftm}) is more than attempted (${o.fta}).` });
    const opp = linePoints(o);
    if (opp !== game.oppScore) {
      issues.push({ level: 'error', where: 'Opponent', message: `Opponent totals add up to ${opp}, but the final score says ${game.oppScore}.` });
    }
  }
  return issues;
}
