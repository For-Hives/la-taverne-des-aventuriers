// Hôtes d'images acceptés par l'optimiseur de Next (/_next/image), lus dans next.config.ts.
// En production, seuls les fichiers du PocketBase du site passent : l'optimiseur télécharge et décode ce qu'on lui
// désigne, il ne doit donc pas accepter d'autres sous-domaines.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { describe, test } from 'node:test'

const require = createRequire(import.meta.url)
const CONFIG = require.resolve('../../next.config.ts')
const VARIABLES = ['PB_INSTANTANE', 'FAKE_PB_PORT']

const POCKETBASE_DU_SITE = {
	hostname: 'api.latavernedesaventuriers.fr',
	pathname: '/api/files/**',
	port: '',
	protocol: 'https',
}

/** Recharge next.config.ts avec ces variables d'environnement (la configuration les lit au chargement). */
function chargerConfig(env = {}) {
	const avant = Object.fromEntries(VARIABLES.map(nom => [nom, process.env[nom]]))
	for (const nom of VARIABLES) delete process.env[nom]
	Object.assign(process.env, env)
	delete require.cache[CONFIG]
	try {
		return require(CONFIG)
	} finally {
		for (const nom of VARIABLES) {
			if (avant[nom] === undefined) delete process.env[nom]
			else process.env[nom] = avant[nom]
		}
	}
}

describe('next.config.ts : hôtes d’images', () => {
	test('production : seuls les fichiers du PocketBase du site sont acceptés', () => {
		const { images } = chargerConfig()
		assert.deepEqual(images.remotePatterns, [POCKETBASE_DU_SITE])
		assert.equal(images.dangerouslyAllowLocalIP, undefined)
	})
	test('production : aucun joker de sous-domaine, port par défaut, et un chemin imposé', () => {
		for (const motif of chargerConfig().images.remotePatterns) {
			assert.ok(!motif.hostname.includes('*'), `joker dans ${motif.hostname}`)
			assert.equal(motif.protocol, 'https')
			assert.equal(motif.port, '', `port libre pour ${motif.hostname}`)
			assert.ok(motif.pathname, `pas de chemin imposé pour ${motif.hostname}`)
		}
	})
	test('tests visuels (PB_INSTANTANE) : le faux PocketBase local s’ajoute, rien d’autre', () => {
		const { images } = chargerConfig({ FAKE_PB_PORT: '18091', PB_INSTANTANE: 'tests/instantane/pocketbase.json' })
		assert.deepEqual(images.remotePatterns, [
			{ hostname: '127.0.0.1', port: '18091', protocol: 'http' },
			POCKETBASE_DU_SITE,
		])
		assert.equal(images.dangerouslyAllowLocalIP, true)
	})
})
