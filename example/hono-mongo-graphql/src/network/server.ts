import { serve, type ServerType } from '@hono/node-server'
import { OpenAPIHono } from '@hono/zod-openapi'
import { cors } from 'hono/cors'
import debug from 'debug'
import { ApolloServer, HeaderMap } from '@apollo/server'

import { dbConnection } from 'database'
import { parseJson } from 'network/utils'
import { applyRoutes } from './router'
import { buildSchemas } from './resolvers'
import type { Log } from 'utils'

const d = debug('App:Network:Server')
const PORT = process.env.PORT ? parseInt(process.env.PORT) : 1996

class Server implements Log {
  #app: OpenAPIHono
  #server: ServerType | undefined
  #connection: Awaited<ReturnType<typeof dbConnection>>
  #apolloServer: ApolloServer | undefined

  constructor() {
    this.#app = new OpenAPIHono()
    this.#connection = dbConnection(d)
  }

  async #config() {
    await this.#apolloConfig()
    this.#app.use('*', cors())
    this.#app.use('*', async (c, next) => {
      c.header('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE')
      c.header('Access-Control-Allow-Origin', '*')
      c.header('Access-Control-Allow-Headers', 'Authorization, Content-Type')
      c.header('x-powered-by', 'Simba.js')
      await next()
    })
    applyRoutes(this.#app)
  }

  async #apolloConfig() {
    this.#apolloServer = new ApolloServer({
      schema: await buildSchemas()
    })
    await this.#apolloServer.start()
    this.#app.post('/graphql', async c => {
      const body = await parseJson(c)
      const headers = new HeaderMap()

      for (const [key, value] of Object.entries(c.req.header())) {
        if (value !== undefined) headers.set(key, value)
      }

      const result =
        await this.#apolloServer!.executeHTTPGraphQLRequest({
          httpGraphQLRequest: {
            method: c.req.method,
            headers,
            body,
            search: new URL(c.req.url).search
          },
          context: async () => ({})
        })

      const resHeaders: Record<string, string> = {}

      for (const [key, value] of result.headers) {
        resHeaders[key] = value
      }

      return new Response(
        result.body.kind === 'complete' ? result.body.string : null,
        {
          status: result.status || 200,
          headers: resHeaders
        }
      )
    })
  }

  async start() {
    try {
      await this.#config()
      await this.#connection?.connect()
      this.#server = serve(
        {
          fetch: this.#app.fetch,
          port: PORT
        },
        () => {
          d(`HTTP server listening on port ${PORT}.`)
        }
      )
    } catch (e) {
      this.log({
        method: this.start.name,
        value: 'error',
        content: e
      })
    }
  }

  async stop() {
    try {
      await this.#connection?.disconnect()
      this.#server?.close()
      await this.#apolloServer?.stop()
      d('HTTP server stopped.')
    } catch (e) {
      this.log({
        method: this.stop.name,
        value: 'error',
        content: e
      })
    }
  }

  log({
    method,
    value,
    content
  }: {
    method: string
    value: string
    content: unknown
  }) {
    d(
      `Server invoked -> ${this.constructor.name} ~ ${method} ~ value: ${value} ~ content: ${content}`
    )
  }
}

const server = new Server()

export { server as Server }
