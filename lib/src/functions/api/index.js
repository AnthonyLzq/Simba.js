const mkdirs = require('../../utils/mkdirs')

const express = require('./express')
const fastifyF = require('./fastify')
const honoF = require('./hono')
const writeFile = require('../../utils/writeFile')
const { renderTemplate } = require('../../utils/renderTemplate')
const { ENVIRONMENTS_WITH_DB_URI } = require('../../utils/constants')

/**
 * Default connection urls, with the format that Prisma requires for each
 * database. Sqlite uses a local file, so it does not need one.
 */
const defaultDatabaseUrl = {
  mongo: name => `mongodb://mongo:mongo@mongo:27017/${name}`,
  postgres: name => `postgres://postgres:postgres@postgres:5432/${name}`,
  mysql: name => `mysql://mysql:mysql@mysql:3306/${name}`,
  mariadb: name => `mysql://mariadb:mariadb@mariadb:3306/${name}`,
  sqlServer: name =>
    `sqlserver://sqlserver:1433;database=${name};user=sa;password=sqlServer;trustServerCertificate=true`
}

/**
 * @param {Object} args
 * @param {String} args.projectName
 * @param {String} args.email
 * @param {Boolean} args.fastify
 * @param {Boolean} args.hono
 * @param {Boolean} args.graphql
 * @param {import('../../../').Config['database']} args.database
 * @param {import('../../../src/utils/entity').EntityContext} args.entityContext
 */
module.exports = async ({
  projectName,
  email,
  fastify,
  hono,
  graphql,
  database,
  entityContext
}) => {
  let databaseUrl = 'file:./dev.db'

  if (database !== 'sqlite')
    databaseUrl = ENVIRONMENTS_WITH_DB_URI.includes(process.env.NODE_ENV)
      ? process.env[database === 'mongo' ? 'MONGO_URI' : 'DATABASE_URL']
      : defaultDatabaseUrl[database](projectName)

  await mkdirs(`${projectName}/src`)

  const processes = [
    writeFile(
      `${projectName}/.env`,
      renderTemplate('config/.env.ejs', { databaseUrl })
    ),
    writeFile(
      `${projectName}/src/index.ts`,
      renderTemplate('config/index.ts.ejs')
    )
  ]

  const frameworkArgs = {
    projectName,
    email,
    graphQL: graphql,
    database,
    entityContext
  }

  if (hono) processes.push(honoF(frameworkArgs))
  else if (fastify) processes.push(fastifyF(frameworkArgs))
  else processes.push(express(frameworkArgs))

  await Promise.all(processes)
}
