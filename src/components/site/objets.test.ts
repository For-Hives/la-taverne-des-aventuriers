import { expect, test } from 'bun:test'
import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { DECORS, type NomObjet, OBJETS } from './objets'

const dessines = readdirSync(join(import.meta.dir, '../../../public/assets/objets')).map(f => f.replace('.webp', ''))

test('chaque objet a son dessin, et chaque dessin son objet', () => {
	expect(dessines.toSorted()).toEqual(Object.keys(OBJETS).toSorted())
})

test('une pièce ne montre jamais deux fois le même objet', () => {
	for (const [nom, objets] of Object.entries(DECORS)) expect(new Set<NomObjet>(objets).size, nom).toBe(objets.length)
})

test('aucun dessin n’est oublié', () => {
	const places = new Set<string>(Object.values(DECORS).flat())
	expect(Object.keys(OBJETS).filter(nom => !places.has(nom))).toEqual([])
})
