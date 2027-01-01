const { mkdtemp, readdir, rm } = require('node:fs/promises')
const { tmpdir } = require('node:os')
const { join } = require('node:path')

const api = require('../../lib/src/functions/api')
const { buildEntityContext } = require('../../lib/src/utils/entity')

const CASES = ['express', 'fastify', 'hono'].flatMap(framework =>
  ['mongo', 'postgres'].flatMap(database =>
    [false, true].map(graphql => ({ framework, database, graphql }))
  )
)

const emptyDirectories = async directory => {
  const entries = await readdir(directory, { withFileTypes: true })

  if (entries.length === 0) return [directory]

  const nested = await Promise.all(
    entries
      .filter(entry => entry.isDirectory())
      .map(({ name }) => emptyDirectories(join(directory, name)))
  )

  return nested.flat()
}

describe('generated directories', () => {
  let dir

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'simba-api-'))
  })

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true })
  })

  // git does not store them, so a clone would differ from the project
  it.each(CASES)(
    'are never empty: $framework, $database, graphql=$graphql',
    async ({ framework, database, graphql }) => {
      await api({
        projectName: dir,
        email: 'test@example.com',
        fastify: framework === 'fastify',
        hono: framework === 'hono',
        graphql,
        database,
        entityContext: buildEntityContext('User')
      })

      expect(await emptyDirectories(dir)).toEqual([])
    }
  )
})
