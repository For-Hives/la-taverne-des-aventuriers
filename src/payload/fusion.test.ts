import { describe, expect, test } from 'bun:test'
import { fusionner, fusionnerChampion, neuve } from './fusion'
import { nommer } from './nommer'

describe('deux personnes changent la même fiche', () => {
	const vu = {
		annonce: { active: false, texte: null },
		exceptions: [{ id: 'a', motif: 'Noël' }],
		rue: '13 rue Kervégan',
	}
	test('ce qu’on n’a pas touché garde ce que l’autre a écrit', () => {
		const enBase = { ...vu, annonce: { active: true, texte: 'Complet ce soir' } }
		expect(fusionner(vu, { ...vu, annonce: { active: false, texte: '' }, rue: '14 rue Kervégan' }, enBase)).toEqual({
			...enBase,
			rue: '14 rue Kervégan',
		})
	})
	test('une fermeture ajoutée ailleurs reste, une fermeture enlevée ailleurs ne revient pas', () => {
		const envoye = { ...vu, exceptions: [...vu.exceptions, { id: 'b', motif: 'Vacances' }] }
		expect(fusionner(vu, envoye, { ...vu, exceptions: [{ id: 'c', motif: 'Mariage' }] })).toMatchObject({
			exceptions: [{ id: 'b' }, { id: 'c' }],
		})
	})
	test('une ligne enlevée ici s’en va, même si une autre arrive', () => {
		const enBase = { ...vu, exceptions: [...vu.exceptions, { id: 'c', motif: 'Mariage' }] }
		expect(fusionner(vu, { ...vu, exceptions: [] }, enBase)).toMatchObject({
			exceptions: [{ id: 'c', motif: 'Mariage' }],
		})
	})
	test('sur le même mot, le dernier qui enregistre l’emporte', () =>
		expect(fusionner({ rue: 'a' }, { rue: 'b' }, { rue: 'c' })).toEqual({ rue: 'b' }))
	test('un texte mis en forme se remplace en entier', () => {
		const texte = (t: string) => ({ root: { children: [t] } })
		expect(fusionner(texte('a'), texte('b'), texte('c'))).toEqual(texte('b'))
	})
})

describe('un côté du duel', () => {
	const vu = { ingredients: 'Rhum', nom: 'L’Ours', points: 137 }
	test('les points comptés pendant qu’on écrit restent', () =>
		expect(fusionnerChampion(vu, { ...vu, ingredients: 'Gin' }, { ...vu, points: 142 })).toEqual({
			ingredients: 'Gin',
			nom: 'L’Ours',
			points: 142,
		}))
	test('une correction s’ajoute à ce qui a été compté', () =>
		expect(fusionnerChampion(vu, { ...vu, points: 139 }, { ...vu, points: 142 }).points).toBe(144))
	test('un nouveau duel lancé entre-temps garde ses cocktails', () => {
		const neuf = { ingredients: 'Vodka', nom: 'Le Phénix', points: 1 }
		expect(fusionnerChampion(vu, { ...vu, ingredients: 'Gin' }, neuf)).toEqual(neuf)
	})
})

describe('ce que la fusion raconte', () => {
	const vu = { bouton: { lien: '/a', texte: 'A' }, liste: [{ id: 1, nom: 'x' }], resume: 'un', titre: 't' }
	const raconter = (envoye: unknown, enBase: unknown) => {
		const trace = neuve()
		fusionner(vu, envoye, enBase, trace)
		return { ailleurs: [...trace.ailleurs], conflits: [...trace.conflits] }
	}
	test('seul sur la fiche : rien', () => {
		expect(raconter({ ...vu, resume: 'deux' }, vu)).toEqual({ ailleurs: [], conflits: [] })
		// notre propre sauvegarde, dont la réponse n'est pas revenue
		expect(raconter({ ...vu, resume: 'deux' }, { ...vu, resume: 'deux' })).toEqual({ ailleurs: [], conflits: [] })
		expect(raconter({ ...vu, resume: '' }, { ...vu, resume: null })).toEqual({ ailleurs: [], conflits: [] })
	})
	test('la même case des deux côtés', () =>
		expect(raconter({ ...vu, resume: 'ici' }, { ...vu, resume: 'là' })).toEqual({ ailleurs: [], conflits: ['resume'] }))
	test('une case changée ailleurs, que l’écran ne montre pas', () => {
		expect(raconter({ ...vu, titre: 'T' }, { ...vu, bouton: { lien: '/a', texte: 'B' } })).toEqual({
			ailleurs: ['bouton.texte'],
			conflits: [],
		})
		expect(raconter({ ...vu, titre: 'T' }, { ...vu, liste: [...vu.liste, { id: 2, nom: 'y' }] }).ailleurs).toEqual([
			'liste',
		])
	})
	test('une ligne enlevée ici pendant qu’on la réécrit là-bas : on le dit', () =>
		expect(raconter({ ...vu, liste: [] }, { ...vu, liste: [{ id: 1, nom: 'réécrit' }] }).conflits).toEqual(['liste']))
	test('rangées ailleurs, réécrites ici : l’ordre de l’un et les mots de l’autre', () => {
		const l = (...ids: number[]) => ids.map(id => ({ id, nom: `n${id}` }))
		const ici = [{ id: 1, nom: 'réécrit' }, { id: 9, nom: 'neuve' }, ...l(2, 3)]
		expect(fusionner(l(1, 2, 3), ici, l(3, 1, 2))).toEqual([...l(3), ...ici.slice(0, 2), ...l(2)])
		// rangées ici : c'est notre ordre qui compte
		expect(fusionner(l(1, 2, 3), l(2, 1, 3), l(3, 1, 2))).toEqual(l(2, 1, 3))
	})
	test('écrit sur un cocktail qui n’est plus là : ça ne disparaît pas sans rien dire', () => {
		const duel = { ingredients: 'Rhum', nom: 'L’Ours', points: 3 }
		const [change, intact] = [neuve(), neuve()]
		fusionnerChampion(duel, { ...duel, ingredients: 'Gin' }, { ...duel, nom: 'L’Ours blanc' }, change, 'gauche')
		fusionnerChampion(duel, duel, { ...duel, nom: 'L’Ours blanc' }, intact, 'gauche')
		expect([...change.perdus]).toEqual(['gauche'])
		expect(intact.perdus.size).toBe(0)
	})
	test('une case porte le nom qu’on lit dans l’admin', () => {
		const fields = [
			{ fields: [{ label: 'En bref', name: 'resume', type: 'text' }], type: 'row' },
			{
				fields: [
					{ fields: [{ label: 'Mots', name: 'texte', type: 'text' }], label: false, name: 'bouton', type: 'group' },
				],
				label: 'Le bouton',
				type: 'collapsible',
			},
		] as Parameters<typeof nommer>[0]
		expect(['resume', 'bouton.texte', 'bouton', 'inconnu'].map(c => nommer(fields, c))).toEqual([
			'En bref',
			'Mots',
			'Le bouton',
			'inconnu',
		])
	})
})
