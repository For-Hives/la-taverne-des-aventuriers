import type { MetadataRoute } from 'next'
import { SITE_URL, siteOuvert } from '@/lib/reglages'

export const dynamic = 'force-dynamic'

export default function robots(): MetadataRoute.Robots {
	return siteOuvert()
		? {
				rules: { allow: ['/', '/api/medias/file/'], disallow: ['/admin', '/api/'], userAgent: '*' },
				sitemap: `${SITE_URL}/sitemap.xml`,
			}
		: {
				// Google et Bing doivent pouvoir lire « noindex » pour l'appliquer ; les autres n'ont rien à voir ici.
				rules: [
					{ allow: '/', userAgent: ['Googlebot', 'Bingbot'] },
					{ disallow: '/', userAgent: '*' },
				],
			}
}
