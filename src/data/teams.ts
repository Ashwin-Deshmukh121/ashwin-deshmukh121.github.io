import type { Team } from '../stats/types.ts';
import { SAMPLE_TEAMS } from './sample.ts';
import { supabase } from './client.ts';
import { TEAM_SELECT, teamFromRow, type TeamRow } from './rows.ts';

/** A coach's team by its link (slug): sample teams first, then the database. */
export async function getTeam(slug: string): Promise<Team | undefined> {
  const s = slug.toLowerCase();
  const sample = SAMPLE_TEAMS.find(t => t.slug === s);
  if (sample) return sample;
  if (!supabase) return undefined;
  const { data, error } = await supabase.schema('scorebook').from('teams').select(TEAM_SELECT).eq('slug', s).maybeSingle();
  if (error) throw new Error('Could not load this team right now. Try again in a moment.');
  return data ? teamFromRow(data as unknown as TeamRow) : undefined;
}

export const sampleTeams = (): readonly Team[] => SAMPLE_TEAMS;
