/**
 * Avant `next build` : applique les migrations de src/payload/migrations, puis verse le contenu du bar
 * (scripts/migration/donnees.sql) si la base est vide.
 *
 * Lancé par bun, pas par `payload migrate` : la commande de Payload peut poser une question au clavier, donc bloquer un
 * build, et finir sans erreur sans avoir rien migré.
 *
 * - Le build ÉCRIT dans la base que nomme DATABASE_URI : ne jamais construire en local avec celle de production.
 * - Chaque migration tourne dans sa transaction, derrière un verrou (deux builds ne se croisent pas). Les garder
 *   additives : l'ancien conteneur sert encore le site pendant ce temps.
 * - La moindre erreur arrête le build ; le site en ligne reste comme il est.
 */
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { type PostgresAdapter, sql } from '@payloadcms/db-postgres'
import {
	commitTransaction,
	createLocalReq,
	getPayload,
	initTransaction,
	killTransaction,
	type PayloadRequest,
} from 'payload'
import { migrations } from '../src/payload/migrations'
import config from '../src/payload.config'

process.env.PAYLOAD_MIGRATING = 'true'
if (!process.env.DATABASE_URI) throw new Error('DATABASE_URI manque : ni migration, ni build.')
if (process.env.PAYLOAD_DROP_DATABASE === 'true') throw new Error('PAYLOAD_DROP_DATABASE est allumé : build refusé.')

const payload = await getPayload({ config, disableOnInit: true })
const adaptateur = payload.db as unknown as PostgresAdapter
type Transaction = PostgresAdapter['sessions'][string]['db']

async function transaction(faire: (db: Transaction, req: PayloadRequest) => Promise<void>) {
	const req = await createLocalReq({}, payload)
	await initTransaction(req)
	try {
		const { db } = adaptateur.sessions[String(await req.transactionID)]
		await db.execute(sql`
			SELECT pg_advisory_xact_lock(hashtext('payload_migrations'));
			SET LOCAL lock_timeout = '3s';
		`)
		await faire(db, req)
		await commitTransaction(req)
	} catch (erreur) {
		await killTransaction(req)
		throw erreur
	}
}

let appliquees = 0
for (const migration of migrations) {
	await transaction(async (db, req) => {
		// la première migration crée elle-même `payload_migrations`
		const { rows: table } = await db.execute<{ t: string | null }>(sql`SELECT to_regclass('payload_migrations') AS t`)
		const faites = table[0]?.t
			? (await db.execute<{ batch: string; name: string }>(sql`SELECT name, batch FROM payload_migrations`)).rows
			: []
		if (faites.some(f => f.name === migration.name)) return
		payload.logger.info(`Migration : ${migration.name}`)
		await migration.up({ db, payload, req })
		const lot = Math.max(0, ...faites.map(f => Number(f.batch)).filter(Number.isFinite)) + 1
		await db.execute(sql`INSERT INTO payload_migrations (name, batch) VALUES (${migration.name}, ${lot})`)
		appliquees++
	})
}
payload.logger.info(appliquees ? `Migrations appliquées : ${appliquees}` : 'Aucune migration à appliquer.')

// le contenu repris de l'ancien site : une seule fois, dans une base où personne n'a encore rien écrit
await transaction(async db => {
	const { rows } = await db.execute<{ pleine: boolean }>(
		sql`SELECT EXISTS (SELECT 1 FROM evenements) OR EXISTS (SELECT 1 FROM produits) OR EXISTS (SELECT 1 FROM accueil) AS pleine`
	)
	if (rows[0].pleine) return
	const donnees = await readFile(path.join(import.meta.dirname, 'migration/donnees.sql'), 'utf8')
	await db.execute(sql.raw(donnees))
	payload.logger.info('Base vide : le contenu du bar est versé.')
})

await payload.destroy()
process.exit(0)
