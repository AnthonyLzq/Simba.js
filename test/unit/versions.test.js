const { readFileSync } = require('node:fs')
const { dirname, join, relative } = require('node:path')

const { buildDependencies } = require('../../lib/src/utils/dependencies')
const versions = require('../../lib/src/versions/package.json')
const mongoVersions = require('../../lib/src/versions/mongo/package.json')

const ROOT = join(__dirname, '../..')
const MANIFESTS = {
  versions: require.resolve('../../lib/src/versions/package.json'),
  mongoVersions: require.resolve('../../lib/src/versions/mongo/package.json')
}

const installedWith = databases => {
  const stacks = ['express', 'fastify', 'hono'].flatMap(framework =>
    databases.flatMap(database =>
      [false, true].map(graphql =>
        buildDependencies({ framework, database, graphql })
      )
    )
  )

  return Object.assign(
    {},
    ...stacks.flatMap(stack => [stack.dependencies, stack.devDependencies])
  )
}

describe('versions of the generated projects', () => {
  it('installs every package of the manifest, with its range', () => {
    const installed = installedWith([
      'postgres',
      'mysql',
      'mariadb',
      'sqlite',
      'sqlServer'
    ])

    expect(installed).toEqual({
      ...versions.dependencies,
      prisma: versions.dependencies['@prisma/client']
    })
  })

  it('installs every package of the MongoDB manifest, with its range', () => {
    expect(installedWith(['mongo'])).toMatchObject({
      ...mongoVersions.dependencies,
      prisma: mongoVersions.dependencies['@prisma/client']
    })
  })

  it('uses a single version for all the Prisma packages', () => {
    const ranges = Object.entries(versions.dependencies)
      .filter(([name]) => name.startsWith('@prisma/'))
      .map(([, range]) => range)

    expect(ranges.length).toBeGreaterThan(1)
    expect(new Set(ranges).size).toBe(1)
  })

  // GitHub can dismiss alerts of development dependencies without a notice
  it.each(Object.entries(MANIFESTS))(
    'does not declare development dependencies: %s',
    (_, manifest) => {
      expect(require(manifest)).not.toHaveProperty('devDependencies')
    }
  )

  // Dependabot can only group the updates when it knows the current versions
  it.each(Object.entries(MANIFESTS))(
    'has an updated lockfile: %s',
    (_, manifest) => {
      const { dependencies } = require(manifest)
      const { packages } = require(join(dirname(manifest), 'package-lock.json'))

      expect(packages['']).toMatchObject({ dependencies })
    }
  )

  it.each(Object.entries(MANIFESTS))(
    'is watched by Dependabot: %s',
    (_, manifest) => {
      const config = readFileSync(join(ROOT, '.github/dependabot.yml'), 'utf8')

      expect(config).toContain(
        `directory: /${relative(ROOT, dirname(manifest))}\n`
      )
    }
  )
})
