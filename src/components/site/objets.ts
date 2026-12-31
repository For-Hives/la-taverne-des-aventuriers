/**
 * Les objets dessinés qui meublent les pièces : images dans public/assets/objets, planches et recette dans
 * assets-dev/objets. Tous à la même échelle (une armure fait 150 px), vus du sud et d'un peu haut, comme les murs ; les
 * petits objets sont déjà posés sur un meuble.
 */

export type Objet = {
	/** taille à l'écran, sur ordinateur, en px */
	h: number
	l: number
	/** au sol par défaut ; « fond » : adossé au mur du nord ; « mur » : accroché à lui ; « coin » : tendu dans son angle est */
	place?: 'coin' | 'fond' | 'mur'
	/** ce qui bouge en lui, doucement (styles : .objet) */
	vie?: 'flotte' | 'fuit' | 'luit' | 'marche' | 'pend' | 'respire' | 'vole'
}

export const OBJETS = {
	araignee: { h: 46, l: 25, place: 'coin', vie: 'pend' },
	armure: { h: 150, l: 64 },
	'banc-figurines': { h: 86, l: 118 },
	'banc-paravent': { h: 88, l: 128 },
	'banc-plume': { h: 84, l: 114 },
	baton: { h: 122, l: 63, vie: 'luit' },
	boites: { h: 58, l: 71 },
	borne: { h: 134, l: 90, vie: 'luit' },
	bouclier: { h: 92, l: 86, place: 'fond' },
	boulet: { h: 40, l: 63 },
	bourse: { h: 54, l: 57 },
	caisse: { h: 72, l: 74 },
	'caisses-cartouches': { h: 116, l: 86 },
	'caisses-manette': { h: 98, l: 73 },
	champi: { h: 74, l: 62, vie: 'marche' },
	champignons: { h: 72, l: 63 },
	'chat-noir': { h: 66, l: 55, vie: 'respire' },
	'chat-tabouret': { h: 78, l: 68, vie: 'respire' },
	chaudron: { h: 92, l: 78, vie: 'luit' },
	'chauves-souris': { h: 92, l: 76, vie: 'vole' },
	coeur: { h: 74, l: 57, vie: 'flotte' },
	coffre: { h: 82, l: 75, vie: 'luit' },
	cranes: { h: 70, l: 58, vie: 'luit' },
	cristaux: { h: 94, l: 79, vie: 'luit' },
	cube: { h: 104, l: 102, vie: 'respire' },
	dragon: { h: 84, l: 107, vie: 'respire' },
	'epee-pixel': { h: 98, l: 64 },
	excalibur: { h: 108, l: 90, vie: 'luit' },
	fantome: { h: 92, l: 63, vie: 'flotte' },
	'fut-bouteille': { h: 124, l: 74, vie: 'luit' },
	'fut-chope': { h: 112, l: 73 },
	'fut-des': { h: 92, l: 60 },
	'fut-echecs': { h: 98, l: 59 },
	gargouille: { h: 100, l: 77, vie: 'respire' },
	gobelin: { h: 98, l: 82, vie: 'marche' },
	grenouille: { h: 64, l: 67, vie: 'respire' },
	kobold: { h: 108, l: 95, vie: 'marche' },
	lanterne: { h: 64, l: 41, vie: 'luit' },
	'livres-chouette': { h: 122, l: 105, vie: 'respire' },
	'livres-sablier': { h: 112, l: 103 },
	'malle-casque': { h: 92, l: 92 },
	'malle-lampe': { h: 90, l: 83, vie: 'luit' },
	'malle-lunettes': { h: 78, l: 78 },
	mimic: { h: 84, l: 92, vie: 'respire' },
	oeil: { h: 104, l: 84, vie: 'flotte' },
	oeuf: { h: 72, l: 84, vie: 'respire' },
	rat: { h: 52, l: 43, vie: 'fuit' },
	'rat-court': { h: 34, l: 66, vie: 'fuit' },
	rats: { h: 50, l: 68, vie: 'fuit' },
	runes: { h: 106, l: 122 },
	slime: { h: 62, l: 81, vie: 'respire' },
	'socle-anneau': { h: 98, l: 69, vie: 'luit' },
	'socle-boule': { h: 124, l: 70, vie: 'luit' },
	'socle-d20': { h: 116, l: 73 },
	'socle-grimoire': { h: 116, l: 67, vie: 'luit' },
	'souche-chapeau': { h: 94, l: 88 },
	'souris-chope': { h: 48, l: 49, vie: 'respire' },
	squelette: { h: 82, l: 113 },
	'squelette-cartes': { h: 92, l: 79 },
	'table-cartes': { h: 112, l: 86 },
	'table-ilots': { h: 88, l: 63 },
	'table-meeples': { h: 82, l: 66 },
	'table-planche': { h: 80, l: 63 },
	'table-potions': { h: 108, l: 79, vie: 'luit' },
	tele: { h: 92, l: 76, vie: 'luit' },
	tonneau: { h: 84, l: 68 },
	tonneaux: { h: 112, l: 116 },
	torche: { h: 64, l: 31, place: 'mur', vie: 'luit' },
} satisfies Record<string, Objet>

export type NomObjet = keyof typeof OBJETS

/** Le mobilier de chaque pièce, du plus attendu au moins attendu : on pose les premiers tant qu'il reste de la place. */
export const DECORS = {
	accueil: ['kobold', 'socle-d20', 'torche', 'mimic', 'banc-paravent', 'rat-court', 'bourse', 'tonneau'],
	bagarre: ['bouclier', 'armure', 'malle-casque', 'fut-chope', 'rat'],
	bibliotheque: ['livres-sablier', 'table-meeples', 'chat-tabouret', 'fut-echecs', 'boites'],
	bieres: ['tonneaux', 'squelette', 'fut-chope', 'torche', 'rat', 'souris-chope', 'tonneau'],
	chroniques: ['socle-grimoire', 'araignee', 'squelette-cartes', 'banc-plume', 'cranes', 'torche'],
	classiques: ['squelette-cartes', 'fut-bouteille', 'torche', 'chauves-souris', 'boulet', 'rat-court'],
	cocktails: ['table-potions', 'chaudron', 'araignee', 'slime', 'grenouille', 'torche', 'champignons'],
	conseils: ['livres-chouette', 'torche', 'table-cartes', 'souris-chope', 'tonneau', 'lanterne'],
	crypte: ['cranes', 'gargouille', 'cube', 'boulet', 'fantome', 'torche'],
	ecrire: ['banc-plume', 'chat-noir', 'livres-chouette', 'torche', 'lanterne', 'rats'],
	figurines: ['banc-figurines', 'dragon', 'banc-paravent', 'torche', 'fut-des', 'oeuf', 'gobelin'],
	histoire: ['armure', 'coffre', 'torche', 'rats', 'oeuf', 'lanterne'],
	horaires: ['livres-sablier', 'torche', 'chat-tabouret', 'kobold', 'rat', 'lanterne'],
	jeux: ['table-ilots', 'socle-d20', 'table-cartes', 'fut-echecs', 'torche', 'table-meeples', 'rats'],
	magie: ['socle-boule', 'souche-chapeau', 'baton', 'cristaux', 'araignee', 'socle-grimoire', 'runes'],
	manger: ['table-planche', 'chaudron', 'rats', 'champi', 'chat-tabouret', 'torche'],
	monstres: ['oeil', 'gobelin', 'mimic', 'torche', 'cube', 'dragon', 'rat-court'],
	pop: ['borne', 'coeur', 'tele', 'caisses-manette', 'epee-pixel', 'caisses-cartouches', 'fantome'],
	quetes: ['excalibur', 'socle-anneau', 'malle-lunettes', 'kobold', 'torche', 'bourse'],
	sansAlcool: ['champi', 'socle-boule', 'souche-chapeau', 'fantome', 'champignons', 'torche'],
	softs: ['malle-lampe', 'livres-chouette', 'chat-noir', 'cristaux', 'torche', 'runes'],
	vins: ['caisse', 'fut-bouteille', 'chauves-souris', 'coffre', 'torche', 'tonneau', 'gargouille'],
} satisfies Record<string, NomObjet[]>

export type Decor = keyof typeof DECORS
