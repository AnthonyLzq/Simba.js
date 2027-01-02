import z from 'zod'

const id = z.string().regex(/^[\da-f]{24}$/i, 'Invalid id')

type Id = z.infer<typeof id>

const idSchema = z.object({ id })

type IdSchema = z.infer<typeof idSchema>

export { id, Id, idSchema, IdSchema }
