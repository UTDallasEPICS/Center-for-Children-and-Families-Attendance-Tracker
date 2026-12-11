// TEMPORARY: demo-only endpoint to wipe and reseed the DB. Remove when demos are done.
import { exec } from "node:child_process"
import { promisify } from "node:util"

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
        await execAsync("pnpm db:seed -- --reset", {
            cwd: process.cwd(),
            env: process.env,
            timeout: 180_000,
            maxBuffer: 10 * 1024 * 1024,
        })
        return { success: true }
    } catch (error) {
        const message =
            error instanceof Error
                ? error.message
                : "Database reseed failed"

        setResponseStatus(event, 500)
        return { success: false, error: message }
    }
})