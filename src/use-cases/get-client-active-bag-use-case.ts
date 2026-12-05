import { IBagRepository } from '@/repositories/i-bag-repository'
import { IClientRepository } from '@/repositories/i-client-repository'
import { ClientNotFoundError } from './errors/client-not-found-error'

interface GetActiveClientBagUseCaseRequest {
  client_id: string
  user_id: string
}

export class GetActiveClientBagUseCase {
  constructor(
    private bagsRepository: IBagRepository,
    private clientRepository: IClientRepository,
  ) {
    this.bagsRepository = bagsRepository
    this.clientRepository = clientRepository
  }

  async execute(data: GetActiveClientBagUseCaseRequest) {
    const client = await this.clientRepository.findById(
      data.client_id,
      data.user_id,
    )

    if (!client || client.deleted_at) {
      throw new ClientNotFoundError()
    }

    const bag = await this.bagsRepository.findActiveBagByClientId(
      data.client_id,
      data.user_id,
    )

    return bag
  }
}
