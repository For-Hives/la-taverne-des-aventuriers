/** Crée le compte des tests dans la base de DATABASE_URI. Lancé par base.ts, jamais seul. */
import { getPayload } from 'payload'
import config from '../../src/payload.config'
import { COMPTE } from './reglages'

const payload = await getPayload({ config })
await payload.create({ collection: 'equipe', data: COMPTE })
await payload.destroy()
process.exit(0)
