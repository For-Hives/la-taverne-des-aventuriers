import { describe, expect, test } from 'bun:test'
import { articles, blocs, encrer, enTexte, repartir, type TexteRiche } from './riche'

const mot = (text: string, format = 0) => ({
	detail: 0,
	format,
	mode: 'normal',
	style: '',
	text,
	type: 'text',
	version: 1,
})
const paragraphe = (...children: object[]) => ({
	children,
	direction: 'ltr',
	format: '',
	indent: 0,
	type: 'paragraph',
	version: 1,
})
const saut = { type: 'linebreak', version: 1 }
const texte = (...children: object[]) =>
	({ root: { children, direction: 'ltr', format: '', indent: 0, type: 'root', version: 1 } }) as unknown as TexteRiche

describe('les textes de l’éditeur', () => {
	test('une adresse YouTube seule devient une vidéo', () =>
		expect(blocs(texte(paragraphe(mot('https://youtu.be/dQw4w9WgXcQ?t=3'))))).toEqual([
			{ id: 'dQw4w9WgXcQ', type: 'video' },
		]))
	test('un paragraphe vide disparaît', () => expect(blocs(texte(paragraphe(), paragraphe(mot('  '))))).toEqual([]))
	test('des points tapés à la main deviennent une liste', () => {
		const [bloc] = blocs(texte(paragraphe(mot('Au menu'), saut, mot('• un quiz'), saut, mot('• un duel'))))
		expect(bloc).toMatchObject({ html: '<p>Au menu</p><ul><li>un quiz</li><li>un duel</li></ul>' })
	})
	test('ce qu’on tape ne devient jamais du code', () => {
		const [bloc] = blocs(texte(paragraphe(mot('<script>alert(1)</script>'))))
		expect(bloc.type === 'texte' && bloc.html).not.toContain('<script')
	})
	test('aucun texte : rien', () => {
		expect(blocs(null)).toEqual([])
		expect(enTexte(undefined)).toBe('')
	})
	test('un paragraphe en gras ouvre un article', () => {
		const liste = blocs(texte(paragraphe(mot('Le lieu', 1)), paragraphe(mot('Nantes')), paragraphe(mot('L’heure', 1))))
		expect(articles(liste).map(a => a.length)).toEqual([2, 1])
	})
	test('le partage en deux salles garde tout, dans l’ordre', () => {
		const liste = blocs(texte(...[1, 2, 3, 4].map(n => paragraphe(mot(`Titre ${n} ${'mot '.repeat(80)}`, 1)))))
		const [a, b] = repartir(liste)
		expect([...a, ...b]).toEqual(liste)
		expect(b.length).toBeGreaterThan(0)
	})
})

test('un émoji se dessine à l’encre et ne passe pas seul à la ligne', () => {
	expect(encrer('Bravo 🎲')).toBe('Bravo\u00A0<span class="emoji" aria-hidden="true">🎲</span>')
	// la police d'encre n'a pas de mage à barbe : sans cela, un « ♂ » sort tout seul à côté de lui
	expect(encrer('🧙🏻‍♂️')).toBe('<span class="emoji" aria-hidden="true">🧙</span>')
	expect(encrer('Dès 19 h 30')).toBe('Dès 19\u00A0h\u00A030')
	expect(encrer('<a href="/x?a :b">Quoi ?</a>')).toBe('<a href="/x?a :b">Quoi\u00A0?</a>')
})
