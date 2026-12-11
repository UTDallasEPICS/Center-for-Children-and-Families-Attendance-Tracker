// TEMPORARY: demo-only endpoint to wipe and reseed the DB. Remove when demos are done.
import { exec } from "node:child_process"
import { promisify } from "node:util"
import { reconnectPrisma, resolveDatabaseUrl } from "../../utils/prisma"

const execAsync = promisify(exec)

export default defineEventHandler(async (event) => {
    const config = useRuntimeConfig()
    const secret = config.demoReseedSecret

    if (secret) {
        const provided =
            getHeader(event, "x-demo-reseed-secret") ??
            getQuery(event).secret

        if (provided !== secret) {
            setResponseStatus(event, 401)
            return { success: false, error: "Unauthorized" }
        }
    }

    try {
        const databaseUrl = resolveDatabaseUrl()

        // Release our handle so the seed subprocess can reset SQLite safely.
        await reconnectPrisma()

        await execAsync("pnpm db:seed -- --reset", {
            cwd: process.cwd(),
            env: { ...process.env, DATABASE_URL: databaseUrl },
            timeout: 180_000,
            maxBuffer: 10 * 1024 * 1024,
        })

        await reconnectPrisma()

        return { success: true }
    } catch (error) {
        await reconnectPrisma().catch(() => {})

        const message =
            error instanceof Error
                ? error.message
                : "Database reseed failed"

        setResponseStatus(event, 500)
        return { success: false, error: message }
    }
})