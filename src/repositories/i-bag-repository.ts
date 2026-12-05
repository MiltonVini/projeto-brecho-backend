import { Bags } from '@prisma/client'

export interface IBagCreateInput {
  client_id: string
  user_id: string
}

export interface IbagFindInput {
  user_id: string
  is_delivered?: boolean
}

export interface ClientOutput {
  id: string
  name: string
  instagram_name: string
}

export interface IFindAllBagsOutput {
  id: string
  created_at: Date
  is_delivered: boolean
  delivered_at: Date | null
  client: ClientOutput
}

export interface IBagsOutput {
  id: string
  created_at: Date
  is_delivered: boolean
  delivered_at: Date | null
  total_amount: number
}

export interface IBagRepository {
  create(data: IBagCreateInput): Promise<Bags>
  findActiveBagByClientId(
    clientId: string,
    user_id: string,
  ): Promise<Bags | null>

  findById(id: string, user_id: string): Promise<IBagsOutput | null>
  updateToDelivered(id: string, user_id: string): Promise<Bags>
  findAll(data: IbagFindInput): Promise<IFindAllBagsOutput[]>
}
