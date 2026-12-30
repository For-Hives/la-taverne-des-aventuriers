import { describe, expect, test } from 'bun:test'
import { direPlage, etatDe, type Horaires, horsHoraires, jourDe, plageDu, semaine } from './horaires'

const soir = { a: '01:00', de: '18:00', ouvert: true }
const h: Horaires = {
	exceptions: [
		{ du: '2027-01-05T12:00:00Z', motif: 'Inventaire', ouvert: false },
		{ au: '2027-02-10T12:00:00Z', du: '2027-02-01T12:00:00Z', motif: 'Vacances', ouvert: false },
	],
	horaires: {
		dimanche: { a: '22:00', de: '15:00', ouvert: true },
		jeudi: soir,
		lundi: { ouvert: false },
		mardi: soir,
		mercredi: soir,
		samedi: { a: '02:00', de: '15:00', ouvert: true },
		vendredi: soir,
	},
}

describe('ouvert ou fermé', () => {
	test('pendant le service', () =>
		expect(etatDe(h, new Date('2026-12-30T19:00:00Z'))).toEqual({ ferme: '01:00', ouvert: true }))
	test('après minuit, la soirée de la veille court encore', () => {
		expect(etatDe(h, new Date('2026-12-30T23:30:00Z')).ouvert).toBe(true)
		expect(etatDe(h, new Date('2026-12-31T00:00:00Z')).ouvert).toBe(false)
	})
	test('avant l’ouverture : aujourd’hui, demain, ou le nom du jour', () => {
		expect(etatDe(h, new Date('2026-12-30T10:00:00Z')).prochaine?.quand).toBe('aujourd’hui')
		expect(etatDe(h, new Date('2027-01-11T10:00:00Z')).prochaine?.quand).toBe('demain')
		expect(etatDe(h, new Date('2027-01-04T10:00:00Z')).prochaine).toEqual({
			heure: '18:00',
			jour: '2027-01-06',
			quand: 'mercredi',
		})
	})
	test('un jour fermé exceptionnellement dit pourquoi', () =>
		expect(etatDe(h, new Date('2027-01-05T19:00:00Z'))).toMatchObject({ motif: 'Inventaire', ouvert: false }))
	test('ouvert un soir au milieu des congés, dans un ordre comme dans l’autre', () => {
		const conges = { au: '2027-01-09T12:00:00Z', du: '2026-12-29T12:00:00Z', motif: 'Congés', ouvert: false }
		const soiree = { a: '23:30', de: '10:00', du: '2026-12-30T12:00:00Z', motif: 'Réveillon', ouvert: true }
		for (const exceptions of [
			[conges, soiree],
			[soiree, conges],
		]) {
			expect(plageDu('2026-12-30', { ...h, exceptions }).motif).toBe('Réveillon')
			expect(plageDu('2026-12-31', { ...h, exceptions }).motif).toBe('Congés')
		}
		const corrige = { ...soiree, motif: 'Finalement fermé', ouvert: false }
		expect(plageDu('2026-12-30', { exceptions: [soiree, corrige] }).motif).toBe('Finalement fermé')
	})
	test('une longue fermeture annonce la date du retour', () =>
		expect(etatDe(h, new Date('2027-02-01T19:00:00Z')).prochaine?.quand).toBe('11 février'))
	test('sans aucun horaire, fermé, sans rien promettre', () =>
		expect(etatDe({}, new Date())).toEqual({ motif: undefined, ouvert: false }))
})

describe('la semaine', () => {
	test('compte sept jours, dont un seul aujourd’hui', () => {
		const jours = semaine(h, new Date('2027-01-05T12:00:00Z'))
		expect(jours).toHaveLength(7)
		expect(jours.filter(j => j.aujourdhui).map(j => j.jour)).toEqual(['mardi'])
		expect(jours[1].motif).toBe('Inventaire')
	})
	test('les plages se disent comme on parle', () => {
		expect(direPlage(soir)).toBe('18 h à 1 h')
		expect(direPlage({ a: '00:00', de: '18:30', ouvert: true })).toBe('18 h 30 à minuit')
		expect(direPlage(plageDu('2027-01-04', h))).toBe('Fermé')
	})
})

test('le jour est celui de Nantes, pas celui du serveur', () =>
	expect(jourDe(new Date('2026-12-30T23:30:00Z'))).toBe('2026-12-31'))

test('une soirée quand la taverne est fermée se remarque', () => {
	expect(horsHoraires('2027-01-11', '20:00', h)).toBe('Le lundi, la taverne est fermée.')
	expect(horsHoraires('2027-02-03', '20:00', h)).toBe('La taverne est fermée le 3 février (Vacances).')
	expect(horsHoraires('2027-01-13', '12:00', h)).toContain('À 12 h, la taverne n’est pas ouverte')
	for (const heure of ['18:00', '20:30', '00:30', null]) expect(horsHoraires('2027-01-13', heure, h)).toBeNull()
})
