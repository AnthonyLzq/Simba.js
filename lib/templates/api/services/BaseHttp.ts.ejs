import { type Debugger } from 'debug'
import httpErrors, {
  HttpErrorConstructor,
  NamedConstructors
} from 'http-errors'

import { Log } from 'utils'
import { GE } from './utils'

type FilterNumberKeys<T> = {
  [K in keyof T]: T[K] extends HttpErrorConstructor<infer N>
    ? N extends number
      ? K
      : never
    : never
}[keyof T]

type ErrorCodes = FilterNumberKeys<NamedConstructors>

class BaseHttpService implements Log {
  #debug: Debugger

  constructor(debug: Debugger) {
    this.#debug = debug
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
    this.#debug(
      `Service invoked -> ${
        this.constructor.name
      } ~ ${method} ~ value: ${value} ~ content: ${JSON.stringify(content)}`
    )
  }

  errorHandling(
    error: unknown,
    {
      message,
      code
    }:
      | {
          message?: string
          code?: never
        }
      | {
          message?: never
          code: ErrorCodes
        } = {
      message: GE.INTERNAL_SERVER_ERROR
    }
  ): never {
    // It already has its status, like a 404 thrown inside of a try block
    if (httpErrors.isHttpError(error)) throw error

    this.log({
      method: this.errorHandling.name,
      value: 'error',
      content: error
    })
    const errorMessage = message ?? (error as { message: string }).message

    if (code) throw new httpErrors[code](errorMessage)

    throw new httpErrors.InternalServerError(errorMessage)
  }
}

export { BaseHttpService }
