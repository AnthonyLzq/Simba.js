import type { FastifyError, FastifyInstance } from 'fastify'

import { response } from './response'
import { Home, User, Docs } from './routes'

const routers = [Home, User]
// It goes before any route, because they only use the handlers that exist when
// they are added
const applyErrorHandlers = (app: FastifyInstance) => {
  // Handling 404 error
  app.setNotFoundHandler((_request, reply) => {
    response({
      error: true,
      message: 'This route does not exists',
      reply,
      status: 404
    })
  })
  app.setErrorHandler<FastifyError>((error, _request, reply) => {
    response({
      error: true,
      message: error.message,
      reply,
      status: error.validation ? 422 : (error.statusCode ?? 500)
    })
  })
}

const applyRoutes = async (app: FastifyInstance) => {
  routers.forEach(router => {
    router(app)
  })
  await Docs(app)
}

export { applyErrorHandlers, applyRoutes }
