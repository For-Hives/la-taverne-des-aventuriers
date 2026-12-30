import { describe, expect, test } from 'bun:test'
import { agenda, calendrier, debutDe, finDe, sansDate, titrePour } from './agenda'

const s = (titre: string, date: string, plus = {}) => ({ date: `${date}T12:00:00.000Z`, genre: 'quiz', titre, ...plus })
const titres = (l: { titre: string }[]) => l.map(e => e.titre)

describe('l’agenda', () => {
	const liste = [
		s('hier', '2026-12-29'),
		s('ce soir', '2026-12-30'),
		s('après', '2027-02-02', { aLaUne: true }),
		s('bientôt', '2027-01-08'),
		s('décembre', '2026-12-01', { genre: 'programme' }),
		s('novembre', '2026-11-01', { genre: 'programme' }),
	]
	test('la soirée du jour compte jusqu’à minuit, à l’heure de Nantes', () => {
		expect(titres(agenda(liste, new Date('2026-12-30T22:59:00Z')).aVenir)).toEqual(['ce soir', 'bientôt', 'après'])
		expect(titres(agenda(liste, new Date('2026-12-30T23:01:00Z')).aVenir)).toEqual(['bientôt', 'après'])
	})
	test('le programme vaut tout son mois, puis rejoint les archives', () => {
		const decembre = agenda(liste, new Date('2026-12-30T12:00:00Z'))
		expect(decembre.programme?.titre).toBe('décembre')
		expect(titres(decembre.passees)).toEqual(['hier', 'novembre'])
		expect(agenda(liste, new Date('2027-01-02T12:00:00Z')).programme).toBeNull()
	})
	test('jouée deux soirs, une soirée n’est passée qu’après le second', () => {
		const deux = [s('initiation', '2026-12-16', { autreDate: '2026-12-17T12:00:00.000Z' })]
		expect(titres(agenda(deux, new Date('2026-12-17T20:00:00Z')).aVenir)).toEqual(['initiation'])
		expect(titres(agenda(deux, new Date('2026-12-18T10:00:00Z')).passees)).toEqual(['initiation'])
	})
	test('la une disparaît quand elle est passée', () => {
		expect(agenda(liste, new Date('2026-12-30T12:00:00Z')).une?.titre).toBe('après')
		expect(agenda(liste, new Date('2027-02-03T12:00:00Z')).une).toBeNull()
	})
	test('rien à venir : tout est dans les archives', () => {
		const vide = agenda(liste, new Date('2028-01-01T12:00:00Z'))
		expect(vide.aVenir).toEqual([])
		expect(vide.passees).toHaveLength(liste.length)
	})
})

describe('l’heure de début', () => {
	test('suit l’heure d’hiver et l’heure d’été', () => {
		expect(debutDe({ date: '2026-12-21T12:00:00Z', heure: '19:30' })).toBe('2026-12-21T19:30:00+01:00')
		expect(debutDe({ date: '2026-07-21T12:00:00Z', heure: '19:30' })).toBe('2026-07-21T19:30:00+02:00')
	})
	test('sans heure, le jour seul', () => expect(debutDe({ date: '2026-12-21T12:00:00Z' })).toBe('2026-12-21'))
})

describe('les titres datés', () => {
	test.each([
		['Mini-Dungeon-Quizz-Novembre2026', 'Mini-Dungeon-Quizz'],
		['Soiree Loup Garou (Aout 2026)', 'Soiree Loup Garou'],
		['Soirée Quiz Kaamelott', 'Soirée Quiz Kaamelott'],
		['Décembre', 'Décembre'],
	])('« %s » → « %s »', (avant, apres) => expect(sansDate(avant)).toBe(apres))
	test('une soirée refaite perd son ancien mois, un programme prend le nouveau', () => {
		const janvier = new Date('2027-01-15T12:00:00Z')
		expect(titrePour('Soirée Quiz (Octobre)', janvier)).toBe('Soirée Quiz')
		expect(titrePour('Programmation Decembre 2026 - La Taverne', janvier)).toBe(
			'Programmation Janvier 2027 - La Taverne'
		)
	})
})

describe('le fichier pour le calendrier', () => {
	const base = {
		date: '2027-01-15T12:00:00Z',
		id: 7,
		lieu: 'Nantes, centre',
		lien: 'https://x.fr/a',
		resume: 'Une\nsoirée ; belle',
		titre: 'Quiz',
	}
	test('commence à l’heure, en temps universel', () => {
		const ics = calendrier({ ...base, heure: '19:30' })
		expect(ics).toContain('DTSTART:20270115T183000Z\r\nDURATION:PT3H\r\n')
		expect(ics).toContain('LOCATION:Nantes\\, centre\r\n')
		expect(ics).toContain('Une\\nsoirée \\; belle')
	})
	test('sans heure, toute la journée', () => expect(calendrier(base)).toContain('DTSTART;VALUE=DATE:20270115\r\n'))
	test('aucune ligne ne dépasse 75 octets', () => {
		const ics = calendrier({ ...base, resume: 'é'.repeat(400) })
		for (const ligne of ics.split('\r\n')) expect(Buffer.byteLength(ligne)).toBeLessThanOrEqual(75)
		expect(ics.replace(/\r\n /g, '')).toContain('é'.repeat(400))
	})
})

describe('la fin et le second soir', () => {
	test('une fin après minuit tombe le lendemain', () => {
		const date = '2026-12-31T12:00:00.000Z'
		expect(finDe({ date, fin: '22:30', heure: '19:30' })).toBe('2026-12-31T22:30:00+01:00')
		expect(finDe({ date, fin: '01:00', heure: '20:00' })).toBe('2027-01-01T01:00:00+01:00')
	})
	test('le calendrier du téléphone reçoit les deux soirs, avec leur fin', () => {
		const ics = calendrier({
			autreDate: '2026-12-17T12:00:00.000Z',
			date: '2026-12-16T12:00:00.000Z',
			fin: '22:30',
			heure: '19:30',
			id: 7,
			lien: 'https://exemple.fr',
			lieu: 'Ici',
			resume: '',
			titre: 'Initiation',
		})
		expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(2)
		expect(ics).toContain('DTSTART:20261217T183000Z')
		expect(ics).toContain('DTEND:20261217T213000Z')
		expect(new Set(ics.match(/^UID:.*/gm)).size).toBe(2)
	})
})
