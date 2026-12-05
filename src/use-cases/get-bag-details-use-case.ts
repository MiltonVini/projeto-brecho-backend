import { IBagRepository } from '@/repositories/i-bag-repository'
import { BagNotFoundError } from './errors/bag-not-found-error'

interface GetBagDetailsUseCaseRequest {
  id: string
  user_id: string
}

export class GetBagDetailsUseCase {
  constructor(private bagsRepository: IBagRepository) {
    this.bagsRepository = bagsRepository
  }

  async execute(data: GetBagDetailsUseCaseRequest) {
    const bag = await this.bagsRepository.findById(data.id, data.user_id)

    if (!bag) {
      throw new BagNotFoundError()
    }

    return bag
  }
}
