import { supabase } from '../data/client.ts';
import type { PageScan } from './extraction.ts';
import { preparePhoto } from './photo.ts';

/** Send one photographed page to the scan function and get back what it read. */
export async function scanPage(file: File): Promise<PageScan> {
  if (!supabase) throw new Error('This site is not connected to its database yet.');
  const body = await preparePhoto(file);
  const { data, error } = await supabase.functions.invoke('scorebook-scan', { body });
  if (error) {
    let message = 'Could not read the photo. Try again.';
    try {
      const ctx = (error as { context?: Response }).context;
      const j = ctx ? await ctx.json() : null;
      if (j && typeof j.error === 'string') message = j.error;
    } catch { /* keep the general message */ }
    throw new Error(message);
  }
  return (data as { scan: PageScan }).scan;
}
