/** « Soirée Loup-Garou (Décembre 2026) » → « soiree-loup-garou-decembre-2026 ». */
export const slugifier = (texte: string): string =>
	texte
		.replace(/œ/gi, 'oe')
		.normalize('NFD')
		.replace(/\p{M}/gu, '')
		.toLowerCase()
		.replace(/[^a-z0-9_]+/g, '-')
		.replace(/^-+|-+$/g, '')
