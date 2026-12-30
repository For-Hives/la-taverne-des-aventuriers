import { readFileSync } from 'node:fs'
import { derouler, expect, PAGES, test } from '../outils'

const SITE = 'https://latavernedesaventuriers.fr'

// la carte dessinée ne bouge pas ici : parcours.spec.ts la regarde en mouvement
test.use({ contextOptions: { reducedMotion: 'reduce' } })

for (const chemin of PAGES)
	test(`${chemin} : entière, lisible, sans débordement`, async ({ page }) => {
		const reponse = await page.goto(chemin)
		expect(reponse?.status()).toBe(200)
		await expect(page.locator('h1')).toHaveCount(1)
		await expect(page.locator('h1')).toBeVisible()
		await derouler(page)
		await page.waitForLoadState('networkidle')

		const etat = await page.evaluate(() => ({
			deborde: document.documentElement.scrollWidth - innerWidth,
			cassees: [...document.images].filter(i => i.complete && !i.naturalWidth).map(i => i.currentSrc),
			sansTexte: [...document.images].filter(i => !i.hasAttribute('alt')).map(i => i.src),
			titres: [...document.querySelectorAll('h1,h2,h3,h4')]
				.filter(t => t.checkVisibility())
				.map(t => Number(t.tagName[1])),
			doublons: [...document.querySelectorAll('[id]')].map(e => e.id).filter((id, i, t) => t.indexOf(id) !== i),
		}))
		expect(etat.deborde, 'débordement').toBeLessThanOrEqual(0)
		expect(etat.cassees, 'images cassées').toEqual([])
		expect(etat.sansTexte, 'images sans alt').toEqual([])
		expect(etat.doublons, 'identifiants en double').toEqual([])
		// on ne saute pas un niveau de titre
		etat.titres.reduce((avant, n) => {
			expect(n - avant, `titres ${etat.titres.join(' ')}`).toBeLessThanOrEqual(1)
			return n
		}, 0)
	})

test.describe('pour les moteurs de recherche', () => {
	test.use({ javaScriptEnabled: false })
	test('chaque page a son titre, sa description, son adresse de référence', async ({ page }) => {
		const vus = new Set<string>()
		for (const chemin of PAGES) {
			await page.goto(chemin)
			const titre = await page.title()
			expect(titre.length, chemin).toBeGreaterThan(10)
			expect(vus.has(titre), `titre répété : ${titre}`).toBe(false)
			vus.add(titre)
			const description = await page.locator('meta[name=description]').getAttribute('content')
			expect(description?.length ?? 0, `${chemin} : ${description}`).toBeGreaterThan(50)
			expect(description?.length ?? 0, `${chemin} : ${description}`).toBeLessThanOrEqual(165)
			await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
				'href',
				chemin === '/' ? SITE : `${SITE}${chemin}`
			)
			await expect(page.locator('meta[property="og:image"]').first()).toHaveAttribute('content', /^https:/)
			for (const json of await page.locator('script[type="application/ld+json"]').allTextContents())
				expect(() => JSON.parse(json)).not.toThrow()
			expect(await page.locator('meta[name=robots][content*=noindex]').count(), chemin).toBe(0)
		}
	})
})

test('une soirée : titre entier sur Google, affiche entière quand on la partage', async ({ page }) => {
	await page.goto('/evenements/soiree-loup-garou-decembre26')
	await expect(page).toHaveTitle('Soiree Loup Garou à Nantes, 21 décembre 2026')
	await expect(page.locator('meta[property="og:image:width"]')).toHaveAttribute('content', '1200')
	const image = await page.locator('meta[property="og:image"]').getAttribute('content')
	const chemin = new URL(image ?? '').pathname
	expect((await page.request.get(chemin)).headers()['content-type']).toBe('image/jpeg')
	expect((await page.request.head(chemin)).status()).toBe(200)
})
test('les adresses de l’ancien site répondent encore', async ({ request }) => {
	// relevées sur son sitemap le 30 décembre 2026
	const anciennes = readFileSync('tests/outils/anciennes-adresses.txt', 'utf8').trim().split('\n')
	expect(anciennes).toHaveLength(119)
	const plan = await (await request.get('/sitemap.xml')).text()
	const actuelles = [...plan.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1].replace(SITE, '') || '/')
	const reponses = await Promise.all(
		[...new Set([...anciennes, ...actuelles])].map(async a => [a, (await request.get(a)).status()] as const)
	)
	expect(reponses.filter(([, statut]) => statut !== 200)).toEqual([])
	for (const [avant, apres] of [
		['/battle', '/battle/cocktails'],
		['/soirees', '/evenements'],
	]) {
		const r = await request.get(avant, { maxRedirects: 0 })
		expect(r.status(), avant).toBe(308)
		expect(r.headers().location, avant).toBe(apres)
	}
})
test('une page inconnue le dit, et ramène à la maison', async ({ page }) => {
	for (const chemin of ['/nulle-part', '/evenements/nulle-part', '/battle/biere']) {
		const r = await page.goto(chemin)
		expect(r?.status(), chemin).toBe(404)
		await expect(page.locator('h1')).toBeVisible()
	}
	await page.getByRole('main').getByRole('link', { name: 'Revenir à la taverne' }).click()
	await page.waitForURL(/\/$/)
})
test('ouvert, robots.txt invite Google mais pas dans l’admin', async ({ request }) => {
	const texte = await (await request.get('/robots.txt')).text()
	expect(texte).toContain('Disallow: /admin')
	expect(texte).toContain(`${SITE}/sitemap.xml`)
	const robots = async (host: string) => (await request.get('/', { headers: { host } })).headers()['x-robots-tag']
	expect(await robots(new URL(SITE).host)).toBeUndefined()
	// la même page à une autre adresse serait un doublon
	expect(await robots('ltda.andy-cinquin.fr')).toContain('noindex')
})
test('un visiteur ne lit pas les fiches de l’admin', async ({ request }) => {
	for (const chemin of ['/api/evenements', '/api/equipe', '/api/produits', '/api/globals/pratique'])
		expect((await request.get(chemin)).status(), chemin).toBe(403)
	expect(
		(await request.post('/api/taverne/point', { data: { cote: 'gauche', duel: 'cocktails', plus: 1 } })).status()
	).toBe(401)
	// l'aperçu des brouillons demande d'être connecté
	expect((await request.get('/evenements?apercu=1')).status()).toBe(200)
})
