import { describe, expect, test } from 'bun:test'
import { empreinte, estLectureInterne, estOuvert, suiteSure } from './portier'

describe('la porte', () => {
	test('après le mot de passe, on reste sur ce site', () => {
		expect(suiteSure('/carte?a=1')).toBe('/carte?a=1')
		for (const piege of ['https://ailleurs.fr/', '//ailleurs.fr', '/\\ailleurs.fr', 'javascript:alert(1)', null, 42])
			expect(suiteSure(piege)).toBe('/')
	})
	test('seuls la page d’entrée et ses dessins sont ouverts', () => {
		for (const ouvert of ['/entrer', '/robots.txt', '/api/health', '/assets/icons/favicon.svg'])
			expect(estOuvert(ouvert)).toBe(true)
		for (const ferme of [
			'/',
			'/entrer/x',
			'/admin',
			'/api/medias',
			'/api/health/../medias',
			'/assets/dessins/nain.webp',
		])
			expect(estOuvert(ferme)).toBe(false)
	})
	test('l’optimiseur d’images relit ses originaux, et rien d’autre', () => {
		const [interne, dehors] = [new Headers(), new Headers({ host: 'ltda.andy-cinquin.fr' })]
		expect(estLectureInterne('/api/medias/file/affiche.webp', interne)).toBe(true)
		expect(estLectureInterne('/api/medias/file/affiche.webp', dehors)).toBe(false)
		for (const autre of ['/', '/admin', '/api/medias', '/api/equipe', '/assets/../admin'])
			expect(estLectureInterne(autre, interne)).toBe(false)
	})
	test('le cookie ne contient pas le mot de passe', async () => {
		expect(await empreinte('sésame')).toMatch(/^[0-9a-f]{64}$/)
		expect(await empreinte('sésame')).not.toBe(await empreinte('Sésame'))
		const avant = process.env.PAYLOAD_SECRET
		const un = await empreinte('sésame')
		process.env.PAYLOAD_SECRET = 'un autre'
		const deux = await empreinte('sésame')
		process.env.PAYLOAD_SECRET = avant ?? ''
		expect(un).not.toBe(deux)
	})
})
