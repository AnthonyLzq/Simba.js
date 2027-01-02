const { readFileSync } = require('node:fs')
const { join } = require('node:path')

const { buildDependencies } = require('../../lib/src/utils/dependencies')
const { renderTemplate } = require('../../lib/src/utils/renderTemplate')

const STACKS = ['express', 'fastify', 'hono'].flatMap(framework =>
  ['mongo', 'postgres', 'sqlite'].flatMap(database =>
    [false, true].map(graphql => ({ framework, database, graphql }))
  )
)

// In production the variables are injected by the environment, so the server
// must not need dotenv nor read the .env file
describe('environment variables of the generated projects', () => {
  it.each(STACKS)(
    'only installs dotenv for development: $framework, $database, graphql=$graphql',
    stack => {
      const { dependencies, devDependencies } = buildDependencies(stack)

      expect(dependencies).not.toHaveProperty('dotenv')
      expect(devDependencies).toHaveProperty('dotenv')
    }
  )

  it('does not load the .env file from the source code', () => {
    expect(renderTemplate('config/index.ts.ejs')).not.toContain('dotenv')
  })

  it('only loads the .env file in the service script', () => {
    const content = readFileSync(
      join(__dirname, '../../lib/templates/config/package.json.ejs'),
      'utf8'
    )

    expect(content).toContain('"start": "tsx src/index.ts"')
    expect(content).toContain('tsx -r dotenv/config ./src/index"')
  })
})
