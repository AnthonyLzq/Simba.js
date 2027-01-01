const cliProgress = require('cli-progress')
const pc = require('picocolors')
const util = require('node:util')
const exec = util.promisify(require('node:child_process').exec)
const mkdirs = require('./utils/mkdirs')
const { buildDependencies } = require('./utils/dependencies')

const {
  packageJson,
  pnpmWorkspace,
  readme,
  changelog,
  licenseF,
  gitignore,
  tsconfig,
  biome,
  docker,
  api,
  testsF,
  ghat: ghatF
} = require('./functions')

/**
 * @param {Number} process number of process
 * @returns {CliOptions}
 */
const setOptions = process => {
  const format = `${pc.bold(
    'Packages installation progress'
  )} ${pc.cyan('[{bar}]')} ${pc.blue('{percentage}%')} | ${pc.bold(
    'Current process:'
  )} ${pc.yellow('{value}')} of ${process} | ${pc.bold(
    'Duration:'
  )} ${pc.green('{duration_formatted}')}`

  return { format, hideCursor: false, synchronousUpdate: false }
}

/**
 * @param {import('../').Config} config configuration to build the project
 */
module.exports = async ({
  author,
  email,
  projectName,
  projectDescription,
  license,
  version,
  licenseYear,
  manager,
  mainFile,
  fastify,
  hono,
  graphql,
  ghat,
  database,
  entityContext
}) => {
  const process = 4
  let i = 0
  const options = setOptions(process)
  const bar = new cliProgress.SingleBar(
    options,
    cliProgress.Presets.shades_classic
  )
  const managerName = manager.split(' ')[0]
  const { dependencies, devDependencies } = buildDependencies({
    framework: hono ? 'hono' : fastify ? 'fastify' : 'express',
    graphql,
    database
  })

  bar.start(process, i)

  try {
    await mkdirs(projectName)
    bar.update(++i)

    const dbIsSQL = database !== 'mongo'
    const functions = [
      packageJson({
        author: `${author} <${email}>`,
        projectName,
        projectDescription,
        projectVersion: version,
        license,
        mainFile,
        dependencies,
        devDependencies
      }),
      pnpmWorkspace({ projectName, managerName }),
      readme(projectName, projectDescription),
      changelog(projectName),
      gitignore(projectName),
      tsconfig({ projectName, graphQL: graphql }),
      biome({ projectName }),
      docker({ projectName, manager }),
      api({
        projectName,
        email,
        fastify,
        hono,
        graphql,
        database,
        entityContext
      }),
      testsF({ projectName, graphql, dbIsSQL, entityContext }),
      exec('git init', { cwd: `./${projectName}` })
    ]

    if (license !== 'unlicensed')
      functions.push(
        licenseF({
          author,
          license,
          year: licenseYear,
          projectDescription,
          projectName
        })
      )

    if (ghat) functions.push(ghatF(projectName, manager))

    await Promise.all(functions)
    bar.update(++i)

    await exec(`${managerName} install`, { cwd: `./${projectName}` })
    bar.update(++i)

    await exec('npx prisma generate', { cwd: projectName })
    bar.update(++i)

    bar.stop()
  } catch (e) {
    console.error('\nerror', e)
  }
}

/**
 * @typedef {Object} CliOptions
 * @property {String} format cli format to show the progress to the user
 * @property {Boolean} hideCursor
 * @property {Boolean} synchronousUpdate
 */
