import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  addCoachTech, addFieldGoal, addFoul, addFreeThrow, addPob, addTech, addTimeout, alerts, cycleFieldGoal, cycleFreeThrow,
  inBonusAgainst, lineFor, newGame, periodPoints, runningScore, score, setPeriod, setRoster, teamFouls, toDraft, togglePlayed,
  type LiveGame,
} from '../src/live/game.ts';
import { checkGame } from '../src/stats/validate.ts';
import { draftToGame } from '../src/scan/draft.ts';

const start = (): LiveGame => {
  let g = newGame('t', new Date('2027-01-08T18:00:00'));
  g = { ...g, usName: 'Norup', themName: 'Eastview' };
  g = setRoster(g, 'us', [{ jersey: '12', name: 'Maya' }, { jersey: '3', name: 'Ava' }, { jersey: '12', name: 'dup' }]);
  g = setRoster(g, 'them', [{ jersey: '10', name: '' }, { jersey: '#4', name: '' }]);
  return g;
};
const last = (g: LiveGame) => g.marks[g.marks.length - 1].id;

test('rosters keep digits only and drop duplicate numbers', () => {
  const g = start();
  assert.deepEqual(g.rosters.us.map(r => r.jersey), ['12', '3']);
  assert.deepEqual(g.rosters.them.map(r => r.jersey), ['10', '4']);
});

test('field goal taps cycle 2 → 3 → gone; free throws O → ⊗ → gone', () => {
  let g = addFieldGoal(start(), 'us', '12');
  const fg = last(g);
  assert.equal(score(g, 'us'), 2);
  g = cycleFieldGoal(g, fg);
  assert.equal(score(g, 'us'), 3);
  g = cycleFieldGoal(g, fg);
  assert.equal(score(g, 'us'), 0);

  g = addFreeThrow(g, 'us', '12');
  const ft = last(g);
  assert.deepEqual([lineFor(g, 'us', '12').fta, score(g, 'us')], [1, 0]);
  g = cycleFreeThrow(g, ft);
  assert.deepEqual([lineFor(g, 'us', '12').ftm, score(g, 'us')], [1, 1]);
  g = cycleFreeThrow(g, ft);
  assert.equal(lineFor(g, 'us', '12').fta, 0);
});

test('anything a player does in a period marks them as having played it', () => {
  let g = addFieldGoal(start(), 'us', '12');
  g = setPeriod(g, 2);
  g = addFoul(g, 'us', '12');
  g = addFoul(g, 'us', '12');
  assert.deepEqual(lineFor(g, 'us', '12').playedIn, [0, 2]);
  assert.equal(lineFor(g, 'us', '12').periods, 2);
  g = togglePlayed(g, 'us', '3');
  assert.equal(lineFor(g, 'us', '3').periods, 1);
  g = togglePlayed(g, 'us', '3');
  assert.equal(lineFor(g, 'us', '3').periods, 0);
});

test('overtime is shown and scored, but not counted as a period played', () => {
  let g = setPeriod(start(), 5);
  g = addFieldGoal(g, 'us', '12');
  assert.equal(periodPoints(g, 'us').length, 6);
  assert.equal(periodPoints(g, 'us')[5], 2);
  assert.equal(lineFor(g, 'us', '12').periods, 0);
});

test('fouls stop at 5, techs at 2, time-outs at 5, coach techs at 3', () => {
  let g = start();
  for (let i = 0; i < 7; i++) { g = addFoul(g, 'them', '10'); g = addTech(g, 'them', '10'); g = addTimeout(g, 'them'); g = addCoachTech(g, 'them'); }
  const l = lineFor(g, 'them', '10');
  assert.equal(l.fouls, 5);
  assert.equal(l.techs, 2);
  assert.equal(g.marks.filter(m => m.kind === 'timeout').length, 5);
  assert.equal(g.marks.filter(m => m.kind === 'coachTech').length, 3);
});

test('team fouls count by period, and the 5th puts the other team on the line', () => {
  let g = start();
  for (const j of ['10', '10', '4', '4']) g = addFoul(g, 'them', j);
  assert.equal(inBonusAgainst(g, 'them'), false);
  g = addTech(g, 'them', '4');
  assert.equal(teamFouls(g, 'them', 0), 5);
  assert.equal(inBonusAgainst(g, 'them'), true);
  assert.ok(alerts(g).some(a => /Norup shoots two/.test(a.text)));
  g = setPeriod(g, 1);
  assert.equal(inBonusAgainst(g, 'them'), false, 'team fouls start over each period');
});

test('alerts for foul trouble and the last regulation time-out', () => {
  let g = start();
  for (let i = 0; i < 4; i++) g = addFoul(g, 'us', '3');
  assert.ok(alerts(g).some(a => a.level === 'info' && /#3 has 4 fouls/.test(a.text)));
  g = addFoul(g, 'us', '3');
  assert.ok(alerts(g).some(a => a.level === 'stop' && /#3 has 5 fouls/.test(a.text)));
  for (let i = 0; i < 4; i++) g = addTimeout(g, 'us');
  assert.ok(alerts(g).some(a => /last regulation time-out/.test(a.text)));
});

test('running score lists each point in order', () => {
  let g = addFieldGoal(start(), 'us', '12');
  g = addFreeThrow(g, 'us', '3');
  g = cycleFreeThrow(g, last(g));
  g = addFieldGoal(g, 'us', '3');
  g = cycleFieldGoal(g, last(g));
  assert.deepEqual(runningScore(g, 'us').map(r => [r.total, r.jersey]), [[2, '12'], [3, '3'], [6, '3']]);
});

test('export: jersey numbers only, opponent as totals, and it passes every scoresheet check', () => {
  let g = start();
  g = addPob(g, 'us', '7:45');
  g = addFieldGoal(g, 'us', '12');
  g = setPeriod(g, 1);
  g = addFieldGoal(g, 'us', '3'); g = cycleFieldGoal(g, last(g));
  g = addFreeThrow(g, 'us', '3'); g = cycleFreeThrow(g, last(g));
  g = addFreeThrow(g, 'us', '3');
  g = addFoul(g, 'us', '12');
  g = addFieldGoal(g, 'them', '10');
  g = addFoul(g, 'them', '4');
  g = addTech(g, 'them', '4');

  const d = toDraft(g);
  assert.equal(JSON.stringify(d).includes('Maya'), false, 'names never leave the laptop');
  assert.equal(d.opponent, 'Eastview');
  assert.equal(d.ourScore, 6);
  assert.equal(d.oppScore, 2);
  assert.deepEqual(d.players.find(p => p.jersey === '3'), { jersey: '3', periods: 1, fouls: 0, techs: 0, fg2: 0, fg3: 1, fta: 2, ftm: 1 });
  assert.deepEqual(d.oppTotals, { fg2: 1, fg3: 0, fta: 0, ftm: 0, fouls: 1, techs: 1 });
  assert.deepEqual(d.ourPeriods, { points: [2, 4, 0, 0, 0], teamFouls: [0, 1, 0, 0, 0] });
  assert.deepEqual(d.oppPeriods, { points: [0, 2, 0, 0, 0], teamFouls: [0, 2, 0, 0, 0] });
  assert.deepEqual(checkGame({ id: 'x', ...draftToGame(d) }).filter(i => i.level === 'error'), []);
});

import { practiceGame, PRACTICE_ROSTERS } from '../src/live/samples.ts';

test('the practice game starts with two full, valid rosters', () => {
  const g = practiceGame('p', new Date('2027-01-08T18:00:00'));
  assert.equal(g.rosters.us.length, PRACTICE_ROSTERS.us.length);
  assert.equal(g.rosters.them.length, PRACTICE_ROSTERS.them.length);
  assert.equal(new Set(g.rosters.us.map(r => r.jersey)).size, 10);
  const d = toDraft(addFieldGoal(g, 'us', '12'));
  assert.equal(d.opponent, 'Practice Owls');
  assert.equal(JSON.stringify(d).includes('Quinn'), false);
});
