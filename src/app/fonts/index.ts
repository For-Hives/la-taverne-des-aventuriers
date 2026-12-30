import localFont from 'next/font/local'

/** Les lettres du site, réduites aux caractères latins. */
const titre = localFont({ display: 'swap', src: './cardinal.woff2', variable: '--police-titre' })
const lettre = localFont({ display: 'swap', src: './kc-obra-letra-regular.woff2', variable: '--police-lettre' })
const texte = localFont({
	// sa doublure est dans base.css : Next donnerait deux adresses au même fichier, chargé deux fois avec les chiffres
	adjustFontFallback: false,
	display: 'swap',
	src: [
		{ path: './cardo-regular.woff2', weight: '400' },
		{ path: './cardo-bold.woff2', weight: '700' },
	],
	variable: '--police-texte',
})
/** Les chiffres de la lettre à l'encre se confondent (6, 0, 9) : prix, dates et heures prennent ceux du texte, en gras.
 * Préchargés et sans doublure, comme lui : sans cela, Next sert le même fichier à une seconde adresse. */
const chiffres = localFont({
	adjustFontFallback: false,
	declarations: [{ prop: 'unicode-range', value: 'U+0025, U+0030-0039, U+20AC' }],
	display: 'swap',
	src: './cardo-bold.woff2',
	variable: '--police-chiffres',
})
/** Les mêmes, moins appuyés, dans les titres. */
const chiffresTitre = localFont({
	adjustFontFallback: false,
	declarations: [{ prop: 'unicode-range', value: 'U+0025, U+0030-0039, U+20AC' }],
	display: 'swap',
	src: './cardo-regular.woff2',
	variable: '--police-chiffres-titre',
})
/** Noto Emoji au trait, réduite à 300 émojis (ceux du contenu et les plus courants) ; les autres viennent du téléphone. */
const emoji = localFont({
	adjustFontFallback: false,
	display: 'swap',
	preload: false,
	src: './noto-emoji.woff2',
	variable: '--police-emoji',
})

export const polices = [titre, lettre, texte, chiffres, chiffresTitre, emoji].map(p => p.variable).join(' ')
