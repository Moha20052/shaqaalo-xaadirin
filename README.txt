# Employee Attendance System (Cloudflare Pages + Supabase)

## 1. Supabase database
1. Open Supabase SQL Editor.
2. Paste and run `schema.sql`.
3. In Authentication settings, email/password sign-in must be enabled.

## 2. Cloudflare Pages project
Keep `index.html`, `schema.sql`, and the `functions` directory together at the project root. The `functions/api/admin.js` file is a Pages Function.

IMPORTANT: Cloudflare dashboard drag-and-drop deployment does NOT compile a `functions/` directory. Use one of these:
- Git integration: push this folder to a GitHub repository and connect it to your Pages project.
- Wrangler: install Node.js, open a terminal in this folder, run `npx wrangler login`, then `npx wrangler pages deploy . --project-name=YOUR_PAGES_PROJECT_NAME`.
Do not deploy only the `index.html`; the `/api/admin` server function is required.

## 3. Cloudflare Pages environment variables
In Cloudflare Pages > Settings > Variables and Secrets, add these for Production (and Preview if needed):
- `SUPABASE_URL` = `https://aqelrbwbwkmpgqdoorer.supabase.co`
- `SUPABASE_PUBLISHABLE_KEY` = the `sb_publishable_...` key
- `SUPABASE_SECRET_KEY` = create/copy the Supabase Secret API key (`sb_secret_...`). NEVER put this in index.html or send it in chat.
- `ADMIN_BOOTSTRAP_SECRET` = create a long random one-time setup phrase. Keep it private.

Redeploy after adding variables.

## 4. First admin
Open the deployed Pages URL. The first-admin form appears if there are no admin profiles. Use the `ADMIN_BOOTSTRAP_SECRET` value you set in Cloudflare. Create the admin username/password. After successful setup, remove `ADMIN_BOOTSTRAP_SECRET` from Cloudflare variables and redeploy. Do not remove the Supabase secret key; the server function needs it.

## 5. Important security notes
- The browser only contains the publishable key, which is designed to be public.
- The Supabase secret key is used only by the Cloudflare Pages Function.
- RLS policies limit employees to reading their own profile and attendance. Admin can manage attendance and accounts through the server function.
- Employee usernames are mapped to internal synthetic email addresses for Supabase email/password authentication. They do not need real email addresses.
- Use strong unique passwords. Keep an offline backup/export of attendance data.
