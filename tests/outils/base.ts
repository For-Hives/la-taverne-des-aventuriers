/**
 * La base jetable des tests : effacée, puis refaite comme en production, par les migrations et le fichier SQL du contenu
 * (scripts/migrer.ts). Les images absentes de medias/ sont remplacées par un aplat aux mêmes dimensions.
 *
 *   bun tests/outils/base.ts [nom]
 *
 * BASE_ESSAI choisit le serveur Postgres. Refuse tout ce qui n'est pas sur cette machine ou dans la CI.
 */
import { existsSync, mkdirSync } from 'node:fs'
import path from 'node:path'
import { Client } from 'pg'
import sharp from 'sharp'

const SERVEUR = process.env.BASE_ESSAI ?? 'postgres://postgres@127.0.0.1:5543/postgres'

export async function preparer(nom: string): Promise<string> {
	const url = new URL(SERVEUR)
	if (!['127.0.0.1', 'localhost', 'postgres'].includes(url.hostname)) throw new Error('Tests : base locale seulement.')
	if (!/^taverne_[a-z]+$/.test(nom)) throw new Error('Tests : la base s’appelle taverne_quelquechose.')
	const serveur = new Client({ connectionString: SERVEUR })
	await serveur.connect()
	await serveur.query(`DROP DATABASE IF EXISTS "${nom}" WITH (FORCE)`)
	await serveur.query(`CREATE DATABASE "${nom}"`)
	await serveur.end()

	url.pathname = `/${nom}`
	const env = { ...process.env, DATABASE_URI: url.href, NODE_ENV: 'production', PAYLOAD_SECRET: 'tests' }
	const racine = path.resolve(import.meta.dirname, '../..')
	for (const script of ['scripts/migrer.ts', 'tests/outils/compte.ts']) {
		const { exitCode, stderr, stdout } = Bun.spawnSync(['bun', script], { cwd: racine, env })
		if (exitCode) throw new Error(`${script} a échoué\n${stdout}\n${stderr}`)
	}
	await images(url.href, path.join(racine, 'medias'))
	return url.href
}

async function images(uri: string, dossier: string) {
	const base = new Client({ connectionString: uri })
	await base.connect()
	const { rows } = await base.query<{ f: string; h: number; w: number }>(
		`SELECT filename f, width::int w, height::int h FROM medias
		 UNION SELECT sizes_vignette_filename, sizes_vignette_width::int, sizes_vignette_height::int FROM medias WHERE sizes_vignette_filename IS NOT NULL
		 UNION SELECT sizes_partage_filename, sizes_partage_width::int, sizes_partage_height::int FROM medias WHERE sizes_partage_filename IS NOT NULL`
	)
	await base.end()
	mkdirSync(dossier, { recursive: true })
	await Promise.all(
		rows
			.filter(({ f }) => !existsSync(path.join(dossier, f)))
			.map(({ f, h, w }) =>
				sharp({ create: { background: '#c9a97a', channels: 3, height: h || 900, width: w || 700 } }).toFile(
					path.join(dossier, f)
				)
			)
	)
}

if (import.meta.main) console.log(await preparer(process.argv[2] ?? 'taverne_essai'))
