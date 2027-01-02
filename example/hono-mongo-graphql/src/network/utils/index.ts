import type { Context } from 'hono'
import httpErrors from 'http-errors'
import { type ZodType, z } from 'zod'

// Hono throws a SyntaxError, which would be answered as a 500
const parseJson = async (c: Context) => {
  try {
    return await c.req.json()
  } catch {
    throw new httpErrors.BadRequest('The body is not a valid JSON')
  }
}

const jsonResponse = (schema: ZodType, description: string) => ({
  description,
  content: {
    'application/json': {
      schema: z.object({
        error: z.boolean(),
        message: schema
      })
    }
  }
})

const jsonBody = (schema: ZodType) => ({
  content: {
    'application/json': {
      schema
    }
  }
})

export { jsonResponse, jsonBody, parseJson }
