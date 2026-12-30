import { describe, expect, test } from 'bun:test'
import { abreger, lettres, lier, sansEtoiles } from './lettres'

const rouges = (t: string) =>
	lettres(t)
		.filter(m => m.rouge)
		.map(m => m.texte)

describe('les lettres rouges', () => {
	test('celles qu’on a marquées d’une étoile', () =>
		expect(rouges('*L*a *T*averne des Aventuriers')).toEqual(['L', 'T']))
	test('à défaut, toutes les capitales', () => expect(rouges('Les Événements')).toEqual(['L', 'É']))
	test('une étoile de renvoi n’ouvre rien', () => expect(sansEtoiles('jeu de rôle*')).toBe('jeu de rôle*'))
	test('aucune lettre ne se perd', () => {
		for (const t of ['*L*a *T*averne', 'Quiz !', '**D**uel du mois', ''])
			expect(
				lettres(t)
					.map(m => m.texte)
					.join('')
			).toBe(lier(sansEtoiles(t)))
	})
})

describe('abréger', () => {
	test('un texte court reste entier', () => expect(abreger('Deux  mots')).toBe('Deux mots'))
	test('un long texte s’arrête entre deux mots', () => {
		const court = abreger('mot '.repeat(100), 50)
		expect(court.length).toBeLessThanOrEqual(50)
		expect(court).toEndWith('mot…')
	})
})

test('un « ? » ou la fin d’un petit mot composé ne passe pas seul à la ligne', () => {
	expect(lier('Qui Sommes-nous ?')).toBe('Qui Sommes-\u2060nous\u00A0?')
	expect(lier('de 19 h 30 à 23 h')).toBe('de 19\u00A0h\u00A030 à 23\u00A0h')
	expect(lier('Mini-Dungeon-Quizz')).toBe('Mini-Dungeon-Quizz')
})
