import 'dotenv/config'
import { defineConfig } from 'prisma/config'

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  // The url is optional because "prisma generate" does not need it
  datasource: { url: process.env.DATABASE_URL || '' }
})
