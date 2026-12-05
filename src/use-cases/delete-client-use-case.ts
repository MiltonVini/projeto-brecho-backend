import { IClientRepository } from '@/repositories/i-client-repository'
import { IBagRepository } from '@/repositories/i-bag-repository'
import { ClientNotFoundError } from './errors/client-not-found-error'
import { ClientHasActiveBagError } from './errors/client-has-active-bag-error'

interface DeleteClientUseCaseRequest {
  id: string
  user_id: string
}

export class DeleteClientUseCase {
  constructor(
    private clientRepository: IClientRepository,
    private bagRepository: IBagRepository,
  ) {
    this.clientRepository = clientRepository
    this.bagRepository = bagRepository
  }

  async execute({ id, user_id }: DeleteClientUseCaseRequest): Promise<void> {
    const client = await this.clientRepository.findById(id, user_id)

    if (!client || client.deleted_at) {
      throw new ClientNotFoundError()
    }

    const activeBag = await this.bagRepository.findActiveBagByClientId(
      id,
      user_id,
    )

    if (activeBag) {
      throw new ClientHasActiveBagError()
    }

    await this.clientRepository.softDelete(id, user_id)
  }
}
