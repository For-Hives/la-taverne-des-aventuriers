/** Les pages publiques, pour /sitemap.xml et le plan du site. */
export const PAGES = [
	{ chemin: '/', fiche: 'accueil', label: 'Accueil', priorite: 1, rythme: 'weekly' },
	{ chemin: '/evenements', fiche: 'agenda', label: 'Événements', priorite: 0.9, rythme: 'daily' },
	{ chemin: '/carte', fiche: 'la-carte', label: 'La carte', priorite: 0.9, rythme: 'weekly' },
	{ chemin: '/bibliotheque-de-jeux', fiche: 'ludotheque', label: 'Ludothèque', priorite: 0.8, rythme: 'monthly' },
	{ chemin: '/reservation', fiche: 'reservation', label: 'Réservation', priorite: 0.8, rythme: 'monthly' },
	{ chemin: '/contact', fiche: 'contact', label: 'Contact', priorite: 0.7, rythme: 'monthly' },
	{
		chemin: '/qui-sommes-nous',
		fiche: 'qui-sommes-nous',
		label: 'Qui sommes-nous ?',
		priorite: 0.6,
		rythme: 'monthly',
	},
	{
		chemin: '/battle/cocktails',
		fiche: 'battle-cocktails',
		label: 'Battle des cocktails',
		priorite: 0.6,
		rythme: 'weekly',
	},
	{
		chemin: '/battle/mocktails',
		fiche: 'battle-mocktails',
		label: 'Battle des mocktails',
		priorite: 0.6,
		rythme: 'weekly',
	},
	{
		chemin: '/mentions-legales',
		fiche: 'mentions-legales',
		label: 'Mentions légales',
		priorite: 0.2,
		rythme: 'yearly',
	},
	{ chemin: '/plan-du-site', label: 'Plan du site', priorite: 0.2, rythme: 'yearly' },
] as const
