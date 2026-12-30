/** Les rayons de la carte, dans l'ordre de la page. Leur titre affiché se change dans la page « La carte ». */
export const RAYONS = [
	{ value: 'cocktails', label: 'Cocktails', ancien: 'Cocktails', images: true },
	{ value: 'mocktails', label: 'Mocktails (sans alcool)', ancien: 'Mocktails', images: true },
	{ value: 'shooters', label: 'Shooters', ancien: 'Shooters', images: true },
	{ value: 'long-drinks', label: 'Short / long drinks', ancien: 'Short_long_drinks', images: true },
	{ value: 'planches', label: 'Planches à partager', ancien: 'Planches', images: true },
	{ value: 'plaisirs', label: 'Plaisirs du voyageur', ancien: 'Travelers_pleasures', images: false },
	{ value: 'bieres-pression', label: 'Bières pression', ancien: 'Beers', images: false },
	{ value: 'bieres-bouteille', label: 'Bières en bouteille', ancien: 'Beers', images: false },
	{ value: 'vins-rouges', label: 'Vins rouges', ancien: 'Wines', images: false },
	{ value: 'vins-blancs', label: 'Vins blancs', ancien: 'Wines', images: false },
	{ value: 'vins-roses', label: 'Vins rosés', ancien: 'Wines', images: false },
	{ value: 'softs', label: 'Boissons fraîches', ancien: 'Softs_drinks', images: false },
	{ value: 'chaudes', label: 'Boissons chaudes', ancien: 'Hot_drinks', images: false },
] as const

export type Rayon = (typeof RAYONS)[number]['value']

/** Ce que veulent dire les deux prix d'une fiche, selon son rayon. */
export const deuxPrix = (rayon?: string | null): [string, string] | null =>
	rayon === 'bieres-pression' ? ['25 cl', '50 cl'] : rayon?.startsWith('vins-') ? ['Le verre', 'La bouteille'] : null

/** Genres d'événements : tri de l'agenda, modèles de l'admin, et une page chacun quand ils reviennent souvent (`page`). */
export const GENRES = [
	{ value: 'quiz', label: 'Quiz et blind test', page: '*S*oirées quiz et blind test à *N*antes' },
	{ value: 'loup-garou', label: 'Loup-garou', page: '*S*oirées loup-garou à *N*antes' },
	{ value: 'jeu-de-role', label: 'Jeu de rôle', page: '*S*oirées jeu de rôle à *N*antes' },
	{ value: 'decouverte', label: 'Découverte de jeux', page: '*S*oirées jeux de société à *N*antes' },
	{ value: 'tournoi', label: 'Tournoi', page: '*T*ournois de jeux à *N*antes' },
	{ value: 'fete', label: 'Fête et soirée spéciale' },
	{ value: 'programme', label: 'Programme du mois' },
	{ value: 'autre', label: 'Autre' },
] as const

export const JOURS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'] as const
export type Jour = (typeof JOURS)[number]

/** Les images que le site sait réduire et montrer. Un iPhone convertit ses photos en JPEG de lui-même à l'envoi. */
export const IMAGES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif', 'image/tiff']

/** Le poids d'une photo, au plus : la même limite dans le navigateur, dans Next et dans Payload. */
export const POIDS_MAX = 25_000_000
