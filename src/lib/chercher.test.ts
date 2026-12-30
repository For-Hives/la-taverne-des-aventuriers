import { expect, test } from 'bun:test'
import { correspond } from './chercher'

test('on cherche comme on parle', () => {
	expect(correspond('La Mordue Cidres', 'cidre mordue')).toBe(true)
	expect(correspond('Ambrée Bières à la pression', 'bière pression')).toBe(true)
	expect(correspond('Côtes du Rhône Vins rouges', 'vin rouge')).toBe(true)
	expect(correspond('Le dévoreur', 'devoreurs')).toBe(true)
	expect(correspond('Feu du Dragon', 'feu licorne')).toBe(false)
	expect(correspond('Feu du Dragon', '')).toBe(true)
})
