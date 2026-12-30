import { describe, expect, test } from 'bun:test'
import { direDate } from './agenda'
import { avecFin } from './lettres'

describe('le titre d’une soirée dans Google', () => {
	const fins = [' à Nantes, 18 novembre 2026', ' à Nantes, 18 nov. 2026', ', 18 novembre 2026', ', 18 nov. 2026']
	test('un nom court garde la ville et la date entière', () =>
		expect(avecFin('Soirée Loup Garou !', fins)).toBe('Soirée Loup Garou à Nantes, 18 novembre 2026'))
	test('un nom long raccourcit la fin avant d’être coupé', () => {
		expect(avecFin('Soiree Decouverte de Jeux de Société', fins)).toBe(
			'Soiree Decouverte de Jeux de Société à Nantes, 18 nov. 2026'
		)
		expect(avecFin('Soiree Decouverte de Jeux de Société Anciens', fins)).toBe(
			'Soiree Decouverte de Jeux de Société Anciens, 18 novembre 2026'
		)
		expect(avecFin('mot '.repeat(30), fins).length).toBeLessThanOrEqual(62)
	})
	test('le premier du mois', () => {
		const options = { day: 'numeric', month: 'long' } as const
		expect(direDate('2025-03-01T12:00:00Z', options)).toBe('1er mars')
		expect(direDate('2025-03-21T12:00:00Z', options)).toBe('21 mars')
	})
})
