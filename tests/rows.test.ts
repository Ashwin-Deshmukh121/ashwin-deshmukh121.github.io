import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameFromRow, gameToRow, parsePeriods, parsePlayers, teamFromRow, type GameRow } from '../src/data/rows.ts';
import { SAMPLE_TEAMS } from '../src/data/sample.ts';

test('a game survives the trip to the database and back', () => {
  const g = SAMPLE_TEAMS[0].seasons[0].games[0];
  const { id, ...rest } = g;
  const row = { id, ...gameToRow(rest, 'season-1') } as unknown as GameRow;
  assert.deepEqual(gameFromRow(row), g);
});

test('rows written to the database carry only jersey-number player fields', () => {
  const sneaky = { jersey: '4', name: 'Maya', periods: 1, fouls: 0, techs: 0, fg2: 0, fg3: 0, fta: 0, ftm: 0 } as never;
  const row = gameToRow({ date: '2027-01-01', opponent: ' X ', site: 'home', ourScore: 0, oppScore: 0, players: [sneaky] }, 's');
  assert.deepEqual(Object.keys(row.players[0]).sort(), ['fg2', 'fg3', 'fouls', 'fta', 'ftm', 'jersey', 'periods', 'techs']);
  assert.equal(row.opponent, 'X');
});

test('bad JSON from the database is ignored instead of breaking the page', () => {
  assert.deepEqual(parsePlayers('nope'), []);
  assert.deepEqual(parsePlayers([{ jersey: '' }, null, { jersey: '5', fg2: -3, ftm: 1.5 }]), [
    { jersey: '5', periods: 0, fouls: 0, techs: 0, fg2: 0, fg3: 0, fta: 0, ftm: 0 },
  ]);
  assert.equal(parsePeriods({ points: [1, 2], teamFouls: [] }), undefined);
  assert.deepEqual(parsePeriods({ points: [1, 2, 3, 4, 5], teamFouls: [12, 7] }), { points: [1, 2, 3, 4, 5], teamFouls: [10, 7, 0, 0, 0] });
});

test('team rows become a team with seasons oldest first and games by date', () => {
  const game = (id: string, played_on: string): GameRow => ({
    id, season_id: 's', played_on, opponent: 'X', site: 'away', our_score: 0, opp_score: 0, players: [], opponent_totals: null, our_periods: null, opp_periods: null,
  });
  const t = teamFromRow({
    id: 't', slug: 'smith', name: 'Smith', jersey_mode: 'home-away', player_links: [{ home: '4', away: '14' }],
    seasons: [
      { id: 'b', label: '2027–28', created_at: '2027-11-01T00:00:00Z', games: [] },
      { id: 'a', label: '2026–27', created_at: '2026-11-01T00:00:00Z', games: [game('g2', '2027-01-09'), game('g1', '2027-01-02')] },
    ],
  });
  assert.equal(t.jerseyMode, 'home-away');
  assert.deepEqual(t.seasons.map(s => s.label), ['2026–27', '2027–28']);
  assert.deepEqual(t.seasons[0].games.map(g => g.id), ['g1', 'g2']);
  assert.deepEqual(t.playerLinks, [{ home: '4', away: '14' }]);
});
