import { ISalesRepository } from '@/repositories/i-sales-repository'

interface GetSalesByBagUseCaseRequest {
  bag_id: string
  user_id: string
}

export class GetSalesByBagUseCase {
  constructor(private salesRepository: ISalesRepository) {
    this.salesRepository = salesRepository
  }

  async execute(data: GetSalesByBagUseCaseRequest) {
    const sales = await this.salesRepository.findSalesByBag(
      data.bag_id,
      data.user_id,
    )

    return sales
  }
}
