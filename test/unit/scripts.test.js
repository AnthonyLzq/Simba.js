const { scripts } = require('../../package.json')

const STACKS = ['express', 'fastify', 'hono'].flatMap(framework =>
  ['', ':mongo', ':graphql', ':mongo:graphql'].map(
    variant => `${framework}${variant}`
  )
)

describe('build scripts', () => {
  it.each(STACKS)('build:%s only cleans its own example', stack => {
    const script = scripts[`build:${stack}`]

    expect(script).toContain(`npm run rm:${stack} `)
    expect(script.endsWith(`npm run rm:git:${stack}`)).toBe(true)
    expect(script).toContain(`-N example/${stack.replaceAll(':', '-')} `)
    expect(script).toContain(' -H ')
  })
})
