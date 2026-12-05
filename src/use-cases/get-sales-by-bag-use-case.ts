import { IBagRepository } from '@/repositories/i-bag-repository'
import { ISalesRepository } from '@/repositories/i-sales-repository'
import { BagNotFoundError } from './errors/bag-not-found-error'

interface GetSalesByBagUseCaseRequest {
  bag_id: string
  user_id: string
}

export class GetSalesByBagUseCase {
  constructor(
    private salesRepository: ISalesRepository,
    private bagRepository: IBagRepository,
  ) {
    this.salesRepository = salesRepository
    this.bagRepository = bagRepository
  }

  async execute(data: GetSalesByBagUseCaseRequest) {
    // sem a checagem, sacola de outra loja responderia lista vazia em vez de 404
    const bag = await this.bagRepository.findById(data.bag_id, data.user_id)

    if (!bag) {
      throw new BagNotFoundError()
    }

    const sales = await this.salesRepository.findSalesByBag(
      data.bag_id,
      data.user_id,
    )

    return sales
  }
}
