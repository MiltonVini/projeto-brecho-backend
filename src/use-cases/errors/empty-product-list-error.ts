export class EmptyProductListError extends Error {
  constructor() {
    super('Product list cannot be empty.')
  }
}
