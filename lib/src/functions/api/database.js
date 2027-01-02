const mkdirs = require('../../utils/mkdirs')
const writeFile = require('../../utils/writeFile')
const { renderTemplate } = require('../../utils/renderTemplate')

const dbPrismaName = {
  postgres: 'postgresql',
  mysql: 'mysql',
  mariadb: 'mysql',
  sqlite: 'sqlite',
  sqlServer: 'sqlserver',
  mongo: 'mongodb'
}

const dbPrettyName = {
  postgres: 'PostgreSQL',
  mysql: 'MySQL',
  mariadb: 'MariaDB',
  sqlite: 'SQLite',
  sqlServer: 'SQL Server',
  mongo: 'MongoDB'
}

const connectionString = '{ connectionString: process.env.DATABASE_URL }'
const url = 'process.env.DATABASE_URL as string'
// The .env file is not in the repository, so a clone needs a default value
const SQLITE_URL = 'file:./dev.db'

/**
 * Driver adapters required by Prisma 7. MongoDB is not supported by it, so
 * those projects stay in Prisma 6, which does not need an adapter.
 */
const dbAdapter = {
  postgres: {
    name: '@prisma/adapter-pg',
    className: 'PrismaPg',
    options: connectionString
  },
  mysql: {
    name: '@prisma/adapter-mariadb',
    className: 'PrismaMariaDb',
    options: url
  },
  mariadb: {
    name: '@prisma/adapter-mariadb',
    className: 'PrismaMariaDb',
    options: url
  },
  sqlite: {
    name: '@prisma/adapter-better-sqlite3',
    className: 'PrismaBetterSqlite3',
    options: `{ url: process.env.DATABASE_URL || '${SQLITE_URL}' }`
  },
  sqlServer: {
    name: '@prisma/adapter-mssql',
    className: 'PrismaMssql',
    options: url
  }
}

/**
 * @param {Object} args
 * @param {String} args.projectName
 * @param {import('../../../../').Config['database']} args.db
 * @param {import('../../utils/entity').EntityContext} args.entityContext
 */
const db = async ({ projectName, db, entityContext }) => {
  const isMongo = db === 'mongo'

  await mkdirs(
    `${projectName}/prisma`,
    `${projectName}/src/database/${db}/queries`
  )

  const t = (templatePath, data = {}) =>
    renderTemplate(`api/database/${templatePath}`, data)

  const processes = [
    writeFile(
      `${projectName}/prisma/schema.prisma`,
      t('schema.prisma.ejs', {
        dbPrismaName: dbPrismaName[db],
        db,
        isMongo,
        ...entityContext
      })
    ),
    writeFile(
      `${projectName}/src/database/index.ts`,
      t('index.ts.ejs', { db })
    ),
    writeFile(
      `${projectName}/src/database/${db}/index.ts`,
      t('db-index.ts.ejs')
    ),
    writeFile(
      `${projectName}/src/database/${db}/connection.ts`,
      t('connection.ts.ejs', {
        adapter: dbAdapter[db],
        dbPrettyName: dbPrettyName[db],
        isMongo
      })
    ),
    writeFile(
      `${projectName}/src/database/${db}/queries/index.ts`,
      t('queries-index.ts.ejs', entityContext)
    ),
    writeFile(
      `${projectName}/src/database/${db}/queries/${entityContext.entity}.ts`,
      t('queries-entity.ts.ejs', { isMongo, ...entityContext })
    )
  ]

  if (!isMongo)
    processes.push(
      writeFile(
        `${projectName}/prisma.config.ts`,
        t('prisma.config.ts.ejs', {
          defaultUrl: db === 'sqlite' ? SQLITE_URL : ''
        })
      )
    )

  await Promise.all(processes)
}

/**
 * @param {Object} args
 * @param {import('../../../../').Config['database']} args.database
 * @param {String} args.projectName
 */
module.exports = async ({ database, projectName, entityContext }) => {
  await mkdirs(`${projectName}/src/database`)

  await db({ db: database, projectName, entityContext })
}
