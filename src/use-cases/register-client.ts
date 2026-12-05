import { IClientRepository } from '@/repositories/i-client-repository'
import { ClientAlreadyExists } from './errors/client-already-exists-error'

interface RegisterClientUseCaseRequest {
  name: string
  instagram_name: string
  email: string
  user_id: string
}

export class RegisterClientUseCase {
  constructor(private clientRepository: IClientRepository) {
    this.clientRepository = clientRepository
  }

  async execute(data: RegisterClientUseCaseRequest) {
    // e-mail unico por loja: a mesma pessoa pode ser cliente de outro brecho
    const clientAlreadyExists = await this.clientRepository.findClient(
      data.email,
      data.user_id,
    )

    if (clientAlreadyExists) {
      throw new ClientAlreadyExists()
    }

    await this.clientRepository.create({
      name: data.name,
      instagram_name: data.instagram_name,
      email: data.email,
      user_id: data.user_id,
    })
  }
}
