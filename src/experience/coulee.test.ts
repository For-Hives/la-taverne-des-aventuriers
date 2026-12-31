import { expect, test } from 'bun:test'
import { mouler, type Titre } from './coulee'

/** Deux bâtons de 6 points de large, un rouge puis un brun. */
const baton = (x: number) => ({ alpha: new Uint8Array(6 * 40).fill(255), h: 40, l: 6, x, y: 20 })
const titre: Titre = {
	base: 40,
	cases: [
		{ b: 60, d: 26, g: 20, h: 20, rang: 0, rouge: true, trait: 1 },
		{ b: 60, d: 66, g: 60, h: 20, rang: 1, rouge: false, trait: 2 },
	],
	d: 1,
	em: 40,
	h: 80,
	l: 100,
	traits: [baton(20), baton(60)],
}
const { donnees, duree, h, l } = mouler(titre)
const lire = (x: number, y: number) => donnees.slice((y * l + x) * 4, (y * l + x) * 4 + 4)

test('la cire couvre chaque lettre, et elle seule', () => {
	expect([l, h, donnees.length]).toEqual([100, 80, 100 * 80 * 4])
	expect(lire(23, 40)[1]).toBeGreaterThan(0)
	expect(lire(45, 40)[1]).toBeLessThan(0)
})

test('elle suit l’ordre des lettres et descend le long du trait', () => {
	expect(lire(23, 22)[0]).toBeLessThan(lire(23, 55)[0])
	expect(lire(23, 22)[0]).toBeLessThan(lire(63, 22)[0])
	expect(lire(63, 55)[0]).toBeLessThan(duree)
})

test('chaque lettre garde sa couleur', () => {
	expect(lire(23, 40)[2]).toBe(1)
	expect(lire(63, 40)[2]).toBe(0)
})
