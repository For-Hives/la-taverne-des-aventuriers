import { describe, expect, test } from 'bun:test'
import { couperJeu, couperNom, direPrix } from './produits'

test('le nom en grand, la précision en petit', () => {
	expect(couperNom('Sang de Chimère ( Bloody Mary )')).toEqual({ nom: 'Sang de Chimère', precision: 'Bloody Mary' })
	expect(couperNom('Blonde 5.5% (Nantes)')).toEqual({ nom: 'Blonde', precision: 'Nantes · 5,5 %' })
	expect(couperNom('(sans nom)').nom).toBe('(sans nom)')
})
test('les prix s’écrivent à la française', () => {
	expect(direPrix(9.5)).toBe('9,50 €')
	expect(direPrix(18)).toBe('18 €')
})
describe('un jeu mis en avant', () => {
	test('« Âge : … » devient un repère, le nom répété s’en va', () =>
		expect(couperJeu('Courtisans', 'COURTISANS\nNombre de joueurs : 2 à 5\nÂge : dès 10 ans\nUn jeu de cour.')).toEqual(
			{
				reperes: [
					['Joueurs', '2 à 5'],
					['Âge', 'dès 10 ans'],
				],
				texte: 'Un jeu de cour.',
			}
		))
	test('un texte simple ne change pas', () =>
		expect(couperJeu('Dixit', 'On rêve.')).toEqual({ reperes: [], texte: 'On rêve.' }))
})
