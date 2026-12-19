import type { NextConfig } from 'next'

// Tests visuels uniquement (PB_INSTANTANE défini) : les images viennent du faux PocketBase local
// (scripts/fake-pocketbase.mjs). Sans cette variable, la configuration est celle de la production.
const fauxPocketBase = process.env.PB_INSTANTANE
	? {
			dangerouslyAllowLocalIP: true,
			fauxHote: [{ hostname: '127.0.0.1', port: process.env.FAKE_PB_PORT ?? '18090', protocol: 'http' as const }],
		}
	: { dangerouslyAllowLocalIP: undefined, fauxHote: [] }

const nextConfig: NextConfig = {
	/* config options here */
	images: {
		...(fauxPocketBase.dangerouslyAllowLocalIP ? { dangerouslyAllowLocalIP: true } : {}),
		// L'optimiseur (/_next/image) télécharge et décode ce qu'on lui désigne : seule source distante acceptée,
		// les fichiers du PocketBase du site (pb.files.getURL). Pas de joker de sous-domaine, et port par défaut
		// seulement (port: '' ; sans cette ligne, n'importe quel port de l'hôte serait accepté).
		// Si l'adresse du PocketBase change (PB_SERVER_URL), changer aussi cet hôte, sinon les images du CMS
		// ne s'affichent plus. Vérifié par scripts/tests/config-images.test.mjs et scripts/smoke-test.mjs.
		remotePatterns: [
			...fauxPocketBase.fauxHote,
			{
				hostname: 'api.latavernedesaventuriers.fr',
				pathname: '/api/files/**',
				port: '',
				protocol: 'https',
			},
		],
	},
	allowedDevOrigins: ['192.168.1.128', 'localhost', '127.0.0.1'],
}

module.exports = nextConfig
