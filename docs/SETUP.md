# Connecting Scorebook to Supabase

Scorebook shares an existing Supabase project (the Modern League one). Everything
it creates lives in its own `scorebook` schema; the league's tables are not touched.
The sign-in accounts are shared, so a league account can be made a scorebook editor.

Do these once, in order.

## 1. Create the scorebook tables

Supabase dashboard → **SQL Editor** → **New query**. Paste all of
[`supabase/scorebook_setup.sql`](../supabase/scorebook_setup.sql) and click **Run**.
It is safe to run again later.

## 2. Make yourself an editor

In the SQL Editor, run (with your sign-in email):

```sql
insert into scorebook.editors (user_id, note)
select id, 'Scorekeeper' from auth.users where email = 'YOUR_EMAIL_HERE';
```

It should say "1 row". Only accounts on this list can add or change games.

## 3. Let the website see the scorebook schema

Supabase dashboard → **Project Settings** → **Data API** → **Exposed schemas**:
add `scorebook` next to `public`, then **Save**.

## 4. GitHub settings

In the GitHub repo → **Settings** → **Secrets and variables** → **Actions**:

| Kind | Name | Value |
| --- | --- | --- |
| Variable | `VITE_SUPABASE_URL` | Project URL (Supabase → Project Settings → API). Same as Modern League's. |
| Variable | `VITE_SUPABASE_PUBLISHABLE_KEY` | Publishable key (same page). Same as Modern League's. |
| Variable | `SUPABASE_PROJECT_REF` | The project ref: the part of the URL before `.supabase.co`. |
| Secret | `SUPABASE_ACCESS_TOKEN` | A personal access token from supabase.com → Account → Access Tokens. |

The two `VITE_` values are public by design. The access token is a secret: it only
goes in **Secrets**, never in a variable or in code.

## 5. Deploy

GitHub repo → **Actions**:

1. **Deploy scan function** → **Run workflow**. This publishes the photo-reading
   function. It uses the project's existing `OPENAI_API_KEY` secret.
2. **Deploy GitHub Pages** → **Run workflow**, so the site picks up the new variables.

## 6. Try it

Open `bball-scorebook.github.io/scorekeeper`, sign in, add your team, and add a game.

## Optional settings (Supabase → Edge Functions → Secrets)

- `SCOREBOOK_OPENAI_MODEL`: a different OpenAI model for reading photos (default `gpt-4.1-mini`).
- `SCOREBOOK_ALLOWED_ORIGINS`: comma-separated sites allowed to call the function
  (default `https://bball-scorebook.github.io`). Add `http://localhost:5173` for local testing.

## Privacy notes

- Photos go to OpenAI with `store: false` and are not saved by Scorebook. The scan
  asks only for jersey numbers and numbers, never names, but the photo itself
  shows whatever is written on the sheet.
- The database refuses any player line that contains a name field.
- Coach pages are public links showing jersey numbers and team totals only.
