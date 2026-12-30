/** L'adresse, sur le site, de ce qu'on est en train de modifier : c'est elle que l'admin montre à côté des champs. */
const ADRESSES: Record<string, string> = {
	accueil: '/',
	agenda: '/evenements',
	'battle-cocktails': '/battle/cocktails',
	'battle-mocktails': '/battle/mocktails',
	contact: '/contact',
	'la-carte': '/carte',
	ludotheque: '/bibliotheque-de-jeux',
	'mentions-legales': '/mentions-legales',
	pratique: '/contact',
	'qui-sommes-nous': '/qui-sommes-nous',
	reservation: '/reservation',
	site: '/',
}

export const adresseDe = (slug: string, doc?: { adresse?: string | null }): string =>
	slug === 'evenements' ? (doc?.adresse ? `/evenements/${doc.adresse}` : '/evenements') : (ADRESSES[slug] ?? '/')

export const apercuDe = (slug: string, doc?: { adresse?: string | null }): string => `${adresseDe(slug, doc)}?apercu=1`
