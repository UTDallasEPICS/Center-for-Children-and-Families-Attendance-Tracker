function redcapCredentials() {
    const config = useRuntimeConfig()
    const token =
        process.env.REDCAP_API_TOKEN?.trim()
        || (config.redcapApiToken as string | undefined)?.trim()
    const url =
        process.env.REDCAP_API_URL?.trim()
        || (config.public.redcapApiUrl as string | undefined)?.trim()
    if (!token || !url) {
        throw createError({
            statusCode: 503,
            statusMessage: "REDCap is not configured (REDCAP_API_TOKEN / REDCAP_API_URL)",
        })
    }
    return { token, url }
}

export async function postToRedcap(body: Record<string, any>) {
    const { token, url } = redcapCredentials()
    const form = new URLSearchParams()

    form.set("token", token)
    form.set("format", body.format || "json")
    form.set("content", body.content)
    form.set("action", body.action)

    for (const [key, value] of Object.entries(body)) {
        if (["token", "format", "content", "action"].includes(key)) continue
        if (value === undefined || value === null || value === "") continue
        form.set(key, String(value))
    }

    const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: form.toString(),
    })

    const text = await res.text()

    if (!res.ok) {
        console.error("REDCap error:", res.status, text)
        throw new Error(`REDCap error ${res.status}`)
    }

    try {
        return JSON.parse(text)
    } catch {
        return text
    }
}
