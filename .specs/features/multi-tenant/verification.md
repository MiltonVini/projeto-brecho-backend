# Multi-Tenant verification

**Verdict**: PASS
**Round 1**: FAIL with 5 findings, all closed by the commits in `Closed`; C38-C43 were added by the fix and are judged by the author, failing before their fix commit and green at 31ae9c3 (no second Verifier, per the skill)
**Proofs**: `proofs.md` at 5243f36 (round 1); round 2 at 31ae9c3, 46 pass
**Verifier**: independent sub-agent (author != verifier)

## Checks

| Check | Test | Holds |
| --- | --- | --- |
| C1 | `register-client-use-case.spec.ts` `stores the tenant user_id on the created client` | yes - reads back through `findAll(user_id)`; a wrong `user_id` leaves the list empty and the test fails |
| C2 | `create-product-use-case.spec.ts` `stores the tenant user_id on the created product` | yes |
| C3 | `create-bag-use-case.spec.ts` `stores the tenant user_id on the created bag` | yes |
| C4 | `insert-sales-use-case.spec.ts` `stores the tenant user_id on every sale row` | yes - asserts `user_id` on both rows, not just the count |
| C5 | `ensure-authenticated.spec.ts` `takes user_id from the token sub ignoring body and query` | yes - forged `user_id` in body and query, `toEqual({ user_id: tokenUserId })` |
| C6 | `get-all-clients-use-case.spec.ts` `lists only clients of the tenant` | yes - `toEqual([own])` with two foreign clients |
| C7 | `get-all-products-use-case.spec.ts` `lists only products of the tenant` | yes - with and without `search` |
| C8 | `get-all-bags-use-case.spec.ts` `lists only bags of the tenant` | yes - with and without `is_delivered` |
| C9 | `get-client-use-case.spec.ts` `rejects a client of another tenant with ClientNotFoundError` | yes - class and message |
| C10 | `update-client-use-case.spec.ts` `rejects a client of another tenant and keeps it unchanged` | yes - snapshot compare |
| C11 | `delete-client-use-case.spec.ts` `rejects a client of another tenant and keeps it undeleted` | yes |
| C12 | `get-product-details-use-case.spec.ts` `rejects a product of another tenant with ProductNotFoundError` | yes |
| C13 | `update-product-use-case.spec.ts` `rejects a product of another tenant and keeps it unchanged` | yes - snapshot compare |
| C14 | `delete-product-use-case.spec.ts` `rejects a product of another tenant and keeps it undeleted` | yes |
| C15 | `get-bag-details-use-case.spec.ts` `rejects a bag of another tenant with BagNotFoundError` | yes |
| C16 | `update-delivered-bag-use-case.spec.ts` `rejects a bag of another tenant with BagNotFoundError` | yes |
| C17 | `get-sales-by-bag-use-case.spec.ts` `rejects a bag of another tenant with BagNotFoundError` | yes |
| C18 | `get-client-active-bag-use-case.spec.ts` `rejects a client of another tenant with ClientNotFoundError` | yes - the foreign client has an active bag in its own tenant, so a missing check would return `null`, not throw |
| C19 | `update-delivered-bag-use-case.spec.ts` `keeps is_delivered and delivered_at unchanged when the bag belongs to another tenant` | yes |
| C20 | `create-bag-use-case.spec.ts` `rejects a client of another tenant with ClientNotFoundError` | yes |
| C21 | `create-bag-use-case.spec.ts` `creates no bag when the client belongs to another tenant` | yes - both tenants' bag lists empty |
| C22 | `insert-sales-use-case.spec.ts` `rejects a product of another tenant with ProductNotFoundError` | yes |
| C23 | `insert-sales-use-case.spec.ts` `persists nothing and keeps every product unchanged when a product belongs to another tenant` | yes - zero rows, zero transaction calls, snapshots of own and both foreign products |
| C24 | `insert-sales-use-case.spec.ts` `rejects a client of another tenant and persists no sale` | yes |
| C25 | `insert-sales-use-case.spec.ts` `rejects a bag of another tenant and persists no sale` | yes |
| C26 | `insert-products-bag-use-case.spec.ts` `rejects a product of another tenant with ProductNotFoundError` | yes |
| C27 | `insert-products-bag-use-case.spec.ts` `rejects a client of another tenant with ClientNotFoundError` | yes - the foreign client has an active bag in its tenant, so without the check the error would be `ClientHasNoActiveBagError` |
| C28 | `insert-products-bag-use-case.spec.ts` `creates no bag product when client or product belongs to another tenant` | yes - both refusal paths, `createManyCalls` 0 |
| C29 | `insert-sales-use-case.spec.ts` `starts sale_id at 1 for a tenant with no sales` | yes - another tenant at 41 |
| C30 | `insert-sales-use-case.spec.ts` `increments sale_id from the highest sale of the same tenant` | yes - own 7, other 99, expects 8 |
| C31 | `register-client-use-case.spec.ts` `allows the same email in another tenant` | yes |
| C32 | `register-client-use-case.spec.ts` `rejects a duplicated email in the same tenant` | yes - class, message, and still one client |
| C33 | `ensure-authenticated.spec.ts` `responds 401 when the token has no sub` | yes for a missing `sub`; a non-string `sub` passes the middleware (see Findings) |
| C34 | `get-all-clients-use-case.spec.ts` `returns an empty list for a new tenant` | yes |
| C35 | `get-all-products-use-case.spec.ts` `returns an empty list for a new tenant` | yes |
| C36 | `get-all-bags-use-case.spec.ts` `returns an empty list for a new tenant` | yes |
| C37 | `routes-contract.spec.ts` `registers every route of the api contract` | partly - holds the route list (method + path), but TEN-26 also fixes input payloads and response fields, and no test asserts those |
| C38 | `insert-sales-use-case.spec.ts` `rejects a deleted client of the tenant and persists no sale` | yes - added in the fix for finding 1; asserts the class, the message and that no sale row and no product change happened; failed before eef937a |
| C39 | `get-client-active-bag-use-case.spec.ts` `rejects a deleted client of the tenant with ClientNotFoundError` | yes - added in the fix for finding 2; asserts class and message; failed before eef937a |
| C40 | `insert-products-bag-use-case.spec.ts` `rejects a deleted client of the tenant with ClientNotFoundError` | yes - added in the fix for finding 3; asserts class, message and no bag product; failed before eef937a |
| C41 | `create-bag-use-case.spec.ts` `rejects a deleted client of the tenant with ClientNotFoundError` | yes - existing test, message assertion added in eef937a |
| C42 | `ensure-authenticated.spec.ts` `responds 401 when the token sub is not a non-empty string` | yes - added in the fix for finding 4; covers `sub: 123` and `sub: ''`; failed before 8e98712 |
| C43 | `routes-contract.spec.ts` `requires the contract body fields on every POST route` | yes - added in the fix for finding 5; asserts status 400 and the exact required field set per POST route |

## Findings

| Finding | Evidence | Fix | Closed |
| --- | --- | --- | --- |
| A soft-deleted client of your own store is accepted on `POST /sales`: the sale is recorded and the response is 201, but the Edge Case says 404 "Client not found" | `src/use-cases/insert-sales-use-case.ts:49` - `if (!client)` with no `deleted_at` check; verifier probe P1 resolved instead of rejecting and wrote a sale row | treat `client.deleted_at` as not found (`if (!client \|\| client.deleted_at)`), as `create-bag-use-case.ts:26` does, and add a spec || eef937a - C38 |
| A soft-deleted client of your own store answers 200 `null` on `GET /clients/:client_id/active-bag` instead of 404 "Client not found" (Edge Case) | `src/use-cases/get-client-active-bag-use-case.ts:25` - `if (!client)`; probe P2 resolved `null` | same `deleted_at` check, plus a spec || eef937a - C39 |
| A soft-deleted client of your own store answers 409 "Client does not have an active bag." on `POST /bags/products` instead of 404 "Client not found" (Edge Case) | `src/use-cases/insert-products-bag.ts:41` - `if (!client)`; probe P3 rejected with `ClientHasNoActiveBagError` | same `deleted_at` check, plus a spec || eef937a - C40 |
| The middleware accepts a non-string `sub`: `request.user_id` becomes the number `123`, so a Prisma query later fails with 500 instead of 401. design.md requires `sub` to be a non-empty string | `src/middlewares/ensure-authenticated.ts:24` - `!payload.sub` only; probe P10 got 200 with `{"user_id":123,"type":"number"}` | `if (typeof payload === 'string' \|\| typeof payload.sub !== 'string' \|\| payload.sub === '')`, and add a case to `ensure-authenticated.spec.ts` || 8e98712 - C42 |
| C37's test is looser than TEN-26: it checks that each route is registered by method and path, but not the input payloads or that no response field was removed or renamed | `src/http/test/routes-contract.spec.ts:30-36` - only `app.hasRoute`; a renamed body field or a dropped response field passes. Manual diff review found no payload or response-field change in 0a69882..5243f36 | add an assertion on the Zod body keys of the contract `POST` routes (or record TEN-26's payload and response half as a review-only item in the matrix) || 31ae9c3 - C43 (payload keys); response-field half stays a review item, confirmed by the verifier's diff review |
