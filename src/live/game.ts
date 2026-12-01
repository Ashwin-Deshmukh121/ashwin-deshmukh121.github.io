import type { PeriodLine, PlayerLine, TeamTotals } from '../stats/types.ts';
import { BONUS_FOUL, TEAM_FOUL_BOXES } from '../stats/types.ts';
import type { Draft } from '../scan/draft.ts';

/**
 * A game kept live on the scorekeeper's laptop: a list of taps ("marks"), from
 * which every total is worked out. Pure functions only; the screen saves the
 * whole game to the laptop after every change.
 *
 * Player names typed before the game stay on the laptop. Exporting a game for
 * the website keeps jersey numbers only, and only team totals for the opponent.
 */

export type Side = 'us' | 'them';
/** 0-4 are periods 1-5; 5 is overtime. */
export type Period = 0 | 1 | 2 | 3 | 4 | 5;
export const PERIOD_LABELS = ['1st', '2nd', '3rd', '4th', '5th', 'OT'] as const;
export const REGULATION = 5;
export const MAX_PERSONAL = 5;
export const MAX_TECHS = 2;
export const COACH_TECHS = 3;
/** Five time-out boxes; the fifth is for overtime only. */
export const TIMEOUT_BOXES = 5;

export interface RosterEntry {
  jersey: string;
  /** Local only; never exported. */
  name: string;
}

interface Base { id: number; side: Side; period: Period }
export type Mark =
  | (Base & { kind: 'fg'; jersey: string; value: 2 | 3 })
  | (Base & { kind: 'ft'; jersey: string; made: boolean })
  | (Base & { kind: 'foul'; jersey: string })
  | (Base & { kind: 'tech'; jersey: string })
  | (Base & { kind: 'played'; jersey: string })
  | (Base & { kind: 'timeout' })
  | (Base & { kind: 'coachTech' })
  | (Base & { kind: 'pob'; clock: string });

export interface LiveGame {
  id: string;
  createdAt: string;
  date: string;
  site: 'home' | 'away';
  usName: string;
  themName: string;
  rosters: Record<Side, RosterEntry[]>;
  period: Period;
  marks: Mark[];
  nextId: number;
  submittedAt?: string;
}

export function newGame(id: string, now: Date): LiveGame {
  return {
    id, createdAt: now.toISOString(), date: now.toLocaleDateString('en-CA'), site: 'home',
    usName: '', themName: '', rosters: { us: [], them: [] }, period: 0, marks: [], nextId: 1,
  };
}

// ------------------------------------------------------------------ changes

type NewMark = Mark extends infer M ? M extends Mark ? Omit<M, 'id' | 'period'> : never : never;

const push = (g: LiveGame, m: NewMark): LiveGame =>
  ({ ...g, marks: [...g.marks, { ...m, id: g.nextId, period: g.period } as Mark], nextId: g.nextId + 1 });

const without = (g: LiveGame, id: number): LiveGame => ({ ...g, marks: g.marks.filter(m => m.id !== id) });

/** Anything a player does in a period also marks them as having played in it. */
const ensurePlayed = (g: LiveGame, side: Side, jersey: string): LiveGame =>
  g.marks.some(m => m.kind === 'played' && m.side === side && m.jersey === jersey && m.period === g.period)
    ? g
    : push(g, { kind: 'played', side, jersey });

export const setPeriod = (g: LiveGame, period: Period): LiveGame => ({ ...g, period });

/** Tap above the line: a new 2. */
export const addFieldGoal = (g: LiveGame, side: Side, jersey: string): LiveGame =>
  push(ensurePlayed(g, side, jersey), { kind: 'fg', side, jersey, value: 2 });

/** Tap a field goal: 2 → 3 → gone. */
export function cycleFieldGoal(g: LiveGame, id: number): LiveGame {
  const m = g.marks.find(x => x.id === id);
  if (!m || m.kind !== 'fg') return g;
  if (m.value === 2) return { ...g, marks: g.marks.map(x => (x.id === id ? { ...m, value: 3 } : x)) };
  return without(g, id);
}

/** Tap below the line: a new free-throw attempt (open circle). */
export const addFreeThrow = (g: LiveGame, side: Side, jersey: string): LiveGame =>
  push(ensurePlayed(g, side, jersey), { kind: 'ft', side, jersey, made: false });

/** Tap a free throw: O (missed) → ⊗ (made) → gone. */
export function cycleFreeThrow(g: LiveGame, id: number): LiveGame {
  const m = g.marks.find(x => x.id === id);
  if (!m || m.kind !== 'ft') return g;
  if (!m.made) return { ...g, marks: g.marks.map(x => (x.id === id ? { ...m, made: true } : x)) };
  return without(g, id);
}

export function addFoul(g: LiveGame, side: Side, jersey: string): LiveGame {
  if (count(g, side, jersey, 'foul') >= MAX_PERSONAL) return g;
  return push(ensurePlayed(g, side, jersey), { kind: 'foul', side, jersey });
}

export function addTech(g: LiveGame, side: Side, jersey: string): LiveGame {
  if (count(g, side, jersey, 'tech') >= MAX_TECHS) return g;
  return push(ensurePlayed(g, side, jersey), { kind: 'tech', side, jersey });
}

/** Tap PLAYED: mark or unmark the player as having played in the current period. */
export function togglePlayed(g: LiveGame, side: Side, jersey: string): LiveGame {
  const m = g.marks.find(x => x.kind === 'played' && x.side === side && x.jersey === jersey && x.period === g.period);
  return m ? without(g, m.id) : push(g, { kind: 'played', side, jersey });
}

export function addTimeout(g: LiveGame, side: Side): LiveGame {
  if (g.marks.filter(m => m.kind === 'timeout' && m.side === side).length >= TIMEOUT_BOXES) return g;
  return push(g, { kind: 'timeout', side });
}

export function addCoachTech(g: LiveGame, side: Side): LiveGame {
  if (g.marks.filter(m => m.kind === 'coachTech' && m.side === side).length >= COACH_TECHS) return g;
  return push(g, { kind: 'coachTech', side });
}

export const addPob = (g: LiveGame, side: Side, clock: string): LiveGame => push(g, { kind: 'pob', side, clock: clock.trim() });

/** Remove any single mark (a foul, a time-out, a POB entry...). */
export const removeMark = (g: LiveGame, id: number): LiveGame => without(g, id);

// ------------------------------------------------------------------ totals

const count = (g: LiveGame, side: Side, jersey: string, kind: 'foul' | 'tech') =>
  g.marks.filter(m => m.kind === kind && m.side === side && m.jersey === jersey).length;

export const marksFor = (g: LiveGame, side: Side, jersey: string) =>
  g.marks.filter((m): m is Extract<Mark, { jersey: string }> => 'jersey' in m && m.side === side && m.jersey === jersey);

export interface LiveLine extends PlayerLine {
  points: number;
  ftPct: number | null;
  /** Periods (0-5) the player is marked as having played. */
  playedIn: Period[];
}

export function lineFor(g: LiveGame, side: Side, jersey: string): LiveLine {
  const ms = marksFor(g, side, jersey);
  const fg2 = ms.filter(m => m.kind === 'fg' && m.value === 2).length;
  const fg3 = ms.filter(m => m.kind === 'fg' && m.value === 3).length;
  const fts = ms.filter((m): m is Extract<Mark, { kind: 'ft' }> => m.kind === 'ft');
  const ftm = fts.filter(m => m.made).length;
  const playedIn = [...new Set(ms.filter(m => m.kind === 'played').map(m => m.period))].sort() as Period[];
  return {
    jersey, fg2, fg3, fta: fts.length, ftm,
    fouls: ms.filter(m => m.kind === 'foul').length,
    techs: ms.filter(m => m.kind === 'tech').length,
    // The sheet's PERIODS PLAYED boxes are 1-5; overtime is not counted.
    periods: playedIn.filter(p => p < REGULATION).length,
    points: fg2 * 2 + fg3 * 3 + ftm,
    ftPct: fts.length ? ftm / fts.length : null,
    playedIn,
  };
}

const markPoints = (m: Mark) => (m.kind === 'fg' ? m.value : m.kind === 'ft' && m.made ? 1 : 0);

export const score = (g: LiveGame, side: Side) => g.marks.filter(m => m.side === side).reduce((s, m) => s + markPoints(m), 0);

/** Periods to show: 5, plus overtime once anything happens in it or it is selected. */
export const periodCount = (g: LiveGame) => (g.period === 5 || g.marks.some(m => m.period === 5) ? 6 : 5);

export const periodPoints = (g: LiveGame, side: Side): number[] =>
  Array.from({ length: periodCount(g) }, (_, p) => g.marks.filter(m => m.side === side && m.period === p).reduce((s, m) => s + markPoints(m), 0));

/** Team fouls: every personal and technical foul charged to a player in the period. */
export const teamFouls = (g: LiveGame, side: Side, period: Period) =>
  g.marks.filter(m => m.side === side && m.period === period && (m.kind === 'foul' || m.kind === 'tech')).length;

/** True when the side has reached the 5th team foul this period, so the other team shoots two. */
export const inBonusAgainst = (g: LiveGame, side: Side, period: Period = g.period) => teamFouls(g, side, period) >= BONUS_FOUL;

/** Running score: the score after each point, oldest first, with who scored. */
export function runningScore(g: LiveGame, side: Side): { total: number; jersey: string; period: Period }[] {
  let total = 0;
  const out: { total: number; jersey: string; period: Period }[] = [];
  for (const m of g.marks) {
    if (m.side !== side) continue;
    const p = markPoints(m);
    if (p > 0 && 'jersey' in m) { total += p; out.push({ total, jersey: m.jersey, period: m.period }); }
  }
  return out;
}

export interface Alert { level: 'info' | 'warn' | 'stop'; text: string }

/** Things the scorekeeper should tell the officials about. */
export function alerts(g: LiveGame): Alert[] {
  const out: Alert[] = [];
  for (const side of ['us', 'them'] as Side[]) {
    const team = side === 'us' ? (g.usName || 'Our team') : (g.themName || 'Opponent');
    const other = side === 'us' ? (g.themName || 'Opponent') : (g.usName || 'Our team');
    if (inBonusAgainst(g, side)) out.push({ level: 'warn', text: `${team}: ${teamFouls(g, side, g.period)} team fouls this period. ${other} shoots two on every foul.` });
    for (const r of g.rosters[side]) {
      const f = count(g, side, r.jersey, 'foul');
      if (f >= MAX_PERSONAL) out.push({ level: 'stop', text: `${team} #${r.jersey} has ${MAX_PERSONAL} fouls and is out of the game.` });
      else if (f === MAX_PERSONAL - 1) out.push({ level: 'info', text: `${team} #${r.jersey} has ${f} fouls.` });
    }
    const t = g.marks.filter(m => m.kind === 'timeout' && m.side === side).length;
    if (t === TIMEOUT_BOXES - 1) out.push({ level: 'info', text: `${team} has used its last regulation time-out.` });
  }
  return out;
}

// ------------------------------------------------------------------ export

const totalsFor = (g: LiveGame, side: Side): TeamTotals => {
  const lines = g.rosters[side].map(r => lineFor(g, side, r.jersey));
  const sum = (k: keyof TeamTotals) => lines.reduce((s, l) => s + l[k], 0);
  return { fg2: sum('fg2'), fg3: sum('fg3'), fta: sum('fta'), ftm: sum('ftm'), fouls: sum('fouls'), techs: sum('techs') };
};

const periodsFor = (g: LiveGame, side: Side): PeriodLine => ({
  points: periodPoints(g, side),
  teamFouls: Array.from({ length: periodCount(g) }, (_, p) => Math.min(TEAM_FOUL_BOXES, teamFouls(g, side, p as Period))),
});

/**
 * The game as the website stores it: our players by jersey number (no names),
 * the opponent as team totals only, and both teams' period numbers.
 */
export function toDraft(g: LiveGame): Draft {
  return {
    date: g.date,
    opponent: g.themName.trim(),
    site: g.site,
    ourScore: score(g, 'us'),
    oppScore: score(g, 'them'),
    players: g.rosters.us
      .map(r => lineFor(g, 'us', r.jersey))
      .map(({ jersey, periods, fouls, techs, fg2, fg3, fta, ftm }) => ({ jersey, periods, fouls, techs, fg2, fg3, fta, ftm })),
    oppTotals: totalsFor(g, 'them'),
    ourPeriods: periodsFor(g, 'us'),
    oppPeriods: periodsFor(g, 'them'),
  };
}

/** Roster edits: keep numbers unique and digits only. Marks for a removed number stay until the number is re-added or the game is reset. */
export function setRoster(g: LiveGame, side: Side, roster: RosterEntry[]): LiveGame {
  const seen = new Set<string>();
  const clean = roster
    .map(r => ({ jersey: r.jersey.replace(/\D/g, '').slice(0, 2), name: r.name.slice(0, 40) }))
    .filter(r => r.jersey && !seen.has(r.jersey) && (seen.add(r.jersey), true));
  return { ...g, rosters: { ...g.rosters, [side]: clean } };
}
