# Cloudburst sign-ups: how they flow

1. weita.in/cloudburst saves every form to the **website** Supabase (publishable key only):
   - Talent: Ask the leaders (`ask/`) calls `api.cloudburst_ask`.
   - Sponsor, exhibitor, speak, moderate, nominate pop-ups and the walkthrough strip call `api.cloudburst_interest` (work email only).
   - The `?src=` tag of the post link is kept for the visit and saved with each sign-up. `?join=<form>` opens that form on arrival.
2. Every 5 minutes the **portal** function `cloudburst-pull` copies new sign-ups into portal.weita.in, console > Cloudburst.

## Set up, in this order (owner or admin; nothing here runs by itself)

1. Website Supabase, SQL editor: run `website_cloudburst_intake.sql`.
2. Portal repo: apply migration `20261224100000_cloudburst_intake.sql`, deploy function `cloudburst-pull`, set its secrets
   (`WEBSITE_SUPABASE_URL`, `WEBSITE_SECRET_KEY`, `CLOUDBURST_PULL_SECRET`), then run `supabase/setup/cloudburst_pull_schedule.sql`.
3. Deploy this page.

Until step 1 is done, Ask the leaders keeps saving as before; the pop-ups say "That did not send" and point to sales@weita.in.
