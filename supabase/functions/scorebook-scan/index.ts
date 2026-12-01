import { createClient } from 'npm:@supabase/supabase-js@2';
import { scanHandler } from './handler.ts';

Deno.serve(scanHandler(name => Deno.env.get(name), createClient));
