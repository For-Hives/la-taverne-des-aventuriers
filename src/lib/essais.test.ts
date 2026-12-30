import { expect, test } from 'bun:test'
import { noterEssai, oublierEssais, tropDEssais } from './essais'

test('dix mots de passe faux, puis il faut attendre dix minutes', () => {
	for (let i = 0; i < 10; i++) {
		expect(tropDEssais('1.2.3.4', 1000)).toBe(false)
		noterEssai('1.2.3.4', 1000)
	}
	expect(tropDEssais('1.2.3.4', 2000)).toBe(true)
	expect(tropDEssais('5.6.7.8', 2000)).toBe(false)
	expect(tropDEssais('1.2.3.4', 1000 + 10 * 60_000)).toBe(false)
})
test('entrer remet le compteur à zéro', () => {
	for (let i = 0; i < 10; i++) noterEssai('9.9.9.9', 1000)
	oublierEssais('9.9.9.9')
	expect(tropDEssais('9.9.9.9', 1000)).toBe(false)
})
