import { describe, expect, test } from 'bun:test'
import { enDesaccord, redater, redaterTexte } from './redater'

const [avant, apres] = [new Date('2026-12-18T12:00:00Z'), new Date('2027-01-08T12:00:00Z')]

describe('refaire une soirée à une autre date', () => {
	test('la date écrite dans le texte suit, avec ses majuscules', () => {
		expect(redater('📅 Date : Vendredi 18 Decembre 2026', avant, apres)).toBe('📅 Date : Vendredi 8 Janvier 2027')
		expect(redater('rendez-vous le 18 décembre !', avant, apres)).toBe('rendez-vous le 8 janvier !')
		expect(redater('le 18 décembre', avant, new Date('2027-03-01T12:00:00Z'))).toBe('le 1er mars')
	})
	test('les autres dates et les autres nombres ne bougent pas', () => {
		for (const t of ['Fermé le 24 décembre', '18 joueurs maximum', 'dès 18 ans', 'avant le 118 décembre'])
			expect(redater(t, avant, apres)).toBe(t)
	})
	test('la mise en forme est gardée', () => {
		const texte = {
			root: {
				children: [{ children: [{ format: 1, text: '18 Décembre', type: 'text' }], type: 'paragraph', version: 1 }],
			},
		}
		expect(redaterTexte(texte, avant, apres)).toEqual({
			root: {
				children: [{ children: [{ format: 1, text: '8 Janvier', type: 'text' }], type: 'paragraph', version: 1 }],
			},
		} as never)
		expect(redaterTexte(null, avant, apres)).toBeNull()
	})
})

describe('le texte et la fiche ne disent pas la même chose', () => {
	const texte = 'Date : Vendredi 18 Decembre 2026. À partir de 19h30, au 13 rue Kervégan.'
	test('on montre ce qui est resté', () => {
		expect(enDesaccord(texte, { date: '2027-01-08T12:00:00Z', heure: '20:00' })).toEqual([
			'Vendredi 18 Decembre 2026',
			'19h30',
		])
	})
	test('rien à dire quand tout concorde, ou que le texte n’en parle pas', () => {
		expect(enDesaccord(texte, { date: '2026-12-18T12:00:00Z', heure: '19:30' })).toEqual([])
		expect(enDesaccord('Une soirée pour rire.', { date: '2026-12-18T12:00:00Z', heure: '19:30' })).toEqual([])
		expect(enDesaccord(texte, { date: null, heure: 'huit heures' })).toEqual([])
	})
	test('un programme cite tous les soirs de son mois ; seuls ceux d’un mois passé sont restés là', () => {
		const texte = 'Vendredi 4 décembre : contes. Lundi 21 décembre : loups. Fermé le 2 janvier.'
		expect(enDesaccord(texte, { date: '2026-12-01T12:00:00Z', mois: true })).toEqual([])
		expect(enDesaccord(texte, { date: '2027-01-01T12:00:00Z', mois: true })).toEqual([
			'Vendredi 4 décembre',
			'Lundi 21 décembre',
		])
	})
	test('le second soir oublié d’une soirée refaite se voit ; une date plus lointaine peut être voulue', () => {
		const deux = 'Dates : Mercredi 13 Janvier & Jeudi 17 Décembre. Fermé le 24 janvier.'
		expect(enDesaccord(deux, { date: '2027-01-13T12:00:00Z' })).toEqual(['Jeudi 17 Décembre'])
		expect(
			enDesaccord('Les 16 et 17 décembre', { autreDate: '2026-12-17T12:00:00Z', date: '2026-12-16T12:00:00Z' })
		).toEqual([])
	})
	test('un jour de semaine écrit seul, qui n’est pas celui de la soirée', () => {
		const vendredi = { date: '2027-01-22T12:00:00Z' }
		expect(enDesaccord('Rendez-vous samedi à la taverne !', vendredi)).toEqual(['samedi'])
		expect(enDesaccord('Rendez-vous vendredi.', vendredi)).toEqual([])
		expect(enDesaccord('Ouvert du mardi au samedi, et chaque dimanche. Fermé le lundi.', vendredi)).toEqual([])
		expect(enDesaccord('Tous les samedis', vendredi)).toEqual([])
		expect(enDesaccord('Inscriptions avant jeudi, ou jusqu’à mercredi.', vendredi)).toEqual([])
	})
})
