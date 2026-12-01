import type { Game, JerseyMode, PlayerLink } from '../stats/types.ts';
import { db, supabase } from './client.ts';
import { gameFromRow, gameToRow, TEAM_SELECT, teamFromRow, type GameRow, type TeamRow } from './rows.ts';

/** Scorekeeper-only reads and writes. The database refuses writes from anyone not on the editors list. */

const fail = (what: string, error: { message?: string; code?: string } | null) => {
  if (!error) return;
  if (error.code === '23505') throw new Error(`${what}: that already exists.`);
  if (error.code === '42501' || /row-level security/i.test(error.message ?? '')) throw new Error(`${what}: your account is not allowed to edit the scorebook.`);
  throw new Error(`${what} failed. Check your connection and try again.`);
};

export async function signIn(email: string, password: string) {
  if (!supabase) throw new Error('This site is not connected to its database yet.');
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw new Error('Sign-in failed. Check your email and password.');
}

export async function signOut() {
  await supabase?.auth.signOut();
}

export async function isEditor(): Promise<boolean> {
  const { data, error } = await db().rpc('is_editor');
  return !error && data === true;
}

export interface TeamRecord {
  id: string;
  slug: string;
  name: string;
  jerseyMode: JerseyMode;
  links: PlayerLink[];
  seasons: { id: string; label: string; games: (Game & { seasonId: string })[] }[];
}

export async function listTeams(): Promise<TeamRecord[]> {
  const { data, error } = await db().from('teams').select(TEAM_SELECT).order('name');
  fail('Loading teams', error);
  return ((data ?? []) as unknown as TeamRow[]).map(r => {
    const t = teamFromRow(r);
    return {
      id: r.id, slug: t.slug, name: t.name, jerseyMode: t.jerseyMode, links: [...t.playerLinks],
      seasons: t.seasons.map(s => ({ id: s.id, label: s.label, games: s.games.map(g => ({ ...g, seasonId: s.id })) })),
    };
  });
}

export async function saveTeam(t: { id?: string; slug: string; name: string; jerseyMode: JerseyMode }): Promise<string> {
  const values = { slug: t.slug, name: t.name.trim(), jersey_mode: t.jerseyMode };
  const res = t.id
    ? await db().from('teams').update(values).eq('id', t.id).select('id').single()
    : await db().from('teams').insert(values).select('id').single();
  fail('Saving the team', res.error);
  return (res.data as { id: string }).id;
}

export async function deleteTeam(id: string) {
  fail('Deleting the team', (await db().from('teams').delete().eq('id', id)).error);
}

/** Replace a team's home/away pairs with the given list. */
export async function saveLinks(teamId: string, links: PlayerLink[]) {
  fail('Saving jersey pairs', (await db().from('player_links').delete().eq('team_id', teamId)).error);
  if (links.length) fail('Saving jersey pairs', (await db().from('player_links').insert(links.map(l => ({ team_id: teamId, home: l.home, away: l.away })))).error);
}

export async function addSeason(teamId: string, label: string): Promise<string> {
  const res = await db().from('seasons').insert({ team_id: teamId, label: label.trim() }).select('id').single();
  fail('Adding the season', res.error);
  return (res.data as { id: string }).id;
}

export async function saveGame(seasonId: string, game: Omit<Game, 'id'>, id?: string): Promise<Game> {
  const row = gameToRow(game, seasonId);
  const res = id
    ? await db().from('games').update(row).eq('id', id).select('*').single()
    : await db().from('games').insert(row).select('*').single();
  fail('Saving the game', res.error);
  return gameFromRow(res.data as GameRow);
}

export async function deleteGame(id: string) {
  fail('Deleting the game', (await db().from('games').delete().eq('id', id)).error);
}
