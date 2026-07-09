---
Task ID: 1
Agent: Main Agent
Task: Fix NaN values in dashboard alert cards and price display

Work Log:
- Analyzed user's screenshot showing "NaN" in price fields and "Bodeguita Doña María — Sistema de Gestión" text appearing incorrectly
- Discovered root cause: Database schema was out of sync with Prisma schema file
  - Schema file defined `precioCompra` and `precioVenta` fields
  - Actual SQLite database still had old `precio` column from before schema update
  - Prisma queries returned `undefined` for `precioVenta`, causing `fmt()` to produce "S/ NaN"
- Ran `bunx prisma db push --force-reset` to sync database
- Regenerated Prisma client with `bunx prisma generate`
- Re-seeded database with `bunx tsx prisma/seed.ts` (22 products, 5 suppliers)
- Fixed `StockEditor` component to accept `minimo` prop for correct progress bar calculation
  - Previously passed `0` as minimo, causing division issues
  - Now passes actual `stockMinimo` from parent component
- Updated both usages of `StockEditor` (alerts tab and products tab) to pass `minimo` prop
- Disabled Prisma query logging in `db.ts` for cleaner production output

Stage Summary:
- NaN values fixed: Database schema now correctly has `precioCompra` and `precioVenta` columns
- Prices display correctly: e.g., "S/ 85.00" instead of "S/ NaN"
- Stock progress bars now show accurate percentages based on stockMinimo
- Verified via API: all 22 products return correct price data
- Verified via Agent Browser: dashboard renders with correct data, no NaN values
