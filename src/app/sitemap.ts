import type { MetadataRoute } from 'next'
import { page, soirees } from '@/lib/cms'
import { jourDe } from '@/lib/horaires'
import { PAGES } from '@/lib/pages'
import { absolue } from '@/lib/reglages'
import { GENRES } from '@/payload/rayons'

export const dynamic = 'force-dynamic'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
	const aujourdhui = jourDe(new Date())
	const toutes = await soirees()
	/** la page change avec ses soirées, pas seulement avec sa fiche */
	const derniere = (dates: (string | null | undefined)[]) => dates.filter(Boolean).sort().at(-1) ?? undefined
	return [
		...(await Promise.all(
			PAGES.map(async p => ({
				changeFrequency: p.rythme,
				lastModified:
					'fiche' in p
						? derniere([
								(await page(p.fiche)).updatedAt,
								...(p.chemin === '/evenements' ? toutes.map(s => s.updatedAt) : []),
							])
						: undefined,
				priority: p.priorite,
				url: absolue(p.chemin),
			}))
		)),
		...GENRES.flatMap(g =>
			'page' in g
				? [
						{
							changeFrequency: 'weekly' as const,
							lastModified: derniere(toutes.filter(s => s.genre === g.value).map(s => s.updatedAt)),
							priority: 0.7,
							url: absolue(`/soirees/${g.value}`),
						},
					]
				: []
		),
		...toutes.map(s => ({
			changeFrequency: jourDe(s.date) >= aujourdhui ? ('weekly' as const) : ('yearly' as const),
			images: s.affiche ? [absolue(s.affiche.src)] : undefined,
			lastModified: s.updatedAt,
			priority: jourDe(s.date) >= aujourdhui ? 0.8 : 0.4,
			url: absolue(`/evenements/${s.adresse}`),
		})),
	]
}
