# Supabase setup for Stage 2 (phone-friendly)

Menu names in the Supabase dashboard change from time to time; look for the closest match.

1. Go to supabase.com in Chrome, sign up (GitHub login works), and create a free project. Save the database password somewhere safe. The app never uses it.
2. Open **Project Settings > API**. Copy the **Project URL** and the **anon public** key (newer dashboards call it the **publishable** key). Do NOT copy the `service_role` or secret key. It must never go in this repo.
3. In GitHub, open `src/js/core/config.js`, tap the pencil, paste the URL and key between the quotes, and commit. These two values are public by design. Row Level Security (added with the first data tables in Stage 4) is what protects each user's data.
4. In **Authentication > Providers > Email**, keep Email enabled. "Confirm email" ON is the real-world setting. For quick testing you can turn it OFF, then sign-up logs you straight in.
5. In **Authentication > Email Templates**, edit **Confirm signup** and **Reset password**. Add a line such as `Your code: {{ .Token }}`. The app asks for this code, so no web link or deep link is needed yet.
6. Supabase's built-in email sender allows only a few emails per hour. If codes stop arriving during testing, wait, or turn "Confirm email" off. Before launch, add your own SMTP sender.
7. Leave **Site URL** at its default for now.

Never commit passwords, service_role keys or database credentials.

## Stage 3A: create the tables
SQL Editor > New query > paste `supabase/schema.sql` > Run. Safe to run again.
