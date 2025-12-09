import { loadEnv, defineConfig } from '@medusajs/framework/utils'

loadEnv(process.env.NODE_ENV || 'development', process.cwd())

const STORE_CORS = process.env.STORE_CORS || "http://localhost:8081,http://localhost:8082,http://localhost:19006"
const ADMIN_CORS = process.env.ADMIN_CORS || "http://localhost:9000,http://localhost:5173"
const AUTH_CORS = process.env.AUTH_CORS || "http://localhost:8081,http://localhost:8082,http://localhost:19006"

module.exports = defineConfig({
  projectConfig: {
    databaseUrl: process.env.DATABASE_URL,
    http: {
      storeCors: STORE_CORS,
      adminCors: ADMIN_CORS,
      authCors: AUTH_CORS,
      jwtSecret: process.env.JWT_SECRET || "supersecret",
      cookieSecret: process.env.COOKIE_SECRET || "supersecret",
    }
  },
  modules: [
    {
      resolve: "./src/modules/wallet",
    }
  ]
})
