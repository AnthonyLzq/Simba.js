const { buildEntityContext } = require('../../lib/src/utils/entity')
const { renderTemplate } = require('../../lib/src/utils/renderTemplate')
const { buildDependencies } = require('../../lib/src/utils/dependencies')

const CASES = ['express', 'fastify', 'hono'].flatMap(framework =>
  [true, false].flatMap(dbIsSQL =>
    ['models', 'resolvers'].map(folder => ({ framework, dbIsSQL, folder }))
  )
)

describe('GraphQL templates', () => {
  // tsx does not emit decorator metadata, so type-graphql can not infer types
  it.each(CASES)(
    'declares every type explicitly: $framework $folder, SQL=$dbIsSQL',
    ({ framework, dbIsSQL, folder }) => {
      const content = renderTemplate(
        `api/${framework}/network/${folder}/entity.ts.ejs`,
        { graphQL: true, dbIsSQL, ...buildEntityContext('Product') }
      )
      const decorators = content.match(/@(Field|Arg)\([^\n]*/g)

      expect(decorators.length).toBeGreaterThan(0)
      for (const decorator of decorators)
        expect(decorator).toMatch(/^@(Field\(|Arg\('\w+', )\(\) => \w+/)
    }
  )

  it('compiles the tests and the server with the same tool', () => {
    const { devDependencies } = buildDependencies({
      framework: 'express',
      database: 'mongo',
      graphql: true
    })

    expect(devDependencies).not.toHaveProperty('unplugin-swc')
    expect(renderTemplate('config/vitest.config.ts.ejs')).not.toContain('swc')
    expect(
      renderTemplate('config/tsconfig.base.json.ejs', { graphQL: true })
    ).not.toContain('emitDecoratorMetadata')
  })
})
