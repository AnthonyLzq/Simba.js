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
type ErrorsDTO = { errors?: { message: string }[] }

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

    describe('API: storeUser mutation', () => {
      const storeUserResponse = z.object({
        data: z.object({
          user: userDto
        })
      })

      type StoreUserDTO = z.infer<typeof storeUserResponse>

      it('Should create a user successfully', async () => {
        const result = await axios.post<StoreUserDTO>(`${BASE_URL}/graphql`, {
          query: `mutation store($user: UserInput!) {
            user: store(user: $user) {
              id
              lastName
              name
              createdAt
              updatedAt
            }
          }`,
          variables: {
            user: {
              lastName: 'Lzq',
              name: 'Anthony'
            }
          }
        })

        userID = result.data.data.user.id ?? userID
        expect(userID).toBeTruthy()
        expect(result.status).toBe(200)
        expect(storeUserResponse.safeParse(result.data).success).toBe(true)
      })
    })

    describe('API: getUser query', () => {
      const getUserResponse = z.object({
        data: z.object({
          user: userDto
        })
      })

      type GetOneUserDTO = z.infer<typeof getUserResponse>

      it('Should return a user', async () => {
        const result = await axios.post<GetOneUserDTO>(`${BASE_URL}/graphql`, {
          query: `query getById($id: String!) {
            user: getById(id: $id) {
              id
              lastName
              name
              createdAt
              updatedAt
            }
          }`,
          variables: {
            id: userID
          }
        })

        expect(result.status).toBe(200)
        expect(getUserResponse.safeParse(result.data).success).toBe(true)
      })
    })

    describe('API: updateUser mutation', () => {
      const updateUserResponse = z.object({
        data: z.object({
          user: userDto
        })
      })

      type UpdateUserDTO = z.infer<typeof updateUserResponse>

      it('Should update a user successfully', async () => {
        const result = await axios.post<UpdateUserDTO>(`${BASE_URL}/graphql`, {
          query: `mutation update($id: String!, $user: UserInput!) {
            user: update(id: $id, user: $user) {
              id
              lastName
              name
              createdAt
              updatedAt
            }
          }`,
          variables: {
            id: userID,
            user: {
              lastName: 'Luzquiños',
              name: 'Anthony'
            }
          }
        })

        expect(result.status).toBe(200)
        expect(updateUserResponse.safeParse(result.data).success).toBe(true)
      })
    })

    describe('API: deleteUser mutation', () => {
      const deleteUserResponse = z.object({
        data: z.object({
          result: z.string()
        })
      })

      type DeleteUserDTO = z.infer<typeof deleteUserResponse>

      it('Should delete the created user', async () => {
        const result = await axios.post<DeleteUserDTO>(`${BASE_URL}/graphql`, {
          query: `mutation deleteById($id: String!) {
            result: deleteById(id: $id)
          }`,
          variables: {
            id: userID
          }
        })

        expect(result.status).toBe(200)
        expect(deleteUserResponse.safeParse(result.data).success).toBe(true)
      })
    })

    // The user was deleted by the previous test
    describe('API: user that does not exist', () => {
      it.each([
        ['getById', 'query q($id: String!) { getById(id: $id) { id } }'],
        [
          'update',
          'mutation m($id: String!, $user: UserInput!) { update(id: $id, user: $user) { id } }'
        ],
        ['deleteById', 'mutation m($id: String!) { deleteById(id: $id) }']
      ])('Should return a not found error: %s', async (operation, query) => {
        const { data } = await axios.post<ErrorsDTO>(`${BASE_URL}/graphql`, {
          query,
          variables: {
            id: userID,
            ...(operation === 'update' && { user: userData })
          }
        })

        expect(data.errors?.[0].message).toBe(NOT_FOUND)
      })
    })

    describe('API: database error', () => {
      it('Should not hide the error', async () => {
        const create = await mockDatabaseError()
        const { data } = await axios.post<ErrorsDTO>(`${BASE_URL}/graphql`, {
          query:
            'mutation m($user: UserInput!) { store(user: $user) { id } }',
          variables: { user: userData }
        })

        expect(create).toHaveBeenCalledOnce()
        expect(data.errors?.[0].message).toBe(INTERNAL_SERVER_ERROR)
      })
    })

    describe('API: malformed JSON', () => {
      it('Should return 400', async () => {
        const result = await axios.post(
          `${BASE_URL}/graphql`,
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
