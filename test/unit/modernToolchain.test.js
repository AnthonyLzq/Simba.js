const { buildDependencies } = require('../../lib/src/utils/dependencies')
const { renderTemplate } = require('../../lib/src/utils/renderTemplate')

// Options that TypeScript 7 rejects
const REMOVED_OPTIONS = ['baseUrl', 'downlevelIteration', 'outFile']

describe('TypeScript 7 support', () => {
  it.each([true, false])('generates a valid tsconfig, graphQL=%s', graphQL => {
    const { compilerOptions } = JSON.parse(
      renderTemplate('config/tsconfig.base.json.ejs', { graphQL })
    )

    for (const option of REMOVED_OPTIONS)
      expect(compilerOptions).not.toHaveProperty(option)
    expect(compilerOptions.moduleResolution).toBe('bundler')
    expect(compilerOptions.paths).toEqual({ '*': ['./src/*'] })
    expect(compilerOptions.types).toEqual(['node'])
  })

  it('does not install packages limited to older TypeScript versions', () => {
    const { devDependencies } = buildDependencies({
      framework: 'express',
      database: 'mongo',
      graphql: false
    })

    expect(devDependencies.typescript).toMatch(/^\^7\./)
    expect(devDependencies).not.toHaveProperty('vite-tsconfig-paths')
  })
})

describe('id schema', () => {
  // A transform can not be encoded, so Fastify failed to serialize responses
  it('can be used to validate and to serialize SQL ids', () => {
    const content = renderTemplate('api/schemas/id.ts.ejs', { dbIsSQL: true })

    expect(content).toContain('const id = z.coerce.number()')
  })

  // Prisma fails with any other string, which would be answered as a 500
  it('only accepts the format of MongoDB ids', () => {
    const content = renderTemplate('api/schemas/id.ts.ejs', { dbIsSQL: false })

    expect(content).toContain(
      "const id = z.string().regex(/^[\\da-f]{24}$/i, 'Invalid id')"
    )
  })
})
