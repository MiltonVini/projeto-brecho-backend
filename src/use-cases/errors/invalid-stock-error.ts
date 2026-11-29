export class InvalidStockError extends Error {
  constructor() {
    super('Stock cannot be negative.')
  }
}
