const { mkdtemp, readFile, rm } = require('node:fs/promises')
const { existsSync } = require('node:fs')
const { join } = require('node:path')
const { tmpdir } = require('node:os')

const { buildDependencies } = require('../../lib/src/utils/dependencies')
const packageJson = require('../../lib/src/functions/packageJson')
const pnpmWorkspace = require('../../lib/src/functions/pnpmWorkspace')

const FRAMEWORKS = ['express', 'fastify', 'hono']
const DATABASES = [
  'mongo',
  'postgres',
  'mysql',
  'mariadb',
  'sqlite',
  'sqlServer'
]
const STACKS = FRAMEWORKS.flatMap(framework =>
  DATABASES.flatMap(database =>
    [false, true].map(graphql => ({ framework, database, graphql }))
  )
)

describe('buildDependencies', () => {
  it.each(STACKS)(
    'gives every package an explicit version: $framework, $database, graphql=$graphql',
    stack => {
      const { dependencies, devDependencies } = buildDependencies(stack)
      const ranges = Object.entries({ ...dependencies, ...devDependencies })

      expect(ranges.length).toBeGreaterThan(0)
      for (const [, range] of ranges) expect(range).toMatch(/^\^?\d+\.\d+\.\d+/)
    }
  )

  it('only installs the chosen framework', () => {
    const express = buildDependencies({
      framework: 'express',
      database: 'mongo',
      graphql: false
    }).dependencies
    const hono = buildDependencies({
      framework: 'hono',
      database: 'mongo',
      graphql: false
    }).dependencies

    expect(express).toHaveProperty('express')
    expect(express).not.toHaveProperty('hono')
    expect(hono).toHaveProperty('hono')
    expect(hono).not.toHaveProperty('express')
  })

  it('keeps graphql on the major supported by type-graphql', () => {
    const { dependencies } = buildDependencies({
      framework: 'express',
      database: 'mongo',
      graphql: true
    })

    expect(dependencies.graphql).toMatch(/^\^16\./)
    expect(dependencies).toHaveProperty('type-graphql')
  })

  it('does not install GraphQL packages in REST projects', () => {
    const { dependencies, devDependencies } = buildDependencies({
      framework: 'fastify',
      database: 'mongo',
      graphql: false
    })

    expect(dependencies).not.toHaveProperty('graphql')
    expect(dependencies).not.toHaveProperty('@as-integrations/fastify')
    expect(devDependencies).not.toHaveProperty('@swc/core')
  })

  it('rejects an unknown database', () => {
    expect(() =>
      buildDependencies({
        framework: 'express',
        database: 'oracle',
        graphql: false
      })
    ).toThrow('Database not supported')
  })
})

describe('generated dependency files', () => {
  let dir

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'simba-deps-'))
  })

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true })
  })

  it('writes the versions into a valid package.json', async () => {
    const stack = { framework: 'hono', database: 'postgres', graphql: true }
    const expected = buildDependencies(stack)

    await packageJson({
      author: 'Test <test@example.com>',
      projectName: dir,
      projectDescription: 'A test',
      projectVersion: '0.1.0',
      license: 'mit',
      mainFile: 'src/index.ts',
      ...expected
    })

    const content = JSON.parse(
      await readFile(join(dir, 'package.json'), 'utf8')
    )

    expect(content.dependencies).toEqual(expected.dependencies)
    expect(content.devDependencies).toEqual(expected.devDependencies)
    expect(content.license).toBe('MIT')
  })

  it('approves the required build scripts for pnpm', async () => {
    await pnpmWorkspace({ projectName: dir, managerName: 'pnpm' })

    const content = await readFile(join(dir, 'pnpm-workspace.yaml'), 'utf8')

    expect(content).toContain('allowBuilds:')
    expect(content).toContain("'@prisma/client': true")
  })

  it.each(['npm', 'yarn'])(
    'does not write pnpm settings for %s',
    async managerName => {
      await pnpmWorkspace({ projectName: dir, managerName })

      expect(existsSync(join(dir, 'pnpm-workspace.yaml'))).toBe(false)
    }
  )
})
