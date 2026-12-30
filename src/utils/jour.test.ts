import { expect, test } from 'bun:test'
import { lireJour } from './jour'

const lire = (t: string) => lireJour(t, '2026-12-30')

test('un jour se tape comme on l’écrit', () => {
	for (const t of [
		'16/1',
		'16/01',
		'16.01.2027',
		'16-1-27',
		'16 01 2027',
		'16 janvier',
		'16 janv.',
		'Sam. 16 janv. 2027',
	])
		expect([t, lire(t)]).toEqual([t, '2027-01-16'])
	expect(lire('1er février')).toBe('2027-02-01')
	expect(lire('15 août 2027')).toBe('2027-08-15')
	expect(lire('3 juil')).toBe('2027-07-03')
})
test('sans année, le prochain à venir', () => {
	expect(lire('31/12')).toBe('2026-12-31')
	expect(lire('30/12')).toBe('2026-12-30')
	expect(lire('29/12')).toBe('2027-12-29')
})
test('ce qu’on ne comprend pas ne devient pas une date', () => {
	for (const t of ['', 'samedi', '31/2', '12/13', '5 jui', '5 truc', '16', '45/1/2027'])
		expect([t, lire(t)]).toEqual([t, null])
})
