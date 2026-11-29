# backend-stabilization proofs

**HEAD**: 20c35d5
**Tree**: clean
**Shell**: /bin/sh
**Result**: 35 pass, 0 fail

| Check | Proof | Result |
| --- | --- | --- |
| C1 | `run unit / ✓ errorHandler > responds 500 when the route throws an unexpected error` | pass |
| C2 | `run unit / ✓ InsertProductsInBagUseCase > rejects when the client has no active bag` | pass |
| C3 | `run unit / ✓ InsertProductsInBagUseCase > creates no bag product when the client has no active bag` | pass |
| C4 | `run unit / ✓ InsertSalesUseCase > rejects the sale when a product is already sold` | pass |
| C5 | `run unit / ✓ InsertSalesUseCase > persists no sale row when a product is already sold` | pass |
| C6 | `run unit / ✓ InsertSalesUseCase > persists every row in a single transaction call` | pass |
| C7 | `run unit / ✓ InsertSalesUseCase > decreases stock by one unit for a multiple stock product` | pass |
| C8 | `run unit / ✓ InsertSalesUseCase > marks a multiple stock product as sold when stock reaches zero` | pass |
| C9 | `run unit / ✓ InsertSalesUseCase > rejects the sale when stock is insufficient` | pass |
| C10 | `run unit / ✓ InsertSalesUseCase > never produces a negative stock` | pass |
| C11 | `run unit / ✓ UpdateProductUseCase > updates every field of a product without sales` | pass |
| C12 | `run unit / ✓ UpdateProductUseCase > rejects a price change on a sold product` | pass |
| C13 | `run unit / ✓ UpdateProductUseCase > updates the description of a sold product` | pass |
| C14 | `run unit / ✓ DeleteProductUseCase > sets deleted_at when the product is deleted` | pass |
| C15 | `run unit / ✓ GetProductsUseCase > omits deleted products from the listing` | pass |
| C16 | `run unit / ✓ DeleteProductUseCase > keeps the bag total unchanged after the product is deleted` | pass |
| C17 | `run unit / ✓ UpdateProductUseCase > rejects update and delete of a missing product` | pass |
| C18 | `run unit / ✓ UpdateClientUseCase > updates name instagram_name and email` | pass |
| C19 | `run unit / ✓ DeleteClientUseCase > sets deleted_at when the client has no active bag` | pass |
| C20 | `run unit / ✓ DeleteClientUseCase > rejects deleting a client with an active bag` | pass |
| C21 | `run unit / ✓ DeleteClientUseCase > omits deleted clients from the listing` | pass |
| C22 | `run unit / ✓ UpdateClientUseCase > rejects update and delete of a missing client` | pass |
| C25 | `run unit / ✓ InsertProductsInBagUseCase > rejects when a product in the list does not exist` | pass |
| C26 | `run unit / ✓ InsertProductsInBagUseCase > creates no bag product when a product in the list is not sold` | pass |
| C27 | `run unit / ✓ InsertProductsInBagUseCase > persists every product in a single call` | pass |
| C28 | `run unit / ✓ InsertSalesUseCase > rejects an empty product list` | pass |
| C29 | `run unit / ✓ InsertProductsInBagUseCase > rejects an empty product list` | pass |
| C30 | `run unit / ✓ UpdateProductUseCase > clears is_sold when a sold out multiple product is restocked` | pass |
| C31 | `run unit / ✓ UpdateProductUseCase > rejects a negative stock` | pass |
| C32 | `run unit / ✓ GetProductDetailsUseCase > rejects a missing or deleted product` | pass |
| C33 | `run unit / ✓ CreateProductUseCase > rejects a negative stock on creation` | pass |
| C23 | `run unit / ✓ GetProductsUseCase > filters products by description ignoring case` | pass |
| C24 | `run unit / ✓ GetProductsUseCase > returns an empty list when search matches nothing` | pass |
| Build | `npm run build` | pass |
| Build | `npx eslint src --ext .ts` | pass |

## Output

`Run unit` - exit 0

```
   Start at  23:00:24
   Duration  878ms (transform 422ms, setup 0ms, collect 1.05s, tests 111ms, environment 3ms, prepare 824ms)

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
