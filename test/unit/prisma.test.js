const { existsSync } = require('node:fs')
const { mkdtemp, readFile, rm } = require('node:fs/promises')
const { tmpdir } = require('node:os')
const { join } = require('node:path')

const database = require('../../lib/src/functions/api/database')
const { buildDependencies } = require('../../lib/src/utils/dependencies')
const { buildEntityContext } = require('../../lib/src/utils/entity')

const ADAPTERS = {
  postgres: ['@prisma/adapter-pg', 'PrismaPg'],
  mysql: ['@prisma/adapter-mariadb', 'PrismaMariaDb'],
  mariadb: ['@prisma/adapter-mariadb', 'PrismaMariaDb'],
  sqlite: ['@prisma/adapter-better-sqlite3', 'PrismaBetterSqlite3'],
  sqlServer: ['@prisma/adapter-mssql', 'PrismaMssql']
}

describe('Prisma', () => {
  let dir

  const read = file => readFile(join(dir, file), 'utf8')
  const generate = db =>
    database({
      database: db,
      projectName: dir,
      entityContext: buildEntityContext('User')
    })

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'simba-prisma-'))
  })

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true })
  })

  it.each(Object.entries(ADAPTERS))(
    'uses Prisma 7 with its driver adapter for %s',
    async (db, [adapter, className]) => {
      await generate(db)

      const { dependencies, devDependencies } = buildDependencies({
        framework: 'express',
        database: db,
        graphql: false
      })
      const connection = await read(`src/database/${db}/connection.ts`)
      const schema = await read('prisma/schema.prisma')

      expect(dependencies[adapter]).toMatch(/^\^7\./)
      expect(dependencies['@prisma/client']).toMatch(/^\^7\./)
      expect(devDependencies.prisma).toMatch(/^\^7\./)
      expect(connection).toContain(`import { ${className} } from '${adapter}'`)
      expect(connection).toContain('new PrismaClient({ adapter })')
      expect(schema).toContain(
        `output       = "../src/database/${db}/generated"`
      )
      expect(schema).not.toContain('url ')
      expect(await read('prisma.config.ts')).toContain('DATABASE_URL')
      expect(await read(`src/database/${db}/queries/user.ts`)).toContain(
        "from '../generated/client'"
      )
    }
  )

  // .env is ignored by git, and an unset secret is an empty value in CI
  it.each(['prisma.config.ts', 'src/database/sqlite/connection.ts'])(
    'falls back to the local sqlite file in %s',
    async file => {
      await generate('sqlite')

      expect(await read(file)).toContain(
        "process.env.DATABASE_URL || 'file:./dev.db'"
      )
    }
  )

  // Prisma 7 does not support MongoDB
  it('keeps Prisma 6 for mongo', async () => {
    await generate('mongo')

    const { dependencies, devDependencies } = buildDependencies({
      framework: 'express',
      database: 'mongo',
      graphql: false
    })

    expect(dependencies['@prisma/client']).toMatch(/^\^6\./)
    expect(devDependencies.prisma).toMatch(/^\^6\./)
    expect(await read('prisma/schema.prisma')).toContain('env("DATABASE_URL")')
    expect(await read('src/database/mongo/connection.ts')).toContain(
      "from '@prisma/client'"
    )
    expect(existsSync(join(dir, 'prisma.config.ts'))).toBe(false)
  })
})
