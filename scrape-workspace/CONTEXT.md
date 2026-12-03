# Athletica — what we are building

Athletica is two things:

1. **The store** — a football shop that sells football products.
2. **The software that runs the back** — the system the shop's own team uses every day to run the business behind the counter.

That is the essence. Everything else in this repository is scaffolding from earlier attempts. The `rollout/` affiliate storefront and the other stray pieces are mistakes and will be corrected later. Do not treat them as the product.

## What is blocking us now

Translating the products. The catalogue is Spanish and every product has to be rewritten into simple English, one product at a time, by hand, keeping the source structure exactly: same fields, same order, same number of key benefits, Spanish original kept in `source`. Price, sizes, stock and ASIN stay empty. Category and model are left empty for a later pass.

That translation is the only thing that matters right now. When it is finished the catalogue can be imported and the back-office software built on top of it.