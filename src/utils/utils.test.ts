import { expect, test } from 'bun:test'
import { direHeure, lireHeure } from './heure'
import { slugifier } from './slug'

test.each([
	['20h', '20:00'],
	['20 h 30', '20:30'],
	['8:5', '08:05'],
	['19.30', '19:30'],
	['minuit', '00:00'],
	['Midi', '12:00'],
	['24h', '00:00'],
	['25h', null],
	['20h75', null],
	['ce soir', null],
	['', null],
	[null, null],
])('l’heure « %s » se lit %s', (tape, lue) => expect(lireHeure(tape)).toBe(lue))
test('l’heure se dit comme on parle', () => {
	expect(['19:30', '18:00', '00:00', null].map(direHeure)).toEqual(['19 h 30', '18 h', 'minuit', ''])
})
test('un titre devient une adresse', () => {
	expect(slugifier('Soirée Loup-Garou (Décembre 2026)')).toBe('soiree-loup-garou-decembre-2026')
	expect(slugifier('  Cœur & Âme ! ')).toBe('coeur-ame')
	expect(slugifier('🎲')).toBe('')
})
