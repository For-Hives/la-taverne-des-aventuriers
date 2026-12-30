export const sansAccent = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

/** « vin rouge », « cidres », « biere pression » : chaque mot compte, dans n'importe quel ordre, sans accent ni pluriel. */
export const correspond = (texte: string, cherche: string): boolean => {
	const ou = sansAccent(texte)
	return sansAccent(cherche)
		.split(/[\s’']+/)
		.every(mot => ou.includes(mot) || (mot.length > 3 && ou.includes(mot.replace(/[sx]$/, ''))))
}
