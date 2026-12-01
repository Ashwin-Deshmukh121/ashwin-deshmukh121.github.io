import type { Team } from '../stats/types.ts';
import { SAMPLE_TEAMS } from './sample.ts';

/**
 * Where a coach's page gets its data. For now only the invented sample teams;
 * this becomes a Supabase query when the database is connected, so pages
 * already treat it as asynchronous.
 */
export async function getTeam(slug: string): Promise<Team | undefined> {
  return SAMPLE_TEAMS.find(t => t.slug === slug.toLowerCase());
}

export const sampleTeams = (): readonly Team[] => SAMPLE_TEAMS;
