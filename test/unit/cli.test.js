const { spawnSync } = require('node:child_process')
const { join } = require('node:path')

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
