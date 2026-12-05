export class ClientHasActiveBagError extends Error {
  constructor() {
    super('Cannot delete a client with an active bag.')
  }
}
