# multi-tenant proofs

**HEAD**: 5243f36
**Tree**: clean
**Shell**: /bin/sh
**Result**: 40 pass, 0 fail

| Check | Proof | Result |
| --- | --- | --- |
| C1 | `run unit / ✓ RegisterClientUseCase > stores the tenant user_id on the created client` | pass |
| C2 | `run unit / ✓ CreateProductUseCase > stores the tenant user_id on the created product` | pass |
| C3 | `run unit / ✓ CreateBagUseCase > stores the tenant user_id on the created bag` | pass |
| C4 | `run unit / ✓ InsertSalesUseCase > stores the tenant user_id on every sale row` | pass |
| C5 | `run unit / ✓ ensureAuthenticated > takes user_id from the token sub ignoring body and query` | pass |
| C6 | `run unit / ✓ GetAllClientsUseCase > lists only clients of the tenant` | pass |
| C7 | `run unit / ✓ GetProductsUseCase > lists only products of the tenant` | pass |
| C8 | `run unit / ✓ GetBagsUseCase > lists only bags of the tenant` | pass |
| C9 | `run unit / ✓ GetClientUseCase > rejects a client of another tenant with ClientNotFoundError` | pass |
| C10 | `run unit / ✓ UpdateClientUseCase > rejects a client of another tenant and keeps it unchanged` | pass |
| C11 | `run unit / ✓ DeleteClientUseCase > rejects a client of another tenant and keeps it undeleted` | pass |
| C12 | `run unit / ✓ GetProductDetailsUseCase > rejects a product of another tenant with ProductNotFoundError` | pass |
| C13 | `run unit / ✓ UpdateProductUseCase > rejects a product of another tenant and keeps it unchanged` | pass |
| C14 | `run unit / ✓ DeleteProductUseCase > rejects a product of another tenant and keeps it undeleted` | pass |
| C15 | `run unit / ✓ GetBagDetailsUseCase > rejects a bag of another tenant with BagNotFoundError` | pass |
| C16 | `run unit / ✓ UpdateDeliveredBag > rejects a bag of another tenant with BagNotFoundError` | pass |
| C17 | `run unit / ✓ GetSalesByBagUseCase > rejects a bag of another tenant with BagNotFoundError` | pass |
| C18 | `run unit / ✓ GetActiveClientBagUseCase > rejects a client of another tenant with ClientNotFoundError` | pass |
| C19 | `run unit / ✓ UpdateDeliveredBag > keeps is_delivered and delivered_at unchanged when the bag belongs to anothe` | pass |
| C20 | `run unit / ✓ CreateBagUseCase > rejects a client of another tenant with ClientNotFoundError` | pass |
| C21 | `run unit / ✓ CreateBagUseCase > creates no bag when the client belongs to another tenant` | pass |
| C22 | `run unit / ✓ InsertSalesUseCase > rejects a product of another tenant with ProductNotFoundError` | pass |
| C23 | `run unit / ✓ InsertSalesUseCase > persists nothing and keeps every product unchanged when a product belongs to` | pass |
| C24 | `run unit / ✓ InsertSalesUseCase > rejects a client of another tenant and persists no sale` | pass |
| C25 | `run unit / ✓ InsertSalesUseCase > rejects a bag of another tenant and persists no sale` | pass |
| C26 | `run unit / ✓ InsertProductsInBagUseCase > rejects a product of another tenant with ProductNotFoundError` | pass |
| C27 | `run unit / ✓ InsertProductsInBagUseCase > rejects a client of another tenant with ClientNotFoundError` | pass |
| C28 | `run unit / ✓ InsertProductsInBagUseCase > creates no bag product when client or product belongs to another ten` | pass |
| C29 | `run unit / ✓ InsertSalesUseCase > starts sale_id at 1 for a tenant with no sales` | pass |
| C30 | `run unit / ✓ InsertSalesUseCase > increments sale_id from the highest sale of the same tenant` | pass |
| C31 | `run unit / ✓ RegisterClientUseCase > allows the same email in another tenant` | pass |
| C32 | `run unit / ✓ RegisterClientUseCase > rejects a duplicated email in the same tenant` | pass |
| C33 | `run unit / ✓ ensureAuthenticated > responds 401 when the token has no sub` | pass |
| C34 | `run unit / ✓ GetAllClientsUseCase > returns an empty list for a new tenant` | pass |
| C35 | `run unit / ✓ GetProductsUseCase > returns an empty list for a new tenant` | pass |
| C36 | `run unit / ✓ GetBagsUseCase > returns an empty list for a new tenant` | pass |
| C37 | `run unit / ✓ api contract routes > registers every route of the api contract` | pass |
| Build | `npm run build` | pass |
| Build | `npx tsc --noEmit` | pass |
| Build | `npx eslint src --ext .ts` | pass |

## Output

`Run unit` - exit 0

```
   Start at  11:56:33
   Duration  1.44s (transform 692ms, setup 0ms, collect 2.01s, tests 243ms, environment 4ms, prepare 1.47s)

stderr | src/http/test/error-handler.spec.ts > errorHandler > responds 500 when the route throws an unexpected error
Error: unexpected failure
    at Object.<anonymous> (/home/milton/projeto-brecho/src/http/test/error-handler.spec.ts:14:13)
    at preHandlerCallbackInner (/home/milton/projeto-brecho/node_modules/fastify/lib/handleRequest.js:161:24)
    at preHandlerCallback (/home/milton/projeto-brecho/node_modules/fastify/lib/handleRequest.js:129:5)
    at validationCompleted (/home/milton/projeto-brecho/node_modules/fastify/lib/handleRequest.js:119:5)
    at preValidationCallback (/home/milton/projeto-brecho/node_modules/fastify/lib/handleRequest.js:96:5)
    at handler (/home/milton/projeto-brecho/node_modules/fastify/lib/handleRequest.js:73:7)
    at Object.handleRequest (/home/milton/projeto-brecho/node_modules/fastify/lib/handleRequest.js:29:5)
    at runPreParsing (/home/milton/projeto-brecho/node_modules/fastify/lib/route.js:571:19)
    at Object.routeHandler [as handler] (/home/milton/projeto-brecho/node_modules/fastify/lib/route.js:491:7)
    at Router.callHandler (/home/milton/projeto-brecho/node_modules/find-my-way/index.js:562:14)
```
