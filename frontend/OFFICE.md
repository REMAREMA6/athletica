# Office (`/office`)

Where the marketer changes a product's price, sizes and stock, or hides its page. Data is in Neon Postgres.

## Setup
1. Create a Neon project.
2. Run `db/office.sql` in the Neon SQL Editor.
3. In Vercel (project `athletica-store`), add:
   - `DATABASE_URL`: Neon's pooled connection string
   - `OFFICE_PASSWORD`: the office password, at least 12 characters
4. Redeploy.

Changing `OFFICE_PASSWORD` signs everyone out.

## Limits for now
- Hidden products still appear in lists and search.
- Lists do not show the new price.
