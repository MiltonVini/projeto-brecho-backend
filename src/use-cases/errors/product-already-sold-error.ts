export class ProductAlreadySoldError extends Error {
  constructor() {
    super('Product already sold.')
  }
}
