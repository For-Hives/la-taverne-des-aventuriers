/**
 * Le site construit (`bun run build:app`), lancé deux fois sur la même base neuve, comme en production :
 * fermé par un mot de passe, puis ouvert à tous. Lancé par Playwright, ou à la main pour regarder le site des tests.
 *
 *   bun tests/outils/serveur.ts
 */
import { cpSync, existsSync, rmSync } from 'node:fs'
import path from 'node:path'
import { preparer } from './base'
import { MOT_DE_PASSE, PORT_FERME, PORT_OUVERT } from './reglages'

const racine = path.resolve(import.meta.dirname, '../..')
const app = path.join(racine, '.next/standalone')
if (!existsSync(path.join(app, 'server.js'))) throw new Error('Construire d’abord : bun run build:app')

const DATABASE_URI = await preparer('taverne_navigateur')
// ce que le Dockerfile copie à côté du serveur ; les images, elles, viennent du dossier local au lieu de R2
for (const [de, vers] of [
	['public', 'public'],
	['.next/static', '.next/static'],
]) {
	rmSync(path.join(app, vers), { force: true, recursive: true })
	cpSync(path.join(racine, de), path.join(app, vers), { recursive: true })
}
rmSync(path.join(app, 'medias'), { force: true, recursive: true })
// une copie : les images envoyées pendant les tests ne se mêlent pas aux vraies
cpSync(path.join(racine, 'medias'), path.join(app, 'medias'), { recursive: true })

const lancer = (PORT: number, plus: Record<string, string>) =>
	Bun.spawn(['node', 'server.js'], {
		cwd: app,
		detached: true,
		env: {
			ADRESSE_PROVISOIRE: `http://localhost:${PORT}`,
			DATABASE_URI,
			HOSTNAME: '127.0.0.1',
			IMAGES_LOCALES: '1',
			NODE_ENV: 'production',
			NODE_OPTIONS: '--no-deprecation',
			PATH: process.env.PATH ?? '',
			PAYLOAD_SECRET: 'tests',
			PORT: String(PORT),
			TZ: 'UTC',
			...plus,
		},
		stdio: ['ignore', 'inherit', 'inherit'],
	})
const serveurs = [lancer(PORT_OUVERT, { SITE_OUVERT: '1' }), lancer(PORT_FERME, { SITE_PASSWORD: MOT_DE_PASSE })]
// Volta (ou un autre gestionnaire de versions) lance Node dans un second processus : on arrête tout le groupe
const arreter = () => {
	for (const { pid } of serveurs)
		try {
			process.kill(-pid, 'SIGKILL')
		} catch {}
}
for (const signal of ['SIGINT', 'SIGTERM'] as const)
	process.on(signal, () => {
		arreter()
		process.exit(0)
	})
await Promise.race(serveurs.map(s => s.exited))
arreter()
process.exit(1)
