import { fileURLToPath } from "node:url"
import tailwindcss from "@tailwindcss/vite"

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
    compatibilityDate: "2025-07-15",

    alias: {
        // Must be absolute: a relative alias is not emitted into the generated
        // tsconfig paths, so `@app-types/...` imports would fail to resolve.
        '@app-types': fileURLToPath(new URL('./types', import.meta.url))
    },

    runtimeConfig: {
        redcapApiToken: process.env.REDCAP_API_TOKEN,
        programStartDate: process.env.PROGRAM_START_DATE,
        /** SQLite URL for the running server (overridden at deploy via NUXT_DATABASE_URL). */
        databaseUrl: process.env.DATABASE_URL || "file:./prisma/dev.db",
        public: {
            redcapApiUrl: process.env.REDCAP_API_URL,
            testInternId: process.env.TEST_INTERN_ID,
            testSiteManagerId: process.env.TEST_SITE_MANAGER_ID,
            testAdminId: process.env.TEST_ADMIN_ID,
        },
        idSecret: '',
        /** Optional; when set, POST /api/demo/reseed requires header x-demo-reseed-secret or ?secret= */
        demoReseedSecret: process.env.DEMO_RESEED_SECRET ?? '',
    },

    devtools: { enabled: true },
    css: ["~/assets/css/main.css"],
    ui: {colorMode: false},
    components: true,

    modules: ["@nuxt/eslint", "@nuxt/ui", "@nuxt/image"],

    fonts: {
        families: [
            { name: "Roboto", weights: [400, 500] },
        ],
    },
})