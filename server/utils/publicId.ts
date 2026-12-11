import { createHmac } from 'node:crypto'

export function toPublicId(recordId: string | number, semester: number, location: number) {  
    const { idSecret } = useRuntimeConfig() // server-only runtime config
    if (!idSecret) throw new Error('NUXT_ID_SECRET is not set')
  
    return createHmac('sha256', idSecret).update(`${semester}|${location}|${recordId}`).digest('base64url').slice(0, 22)
}