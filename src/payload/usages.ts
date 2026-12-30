import type { PayloadRequest } from 'payload'

export type Usage = { href: string; mot: string }

/** L'image `id` est-elle quelque part dans cette fiche ? Champ image, ou image posée dans un texte. */
const montre = (v: unknown, id: number, upload = false): boolean => {
	if (Array.isArray(v)) return v.some(x => montre(x, id))
	if (typeof v !== 'object' || v === null) return upload && v === id
	const o = v as Record<string, unknown>
	if (o.id === id && 'filename' in o) return true
	return Object.entries(o).some(([c, x]) => montre(x, id, c === 'value' && o.relationTo === 'medias'))
}

/** Où une image est montrée : sur le site, ou dans des changements pas encore en ligne. */
export async function usages(id: number, req: PayloadRequest): Promise<Usage[]> {
	const { config } = req.payload
	const ou = new Map<string, string>()
	for (const draft of [false, true]) {
		const commun = { depth: 1, draft, req } as const
		const [soirees, produits, ...pages] = await Promise.all([
			// une soirée à la corbeille peut en revenir
			req.payload.find({ ...commun, collection: 'evenements', pagination: false, trash: true }),
			req.payload.find({ ...commun, collection: 'produits', pagination: false, trash: true }),
			...config.globals.map(g => req.payload.findGlobal({ ...commun, slug: g.slug as 'accueil' })),
		])
		for (const d of soirees.docs)
			if (montre(d, id))
				ou.set(
					`/admin/collections/evenements/${d.deletedAt ? 'trash/' : ''}${d.id}`,
					`la soirée « ${d.titre || 'sans nom'} »${d.deletedAt ? ', à la corbeille' : ''}`
				)
		for (const d of produits.docs)
			if (montre(d, id))
				ou.set(
					`/admin/collections/produits/${d.deletedAt ? 'trash/' : ''}${d.id}`,
					`« ${d.nom} », sur la carte${d.deletedAt ? ', à la corbeille' : ''}`
				)
		for (const [i, g] of config.globals.entries())
			if (montre(pages[i], id)) ou.set(`/admin/globals/${g.slug}`, `la page « ${g.label} »`)
	}
	return [...ou].map(([href, mot]) => ({ href, mot }))
}
