import { IBagRepository } from '@/repositories/i-bag-repository'
import { BagNotFoundError } from './errors/bag-not-found-error'

interface UpdateDeliveredBagRequest {
  id: string
  user_id: string
}

export class UpdateDeliveredBag {
  constructor(private bagRepository: IBagRepository) {
    this.bagRepository = bagRepository
  }

  async execute(data: UpdateDeliveredBagRequest) {
    // sacola de outra loja e tratada como inexistente, antes de qualquer escrita
    const bag = await this.bagRepository.findById(data.id, data.user_id)

    if (!bag) {
      throw new BagNotFoundError()
    }

    const updatedBag = await this.bagRepository.updateToDelivered(
      data.id,
      data.user_id,
    )

    return updatedBag
  }
}
