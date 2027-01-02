import axios from 'axios'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import z from 'zod'

import { dbConnection } from '../src/database'
import { Server } from '../src/network'
import { userDto } from '../src/schemas'

const BASE_URL = `http://localhost:${process.env.PORT || 1996}`
const baseResponseDto = z.object({
  error: z.boolean(),
  message: z.string()
})

type BaseResponseDTO = z.infer<typeof baseResponseDto>

const NOT_FOUND = 'The requested user does not exists'
const INTERNAL_SERVER_ERROR = 'Something went wrong'
const userData = {
  lastName: 'Lzq',
  name: 'Anthony'
}

const mockDatabaseError = async () => {
  const client = await dbConnection().connect()

  return vi
    .spyOn(client.user, 'create')
    .mockRejectedValueOnce(new Error('The database is not available'))
}

describe('Simba.js tests', () => {
  beforeAll(async () => {
    await Server.start()
  })

  describe('API endpoints tests', () => {
    let userID = ''

    describe('API: GET /', () => {
      it('Should return 200 with a successful operation', async () => {
        const result = await axios.get<BaseResponseDTO>(BASE_URL)

        expect(result.status).toBe(200)
        expect(result.data.error).toBe(false)
        expect(baseResponseDto.parse(result.data).error).toBe(false)
      })
    })

    describe('API: POST /api/users', () => {
      const storeUserResponse = z.object({
        error: z.boolean(),
        message: userDto
      })

      type StoreUserDTO = z.infer<typeof storeUserResponse>

      it('Should create a user successfully', async () => {
        const result = await axios.post<StoreUserDTO>(`${BASE_URL}/api/users`, {
          args: {
            lastName: 'Lzq',
            name: 'Anthony'
          }
        })

        userID = result.data.message.id ?? userID
        expect(userID).toBeTruthy()
        expect(result.status).toBe(201)
        expect(result.data.error).toBe(false)
        expect(storeUserResponse.parse(result.data).error).toBe(false)
      })
    })

    describe('API: GET /api/user/:id', () => {
      const getOneUserResponse = z.object({
        error: z.boolean(),
        message: userDto
      })

      type GetOneUserDTO = z.infer<typeof getOneUserResponse>

      it('Should return a user', async () => {
        const result = await axios.get<GetOneUserDTO>(
          `${BASE_URL}/api/user/${userID}`
        )

        expect(result.status).toBe(200)
        expect(result.data.error).toBe(false)
        expect(getOneUserResponse.parse(result.data).error).toBe(false)
      })
    })

    describe('API: PATCH /api/user/:id', () => {
      const updateUserResponse = z.object({
        error: z.boolean(),
        message: userDto
      })

      type UpdateUserDTO = z.infer<typeof updateUserResponse>

      it('Should update a user successfully', async () => {
        const result = await axios.patch<UpdateUserDTO>(
          `${BASE_URL}/api/user/${userID}`,
          {
            args: {
              lastName: 'Luzquiños',
              name: 'Anthony'
            }
          }
        )

        expect(result.status).toBe(200)
        expect(result.data.error).toBe(false)
        expect(updateUserResponse.parse(result.data).error).toBe(false)
      })
    })

    describe('API: DELETE /api/user/:id', () => {
      it('Should delete the created user', async () => {
        const result = await axios.delete<BaseResponseDTO>(
          `${BASE_URL}/api/user/${userID}`
        )

        expect(result.status).toBe(200)
        expect(result.data.error).toBe(false)
        expect(baseResponseDto.parse(result.data).error).toBe(false)
      })
    })

    // The user was deleted by the previous test
    describe('API: user that does not exist', () => {
      it.each(['GET', 'PATCH', 'DELETE'])('Should return 404: %s', async method => {
        const result = await axios.request<BaseResponseDTO>({
          method,
          url: `${BASE_URL}/api/user/${userID}`,
          data: method === 'PATCH' ? { args: userData } : undefined,
          validateStatus: () => true
        })

        expect(result.status).toBe(404)
        expect(result.data).toEqual({ error: true, message: NOT_FOUND })
      })
    })

    describe('API: database error', () => {
      it('Should return 500', async () => {
        const create = await mockDatabaseError()
        const result = await axios.post<BaseResponseDTO>(
          `${BASE_URL}/api/users`,
          { args: userData },
          { validateStatus: () => true }
        )

        expect(create).toHaveBeenCalledOnce()
        expect(result.status).toBe(500)
        expect(result.data).toEqual({
          error: true,
          message: INTERNAL_SERVER_ERROR
        })
      })
    })

    describe('API: invalid request', () => {
      it('Should return 422', async () => {
        const result = await axios.post<BaseResponseDTO>(
          `${BASE_URL}/api/users`,
          { args: {} },
          { validateStatus: () => true }
        )

        expect(result.status).toBe(422)
        expect(result.data.error).toBe(true)
        expect(baseResponseDto.safeParse(result.data).success).toBe(true)
      })
    })

    describe('API: malformed JSON', () => {
      it('Should return 400', async () => {
        const result = await axios.post(
          `${BASE_URL}/api/users`,
          '{',
          {
            headers: { 'Content-Type': 'application/json' },
            // Otherwise axios turns the text into a valid JSON
            transformRequest: data => data,
            validateStatus: () => true
          }
        )

        expect(result.status).toBe(400)
        expect(result.data.error).toBe(true)
        expect(baseResponseDto.safeParse(result.data).success).toBe(true)
      })
    })
  })

  afterAll(async () => {
    await Server.stop()
  })
})
