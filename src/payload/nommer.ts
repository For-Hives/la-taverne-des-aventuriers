import type { Field } from 'payload'

/** Le nom trouvé ; vide si le champ n'en a pas à lui ; `null` si le champ n'est pas là. */
function chercher(fields: Field[], [tete, ...suite]: string[]): string | null {
	for (const f of fields) {
		const label = 'label' in f && typeof f.label === 'string' ? f.label : ''
		if ('name' in f && f.name) {
			if (f.name === tete) return (suite.length && 'fields' in f && chercher(f.fields, suite)) || label
			continue
		}
		const dedans =
			f.type === 'tabs'
				? (f.tabs.map(t => chercher(t.fields, [tete, ...suite])).find(n => n !== null) ?? null)
				: 'fields' in f
					? chercher(f.fields, [tete, ...suite])
					: null
		if (dedans !== null) return dedans || label
	}
	return null
}
/** Le nom d'un champ tel qu'on le lit dans l'admin : « resume » → « En bref ». Sans nom à lui, la partie où il est rangé. */
export const nommer = (fields: Field[], chemin: string): string => chercher(fields, chemin.split('.')) || chemin
