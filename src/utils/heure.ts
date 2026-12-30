/** « 20h », « 20 h 30 », « 8:5 », « minuit » → « 20:00 », « 20:30 », « 08:05 », « 00:00 ». Rien de lisible : null. */
export const lireHeure = (texte: unknown): string | null => {
	const t = String(texte ?? '')
		.trim()
		.toLowerCase()
	if (t === 'minuit') return '00:00'
	if (t === 'midi') return '12:00'
	const m = t.match(/^(\d{1,2})\s*(?:h|:|\.|heures?)?\s*(\d{1,2})?$/)
	if (!m) return null
	const h = Number(m[1]) % 24
	const min = Number(m[2] ?? 0)
	if (Number(m[1]) > 24 || min > 59) return null
	return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`
}

/** « 19:30 » → « 19 h 30 », « 18:00 » → « 18 h », « 00:00 » → « minuit ». Une heure illisible (brouillon en cours) ne se dit pas. */
export const direHeure = (heure?: string | null): string => {
	const lue = lireHeure(heure)
	if (!lue) return ''
	const [h, m] = lue.split(':')
	if (lue === '00:00') return 'minuit'
	return m === '00' ? `${Number(h)} h` : `${Number(h)} h ${m}`
}
