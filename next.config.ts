import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'

// En-têtes de sécurité, sur toutes les réponses. L'admin montre le site dans un cadre : même origine seulement.
const securite = [
	{ key: 'Strict-Transport-Security', value: 'max-age=31536000' },
	{ key: 'X-Content-Type-Options', value: 'nosniff' },
	{ key: 'X-Frame-Options', value: 'SAMEORIGIN' },
	// Le minimum qui ne casse ni l'admin, ni les statistiques : pas de liste de scripts, à construire et tester à part.
	{
		key: 'Content-Security-Policy',
		value: "base-uri 'self'; form-action 'self'; frame-ancestors 'self'; object-src 'none'",
	},
	{ key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
	{ key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
]

const nextConfig: NextConfig = {
	agentRules: false,
	allowedDevOrigins: ['192.168.1.128', 'localhost', '127.0.0.1'],
	// une photo d'appareil récent pèse plus que les 10 Mo que Next laisse passer derrière proxy.ts : un peu plus que
	// POIDS_MAX (src/payload/rayons.ts), pour que ce soit Payload qui réponde
	experimental: { proxyClientMaxBodySize: '26mb' },
	headers: async () => [
		{ headers: securite, source: '/:path*' },
		// Les dessins changent rarement : le navigateur les garde un jour, puis vérifie sans faire attendre.
		{
			headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=2592000' }],
			source: '/assets/:path*',
		},
	],
	images: {
		formats: ['image/avif', 'image/webp'],
		// Les dessins du site et les images envoyées dans l'admin, et l'image d'attente des vidéos.
		localPatterns: [{ pathname: '/assets/**' }, { pathname: '/api/medias/file/**' }],
		// L'image d'attente des vidéos : le serveur la demande à YouTube, jamais le visiteur.
		remotePatterns: [{ hostname: 'i.ytimg.com', pathname: '/vi/*/hqdefault.jpg', protocol: 'https' }],
	},
	output: 'standalone',
	poweredByHeader: false,
	// Des liens et des affiches imprimées mènent encore à /battle.
	redirects: async () => [
		{ destination: '/battle/cocktails', permanent: true, source: '/battle' },
		{ destination: '/evenements', permanent: true, source: '/soirees' },
	],
}

const config = withPayload(nextConfig, { devBundleServerPackages: false })

export default {
	...config,
	// Payload demande au navigateur sa préférence clair/sombre, ce qui fait repartir de zéro chaque première visite. Seul
	// l'admin s'en sert.
	headers: async () =>
		((await config.headers?.()) ?? []).map(regle =>
			regle.headers.some(h => h.key === 'Critical-CH') ? { ...regle, source: '/admin/:path*' } : regle
		),
} satisfies NextConfig
