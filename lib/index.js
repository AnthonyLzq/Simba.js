const prompts = require('prompts')
const yargs = require('yargs/yargs')
const { hideBin } = require('yargs/helpers')
const {
  constants: {
    PACKAGE_MANAGERS,
    ONE_CHARACTER_REGEX,
    UNLICENSED,
    LICENSES,
    LICENSE_IDS,
    DATABASES,
    YEAR_REGEX,
    EMAIL_REGEX,
    ENTITY_REGEX,
    PROJECT_VERSION,
    MAIN_FILE
  },
  entity: { buildEntityContext }
} = require('./src/utils')
const POSSIBLE_LICENSES = Object.keys(LICENSES)

const installation = require('./src')

const CURRENT_YEAR = `${new Date().getFullYear()}`
const BOOLEAN_OPTIONS = ['q', 'F', 'O', 'g', 'ghat']
const TEXT_OPTIONS = ['N', 'D', 'a', 'e', 'l', 'v', 'y', 'm', 'f', 'E', 'd']
const argv = yargs(hideBin(process.argv))
  .version(false)
  // Pending to test it using npx
  .usage(
    'Simba.js, the easiest way to create your TypeScript APIs\n\nUsage:\n\t"simba [options]" or only "simba -q" if you want to be asked for the options one by one.'
  )
  .example(
    "simba -N 'Project Name' -D 'Project description' -a Anthony -e sluzquinosa@uni.pe -l mit -F -d mongo --ghat"
  )
  .alias('N', 'projectName')
  .nargs('N', 1)
  .describe('N', 'Project name.')
  .alias('D', 'projectDescription')
  .nargs('D', 1)
  .describe('D', 'Project description.')
  .alias('a', 'author')
  .nargs('a', 1)
  .describe('a', 'Author of the project.')
  .alias('e', 'email')
  .nargs('e', 1)
  .describe('e', 'Email of the author.')
  .alias('l', 'license')
  .nargs('l', 1)
  .describe(
    'l',
    'Type of license for the project, it can be one of: MIT, Apache 2.0, MPL 2.0, LGPL 3.0, GPL 3.0 and AGPL 3.0, in lowercase without its version.'
  )
  .alias('v', 'version')
  .nargs('v', 1)
  .describe('v', 'Project initial version.')
  .alias('y', 'licenseYear')
  .nargs('y', 1)
  .describe('y', 'Year when the license starts.')
  .alias('m', 'manager')
  .describe(
    'm',
    'Which package manager you want to use, available package managers are: npm, yarn and pnpm.'
  )
  .alias('f', 'mainFile')
  .nargs('f', 1)
  .describe('f', 'Main file of the project.')
  .alias('q', 'questions')
  .describe(
    'q',
    'Whether or not you want to be asked to answer the questions related to the project one by one.'
  )
  .alias('F', 'fastify')
  .describe('F', 'Whether or not you want to use Fastify for your project.')
  .alias('O', 'hono')
  .describe('O', 'Whether or not you want to use Hono for your project.')
  .alias('g', 'graphql')
  .describe('g', 'Whether or not you want to use GraphQL for your project.')
  .alias('ghat', 'gh-action-tests')
  .describe(
    'ghat',
    'Whether or not you want to have a GitHub Action with a CI for your tests and linting.'
  )
  .alias('E', 'entity')
  .nargs('E', 1)
  .describe(
    'E',
    'Name of the main entity/model to generate (PascalCase). Default: User.'
  )
  .describe(
    'd',
    'Which database you want to use, available databases are: MongoDB (mongo), PostgreSQL (postgres), MySQL (mysql), MariaDB (mariadb), Sqlite (sqlite) and Microsoft SQL Server (sqlServer).'
  )
  .alias('d', 'database')
  .nargs('d', 1)
  .default({
    y: CURRENT_YEAR,
    l: 'unlicensed',
    v: '0.1.0',
    f: 'src/index.ts',
    q: false,
    F: false,
    O: false,
    g: false,
    ghat: false,
    E: 'User',
    d: 'mongo',
    m: 'pnpm'
  })
  .boolean(BOOLEAN_OPTIONS)
  .string(TEXT_OPTIONS)
  // yargs groups the values of a repeated option, the last one wins
  .coerce([...BOOLEAN_OPTIONS, ...TEXT_OPTIONS], value =>
    Array.isArray(value) ? value.at(-1) : value
  )
  .help('h')
  .alias('h', 'help')
  .epilog('Developed by AnthonyLzq').argv

/** @type {Config} */
const config = {
  author: '',
  email: '',
  projectName: '',
  projectDescription: '',
  license: 'unlicensed',
  version: PROJECT_VERSION,
  licenseYear: CURRENT_YEAR,
  manager: 'pnpm i',
  mainFile: MAIN_FILE,
  fastify: false,
  hono: false,
  graphql: false,
  tests: true,
  ghat: false,
  database: 'mongo',
  entity: 'User'
}

/**
 * Report an error and make the process end with a failure exit code.
 * @param {String} message
 */
const fail = message => {
  console.error(message)
  process.exitCode = 1
}

const main = async () => {
  if (argv.q) {
    const responses = await prompts(
      [
        {
          type: 'text',
          name: 'projectName',
          message: 'Project name:',
          validate: value =>
            !ONE_CHARACTER_REGEX.test(value)
              ? 'The project must have a name!'
              : true,
          format: value => value.toLowerCase()
        },
        {
          type: 'text',
          name: 'projectDescription',
          message: 'Project description:',
          validate: value =>
            !ONE_CHARACTER_REGEX.test(value)
              ? 'The project must have a description!'
              : true
        },
        {
          type: 'select',
          name: 'manager',
          message: 'Select your package manager:',
          choices: PACKAGE_MANAGERS.map(pm => ({
            title: pm,
            value: pm === 'yarn' ? `${pm} add` : `${pm} i`
          }))
        },
        {
          type: 'text',
          name: 'author',
          message: 'Author:',
          validate: value =>
            !ONE_CHARACTER_REGEX.test(value)
              ? 'The project must have an author!'
              : true
        },
        {
          type: 'text',
          name: 'email',
          message: 'Email:',
          validate: value =>
            !EMAIL_REGEX.test(value) ? 'Please, give us a valid email.' : true
        },
        {
          type: 'text',
          name: 'version',
          message: 'Project version:',
          initial: '0.1.0'
        },
        {
          type: 'select',
          name: 'license',
          message: 'License:',
          choices: Object.entries(LICENSES).map(([key, value]) => ({
            title: value,
            value: key
          }))
        },
        {
          type: 'text',
          name: 'licenseYear',
          message: 'License year:',
          initial: `${new Date().getFullYear()}`,
          validate: value =>
            !YEAR_REGEX.test(value) ? 'Please, give us a valid year.' : true
        },
        {
          type: 'toggle',
          name: 'ghat',
          message:
            'Would you want to have a basic GitHub Action for the suit of tests and linting?',
          active: 'yes',
          inactive: 'no'
        },
        {
          type: 'text',
          name: 'mainFile',
          message: 'Main file:',
          initial: 'src/index.ts'
        },
        {
          type: 'select',
          name: 'framework',
          message: 'Which framework do you want to use?',
          choices: [
            { title: 'Express', value: 'express' },
            { title: 'Fastify', value: 'fastify' },
            { title: 'Hono', value: 'hono' }
          ]
        },
        {
          type: 'toggle',
          name: 'graphql',
          message: 'Will this project use GraphQL?',
          active: 'yes',
          inactive: 'no'
        },
        {
          type: 'select',
          name: 'database',
          message: 'Which database do you want to use?',
          choices: Object.entries(DATABASES).map(([key, value]) => ({
            title: value,
            value: key
          }))
        },
        {
          type: 'text',
          name: 'entity',
          message: 'Main entity/model name (PascalCase):',
          initial: 'User',
          validate: value =>
            !ENTITY_REGEX.test(value)
              ? 'Only letters, numbers and underscores are valid!'
              : true,
          format: value => value.charAt(0).toUpperCase() + value.slice(1)
        }
      ],
      {
        onCancel: () => {
          console.log('\nSimba.js process cancelled\n')
          process.exit()
        }
      }
    )

    config.author = responses.author
    config.email = responses.email
    config.projectName = responses.projectName
    config.projectDescription = responses.projectDescription
    config.license = LICENSE_IDS[responses.license]
    config.version = responses.version
    config.licenseYear = responses.licenseYear
    config.manager = responses.manager
    config.mainFile = responses.mainFile
    config.fastify = responses.framework === 'fastify'
    config.hono = responses.framework === 'hono'
    config.graphql = responses.graphql
    config.database = responses.database
    config.entity = responses.entity
    config.ghat = responses.ghat
  } else {
    if (!argv.author) return fail('Error! An author is required!')

    config.author = argv.author

    if (!argv.email) return fail('Error! An email is required!')

    if (!EMAIL_REGEX.test(argv.email))
      return fail('Error! That is not a valid email!')

    config.email = argv.email

    if (!argv.projectName) return fail('Error! A project name is required!')

    config.projectName = argv.projectName.replaceAll(' ', '-')

    if (!argv.projectDescription)
      return fail('Error! A project description is required!')

    config.projectDescription = argv.projectDescription

    if (argv.fastify && argv.hono)
      return fail(
        'Error! You cannot use both Fastify and Hono at the same time.'
      )

    config.fastify = argv.fastify
    config.hono = argv.hono

    const license = argv.license.toLowerCase()

    if (!license || license === UNLICENSED)
      console.log('License was not provided')
    else if (!POSSIBLE_LICENSES.includes(license))
      return fail(
        'Error! Wrong license, licenses available are: MIT, Apache 2.0, MPL 2.0, LGPL 3.0, GPL 3.0 and AGPL 3.0. Please, provide one of them without its version in case you want to have a license, otherwise skip license argument'
      )
    else config.license = LICENSE_IDS[license]

    if (!YEAR_REGEX.test(argv.licenseYear))
      return fail(
        'Error! Year license format was wrong, please provide a YYYY format'
      )

    config.licenseYear = argv.licenseYear

    if (!argv.version)
      console.log('Initial version was not provided, using 0.1.0 as default')
    else config.version = argv.version

    const manager = argv.manager.toLowerCase()

    if (!PACKAGE_MANAGERS.includes(manager))
      return fail(
        `Error! Wrong package manager, package managers available are: ${PACKAGE_MANAGERS.join(', ')}`
      )

    config.manager = manager === 'yarn' ? `${manager} add` : `${manager} i`
    config.graphql = argv.graphql

    if (!argv.mainFile) console.log('Using src/index.ts as default main file')
    else config.mainFile = argv.mainFile

    config.ghat = argv.ghat

    if (!Object.keys(DATABASES).includes(argv.database))
      return fail(
        `Error! Wrong database, databases available are: ${Object.keys(DATABASES).join(', ')}`
      )

    config.database = argv.database

    if (argv.entity) {
      if (!ENTITY_REGEX.test(argv.entity))
        return fail(
          'Error! Wrong entity, it must start with a letter and contain only letters, numbers or underscores'
        )

      config.entity = argv.entity
    }
  }

  config.entityContext = buildEntityContext(config.entity)

  try {
    await installation(config)
  } catch (error) {
    // Package managers may report the reason of the failure in stdout
    fail(
      `\nError! The project could not be generated.\n${error.message}${
        error.stdout ? `\n${error.stdout}` : ''
      }`
    )
  }
}

module.exports = main

/**
 * @typedef {Object} Config configuration to initialize a project
 * @property {String} author author of the project
 * @property {String} email email of the project author
 * @property {String} projectName project name
 * @property {String} projectDescription project description
 * @property {'unlicensed'|'mit'|'apache-2.0'|'mpl-2.0'|'lgpl-3.0'|'gpl-3.0'|'agpl-3.0'} license project license
 * @property {String} version project initial version
 * @property {String} licenseYear year when the license starts in format YYYY
 * @property {'yarn add'|'npm i'|'pnpm i'} manager command that will be used to install packages
 * @property {String} mainFile main file of the project
 * @property {Boolean} fastify true means that the project will be using Fastify
 * @property {Boolean} hono true means that the project will be using Hono
 * @property {Boolean} graphql true means that the project will be using GraphQL
 * @property {'mongo'|'postgres'|'mysql'|'mariadb'|'sqlite'|'sqlServer'} database project database
 * @property {String} entity PascalCase name of the main entity/model (default: 'User')
 * @property {import('./src/utils/entity').EntityContext} entityContext computed entity naming context
 */
