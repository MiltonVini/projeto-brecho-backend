export class ProductAlreadySoldError extends Error {
  constructor(message = 'Product already sold.') {
    super(message)
  }
}
