export type IBagProductCreateInput = {
  bag_id: string
  product_id: string
}

export interface IBagProductsRepository {
  createMany(data: IBagProductCreateInput[]): Promise<void>
}
