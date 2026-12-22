# Office (`/office`)

Where the marketer controls the store. Data is in Neon Postgres.

- **Products:** add, edit (name, brand, category, description, pictures), delete and bring back, price, sizes, stock, hide, affiliate link.
- **Many products at once:** price, category, brand, hide, show, stock, delete.
- **Home page:** announcement, top slides, banner rows.
- **Categories:** names and order.
- **Affiliate clicks:** clicks per product, last 7 days and all time.

## Setup
1. Create a Neon project.
2. Run `db/office.sql` in the Neon SQL Editor.
3. In Vercel (project `athletica-store`), add:
   - `DATABASE_URL`: Neon's pooled connection string
   - `OFFICE_PASSWORD`: the office password, at least 12 characters
4. Redeploy.

Changing `OFFICE_PASSWORD` signs everyone out.

## Database changes
Run `db/office.sql` again after an update. It only adds what is missing. Make a Neon branch first as a backup.

## Testing
The "Office test" GitHub Action runs the office in a real browser with a throwaway database.
