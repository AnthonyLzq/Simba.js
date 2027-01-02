const { spawnSync } = require('node:child_process')
const { existsSync, readFileSync } = require('node:fs')
const { chmod, mkdir, mkdtemp, rm, writeFile } = require('node:fs/promises')
const { tmpdir } = require('node:os')
const { delimiter, join } = require('node:path')

const BIN = join(__dirname, '..', '..', 'bin', 'index.js')

/**
 * Run the real CLI in a child process.
 * @param {string[]} args
 * @param {import('node:child_process').SpawnSyncOptions} [options]
 */
const runCli = (args, options = {}) =>
  spawnSync(process.execPath, [BIN, ...args], { encoding: 'utf8', ...options })

describe('CLI startup', () => {
  it('prints the help and exits successfully on the current Node version', () => {
    const { status, stdout, stderr } = runCli(['-h'])

    expect(stderr).toBe('')
    expect(status).toBe(0)
    expect(stdout).toContain('Simba.js, the easiest way to create your')
    expect(stdout).toContain('--projectName')
  })
})

describe('CLI options', () => {
  let dir
  let env

  /** Replace a command with a script, so nothing is really installed. */
  const stub = async (name, exitCode = 0) => {
    const file = join(dir, 'stubs', name)

    await writeFile(file, `#!/bin/sh\nexit ${exitCode}\n`)
    await chmod(file, 0o755)
  }

  const generate = (...args) =>
    runCli(
      [
        ...['-N', 'app', '-D', 'A test', '-a', 'Test'],
        ...['-e', 'test@example.com', '-m', 'npm', ...args]
      ],
      { cwd: dir, env }
    )

  const read = file => readFileSync(join(dir, 'app', file), 'utf8')

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'simba-cli-'))
    await mkdir(join(dir, 'stubs'))
    await stub('npm')
    await stub('npx')

    const { NODE_ENV: _, ...parentEnv } = process.env
    env = {
      ...parentEnv,
      PATH: `${join(dir, 'stubs')}${delimiter}${process.env.PATH}`
    }
  })

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true })
  })

  it('uses the license year that was provided', () => {
    expect(generate('-l', 'mit', '-y', '2001').status).toBe(0)
    expect(read('LICENSE')).toContain('Copyright (c) 2001 Test')
  })

  it('uses the current year by default', () => {
    expect(generate('-l', 'mit').status).toBe(0)
    expect(read('LICENSE')).toContain(
      `Copyright (c) ${new Date().getFullYear()} Test`
    )
  })

  it('rejects a license year with a wrong format', () => {
    const { status, stderr } = generate('-l', 'mit', '-y', '20')

    expect(status).toBe(1)
    expect(stderr).toContain('Year license format was wrong')
    expect(existsSync(join(dir, 'app'))).toBe(false)
  })

  it.each([
    ['MIT', 'MIT'],
    ['mit', 'MIT'],
    ['Apache', 'APACHE-2.0'],
    ['lgpl', 'LGPL-3.0']
  ])('accepts the license %s', (license, expected) => {
    expect(generate('-l', license).status).toBe(0)
    expect(JSON.parse(read('package.json')).license).toBe(expected)
    expect(read('LICENSE').trim()).not.toBe('')
  })

  it('writes the license text without HTML leftovers', () => {
    expect(generate('-l', 'lgpl').status).toBe(0)

    const license = read('LICENSE')

    expect(license.trimStart()).toMatch(/^GNU LESSER GENERAL PUBLIC LICENSE/)
    expect(license).not.toMatch(/dir="ltr"|<\/?pre/)
  })

  it('does not create a license when it is not provided', () => {
    expect(generate().status).toBe(0)
    expect(existsSync(join(dir, 'app', 'LICENSE'))).toBe(false)
    expect(JSON.parse(read('package.json'))).not.toHaveProperty('license')
  })

  it('only generates the GitHub workflows with --ghat', () => {
    expect(generate().status).toBe(0)
    expect(existsSync(join(dir, 'app', '.github'))).toBe(false)

    expect(generate('--ghat').status).toBe(0)
    expect(existsSync(join(dir, 'app', '.github/workflows/test.yml'))).toBe(
      true
    )
  })

  it.each([
    ['mongo', 'mongodb://mongo:mongo@mongo:27017/app'],
    ['postgres', 'postgres://postgres:postgres@postgres:5432/app'],
    ['mysql', 'mysql://mysql:mysql@mysql:3306/app'],
    ['mariadb', 'mysql://mariadb:mariadb@mariadb:3306/app'],
    [
      'sqlServer',
      'sqlserver://sqlserver:1433;database=app;user=sa;password=sqlServer;trustServerCertificate=true'
    ]
  ])('writes a connection url supported by Prisma for %s', (database, url) => {
    expect(generate('-d', database).status).toBe(0)
    expect(read('.env').trim()).toBe(`DATABASE_URL = ${url}`)
  })

  it.each([
    ['author', ['-N', 'app', '-D', 'x', '-e', 'test@example.com']],
    ['email', ['-N', 'app', '-D', 'x', '-a', 'Test']],
    ['project name', ['-D', 'x', '-a', 'Test', '-e', 'test@example.com']],
    ['description', ['-N', 'app', '-a', 'Test', '-e', 'test@example.com']]
  ])('fails when the %s is missing', (name, args) => {
    const { status, stderr } = runCli(args, { cwd: dir, env })

    expect(status).toBe(1)
    expect(stderr).toContain(name)
    expect(existsSync(join(dir, 'app'))).toBe(false)
  })

  it('uses the last value of a repeated option', () => {
    const { status } = generate(
      ...['-N', 'first', '-N', 'app', '-v', '1.0.0', '-v', '2.0.0'],
      ...['-l', 'gpl', '-l', 'mit', '-E', 'Order', '-E', 'Product', '-F', '-F']
    )

    expect(status).toBe(0)
    expect(JSON.parse(read('package.json'))).toMatchObject({
      version: '2.0.0',
      license: 'MIT'
    })
    expect(existsSync(join(dir, 'app/src/services/Product.ts'))).toBe(true)
  })

  it.each([
    ['database', ['-d', 'oracle'], 'mongo, postgres'],
    ['license', ['-l', 'wtfpl'], 'Wrong license'],
    ['package manager', ['-m', 'bower'], 'npm, yarn, pnpm'],
    ['framework', ['-F', '-O'], 'both Fastify and Hono'],
    ['entity', ['-E', 'Order Item'], 'Wrong entity'],
    ['entity', ['-E', '123'], 'Wrong entity']
  ])('fails when the %s is not valid', (_name, args, message) => {
    const { status, stderr } = generate(...args)

    expect(status).toBe(1)
    expect(stderr).toContain(message)
    expect(existsSync(join(dir, 'app'))).toBe(false)
  })

  it('fails when the packages can not be installed', async () => {
    await stub('npm', 1)

    const { status, stderr } = generate()

    expect(status).toBe(1)
    expect(stderr).toContain('npm install')
  })
})
