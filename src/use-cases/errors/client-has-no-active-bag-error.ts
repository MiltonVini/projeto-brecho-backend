export class ClientHasNoActiveBagError extends Error {
  constructor() {
    super('Client does not have an active bag.')
  }
}
