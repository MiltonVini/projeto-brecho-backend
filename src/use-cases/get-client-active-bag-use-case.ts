import { IBagRepository } from '@/repositories/i-bag-repository'

interface GetActiveClientBagUseCaseRequest {
  client_id: string
  user_id: string
}

export class GetActiveClientBagUseCase {
  constructor(private bagsRepository: IBagRepository) {
    this.bagsRepository = bagsRepository
  }

  async execute(data: GetActiveClientBagUseCaseRequest) {
    const bag = await this.bagsRepository.findActiveBagByClientId(
      data.client_id,
      data.user_id,
    )

    return bag
  }
}
