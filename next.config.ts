import type { NextConfig } from 'next'

// Tests visuels uniquement (PB_INSTANTANE défini) : les images viennent du faux PocketBase local
// (scripts/fake-pocketbase.mjs). Sans cette variable, la configuration est celle de la production.
const fauxPocketBase = process.env.PB_INSTANTANE
	? {
			dangerouslyAllowLocalIP: true,
			fauxHote: [{ hostname: '127.0.0.1', port: process.env.FAKE_PB_PORT ?? '18090', protocol: 'http' as const }],
		}
	: { dangerouslyAllowLocalIP: undefined, fauxHote: [] }

// En-têtes de sécurité, sur toutes les réponses. Pas de Content-Security-Policy : Rive (wasm), GSAP, Vimeo et les
// scripts Google du site demanderaient une liste fine, à construire et tester à part.
// - HSTS sans includeSubDomains ni preload : seul ce domaine est concerné (api. et les autres sous-domaines restent libres).
// - X-Frame-Options SAMEORIGIN : le site ne peut plus être affiché dans un cadre d'un autre site (clickjacking).
// - Referrer-Policy : valeur par défaut des navigateurs, écrite ici pour ne pas en dépendre ; Vimeo reçoit toujours
//   l'origine du site (vidéo de l'accueil restreinte au domaine).
// - Permissions-Policy : caméra, micro, géolocalisation et paiement coupés ; autoplay et plein écran (vidéo Vimeo)
//   ne sont pas touchés.
// Vérifié par scripts/smoke-test.mjs.
const securityHeaders = [
	{ key: 'Strict-Transport-Security', value: 'max-age=31536000' },
	{ key: 'X-Content-Type-Options', value: 'nosniff' },
	{ key: 'X-Frame-Options', value: 'SAMEORIGIN' },
	{ key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
	{ key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
]

const nextConfig: NextConfig = {
	/* config options here */
	// Ne plus annoncer « X-Powered-By: Next.js » sur chaque réponse.
	poweredByHeader: false,
	async headers() {
		return [{ headers: securityHeaders, source: '/:path*' }]
	},
	async redirects() {
		// /battle n'existe pas (seulement /battle/cocktails et /battle/mocktails), mais des liens du CMS y mènent
		// encore (bouton de l'événement « Le Baiser du Dragon ») : redirection plutôt qu'une 404.
		return [{ destination: '/battle/cocktails', permanent: false, source: '/battle' }]
	},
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
