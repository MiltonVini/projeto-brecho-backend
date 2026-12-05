import { IBagRepository } from '@/repositories/i-bag-repository'
import { IClientRepository } from '@/repositories/i-client-repository'
import { ClientAreadyHaveActiveBag } from './errors/client-already-have-active-bag-error'
import { ClientNotFoundError } from './errors/client-not-found-error'

interface BagUseCaseRequest {
  client_id: string
  user_id: string
}

export class CreateBagUseCase {
  constructor(
    private bagRepository: IBagRepository,
    private clientRepository: IClientRepository,
  ) {
    this.bagRepository = bagRepository
    this.clientRepository = clientRepository
  }

  async execute(data: BagUseCaseRequest) {
    const client = await this.clientRepository.findById(
      data.client_id,
      data.user_id,
    )

    if (!client || client.deleted_at) {
      throw new ClientNotFoundError()
    }

    const doesClientAlreadyHaveActiveBag =
      await this.bagRepository.findActiveBagByClientId(
        data.client_id,
        data.user_id,
      )

    if (doesClientAlreadyHaveActiveBag) {
      throw new ClientAreadyHaveActiveBag()
    }

    await this.bagRepository.create({
      client_id: data.client_id,
      user_id: data.user_id,
    })
  }
}
