import { FastifyInstance } from 'fastify'
import { registerClient } from './register-client-controller'
import { getClientController } from './get-client-controller'
import { getAllClientesController } from './get-all-clients-controller'
import { getClientActiveBagController } from './get-client-active-bag-controller'
import { updateClient } from './update-client-controller'
import { deleteClient } from './delete-client-controller'

export async function clientRoutes(app: FastifyInstance) {
  app.post('/clients', registerClient)
  app.get('/clients/:id', getClientController)
  app.get('/clients', getAllClientesController)
  app.get('/clients/:client_id/active-bag', getClientActiveBagController)
  app.put('/clients/:id', updateClient)
  app.delete('/clients/:id', deleteClient)
}
