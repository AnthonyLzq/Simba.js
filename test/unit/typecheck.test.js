const { readFileSync } = require('node:fs')
const { join } = require('node:path')

const { renderTemplate } = require('../../lib/src/utils/renderTemplate')

const ROOT = join(__dirname, '../..')
const read = path => readFileSync(join(ROOT, path), 'utf8')

// tsx and Vitest remove the types without checking them
describe('type checks of the generated projects', () => {
  it('has a script that checks the source code and the tests', () => {
    expect(read('lib/templates/config/package.json.ejs')).toContain(
      '"typecheck": "tsc -p tsconfig.base.json --rootDir . --noEmit"'
    )

    const { include } = JSON.parse(
      renderTemplate('config/tsconfig.base.json.ejs', { graphQL: false })
    )

    expect(include).toEqual(['src', 'test'])
  })

  it.each(['yarn', 'npm run', 'pnpm run'])(
    'checks the types before running the tests in CI: %s',
    runCmd => {
      const workflow = renderTemplate('config/ghat/test.yml.ejs', {
        projectName: 'app',
        installCmd: 'install',
        pnpmSetup: '',
        runCmd
      })
      const typecheck = workflow.indexOf(`run: ${runCmd} typecheck\n`)

      expect(typecheck).toBeGreaterThan(-1)
      expect(typecheck).toBeLessThan(workflow.indexOf(`run: ${runCmd} test:ci`))
    }
  )

  it('checks the types of every example in CI', () => {
    const steps = read('.github/workflows/lint-test.yml').match(
      /run: npm run typecheck:examples\n/g
    )

    // One for the SQL examples and one for the MongoDB ones
    expect(steps).toHaveLength(2)
  })
})
