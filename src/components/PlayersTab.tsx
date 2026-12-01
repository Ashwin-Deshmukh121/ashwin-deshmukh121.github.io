import { useMemo, useState } from 'react';
import type { PlayerTotals } from '../stats/season.ts';
import { pct } from './format.ts';

type Key = 'player' | 'games' | 'periods' | 'fouls' | 'techs' | 'fg2' | 'fg3' | 'ftm' | 'fta' | 'ftPct' | 'points' | 'ppg';

const COLS: { key: Key; label: string; title: string }[] = [
  { key: 'points', label: 'PTS', title: 'Total points' },
  { key: 'ppg', label: 'PPG', title: 'Points per game' },
  { key: 'games', label: 'GP', title: 'Games played' },
  { key: 'periods', label: 'PER', title: 'Periods played' },
  { key: 'fouls', label: 'PF', title: 'Personal fouls' },
  { key: 'techs', label: 'T', title: 'Technical fouls' },
  { key: 'fg2', label: '2-PT', title: 'Two-point field goals made' },
  { key: 'fg3', label: '3-PT', title: 'Three-point field goals made' },
  { key: 'ftm', label: 'FTM', title: 'Free throws made' },
  { key: 'fta', label: 'FTA', title: 'Free throws attempted' },
  { key: 'ftPct', label: 'FT%', title: 'Free-throw percentage' },
];

const value = (p: PlayerTotals, k: Key): number => (k === 'player' ? p.sortNumber : k === 'ftPct' ? (p.ftPct ?? -1) : p[k]);

export function PlayersTab({ players, games }: { players: PlayerTotals[]; games: number }) {
  const [sort, setSort] = useState<{ key: Key; desc: boolean }>({ key: 'points', desc: true });

  const rows = useMemo(() => [...players].sort((a, b) => {
    const d = value(a, sort.key) - value(b, sort.key);
    return (sort.desc ? -d : d) || a.sortNumber - b.sortNumber;
  }), [players, sort]);

  const click = (key: Key) => setSort(s => (s.key === key ? { key, desc: !s.desc } : { key, desc: key !== 'player' }));
  const arrow = (key: Key) => (sort.key === key ? (sort.desc ? ' ↓' : ' ↑') : '');
  const aria = (key: Key) => (sort.key === key ? (sort.desc ? 'descending' : 'ascending') : 'none');

  return (
    <section>
      <p className="mb-3 text-sm text-zinc-600">
        Season totals through {games} {games === 1 ? 'game' : 'games'}. Tap a column to sort.
      </p>
      <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white">
        <table className="num w-full min-w-[720px] text-sm">
          <thead className="bg-zinc-100 text-xs uppercase tracking-wide text-zinc-600">
            <tr>
              <th aria-sort={aria('player')} className="sticky left-0 z-10 bg-zinc-100 px-3 py-2 text-left">
                <button onClick={() => click('player')} className="font-semibold uppercase">Player{arrow('player')}</button>
              </th>
              {COLS.map(c => (
                <th key={c.key} aria-sort={aria(c.key)} className={`px-2 py-2 text-right ${c.key === 'points' ? 'bg-zinc-200' : ''}`}>
                  <button onClick={() => click(c.key)} title={c.title} className="font-semibold uppercase">{c.label}{arrow(c.key)}</button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {rows.map(p => (
              <tr key={p.key} className="hover:bg-zinc-50">
                <th scope="row" className="sticky left-0 z-10 bg-white px-3 py-2 text-left font-semibold whitespace-nowrap">{p.label}</th>
                <td className="bg-zinc-50 px-2 py-2 text-right font-bold">{p.points}</td>
                <td className="px-2 py-2 text-right">{p.ppg.toFixed(1)}</td>
                <td className="px-2 py-2 text-right">{p.games}</td>
                <td className="px-2 py-2 text-right">{p.periods}</td>
                <td className="px-2 py-2 text-right">{p.fouls}</td>
                <td className="px-2 py-2 text-right">{p.techs}</td>
                <td className="px-2 py-2 text-right">{p.fg2}</td>
                <td className="px-2 py-2 text-right">{p.fg3}</td>
                <td className="px-2 py-2 text-right">{p.ftm}</td>
                <td className="px-2 py-2 text-right">{p.fta}</td>
                <td className="px-2 py-2 text-right">{pct(p.ftPct)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-zinc-500 sm:grid-cols-4">
        {COLS.map(c => <div key={c.key}><dt className="inline font-semibold">{c.label}</dt> <dd className="inline">{c.title}</dd></div>)}
      </dl>
    </section>
  );
}
