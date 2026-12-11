import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3"
import { PrismaClient } from "~~/prisma/generated/client"

const globalForPrisma = globalThis as unknown as {
    prisma: PrismaClient | undefined
}

/** Same file as `pnpm db:seed` / Prisma CLI — prefer live env over build-time defaults. */
export function resolveDatabaseUrl(): string {
    const config = useRuntimeConfig()
    const fromEnv = process.env.DATABASE_URL?.trim()
    const fromConfig = (config.databaseUrl as string | undefined)?.trim()
    return fromEnv || fromConfig || "file:./prisma/dev.db"
}

function createPrismaClient(): PrismaClient {
    const adapter = new PrismaBetterSqlite3({
        url: resolveDatabaseUrl(),
    })
    return new PrismaClient({ adapter })
}

let client: PrismaClient | undefined

function getPrismaClient(): PrismaClient {
    if (client) return client

    client =
        globalForPrisma.prisma
        ?? createPrismaClient()

    if (process.env.NODE_ENV !== "production") {
        globalForPrisma.prisma = client
    }

    return client
}

/** Drop the open SQLite handle so another process (db:seed) or fresh data can be read. */
export async function reconnectPrisma(): Promise<void> {
    if (client) {
        await client.$disconnect()
        client = undefined
    }
    globalForPrisma.prisma = undefined
}

export const prisma = new Proxy({} as PrismaClient, {
    get(_target, prop) {
        const instance = getPrismaClient()
        const value = instance[prop as keyof PrismaClient]
        return typeof value === "function"
            ? (value as (...args: unknown[]) => unknown).bind(instance)
            : value
    },
})