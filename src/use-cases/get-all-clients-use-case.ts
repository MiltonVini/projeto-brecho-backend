import { IClientRepository } from '@/repositories/i-client-repository'

interface GetAllClientsUseCaseRequest {
  user_id: string
}

export class GetAllClientsUseCase {
  constructor(private clientsReposiotry: IClientRepository) {
    this.clientsReposiotry = clientsReposiotry
  }

  async execute(data: GetAllClientsUseCaseRequest) {
    const clients = await this.clientsReposiotry.findAll(data.user_id)

    return clients
  }
}
