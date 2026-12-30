import { FERME, MOT_DE_PASSE } from '../outils/reglages'
import { expect, PAGES, test } from './outils'

/** Tant que le site est fermé, rien ne sort sans le mot de passe, et aucun robot n'est le bienvenu. */
test('chaque page demande le mot de passe', async ({ request }) => {
	for (const chemin of [...PAGES, '/admin', '/sitemap.xml', '/evenements/x']) {
		const r = await request.get(chemin, { maxRedirects: 0 })
		if (chemin.includes('.')) expect(r.status(), chemin).toBe(401)
		else {
			expect(r.status(), chemin).toBe(307)
			expect(r.headers().location, chemin).toBe(`/entrer?suite=${encodeURIComponent(chemin)}`)
		}
		expect(r.headers()['x-robots-tag'], chemin).toContain('noindex')
	}
})
test('les images, les données et l’optimiseur aussi', async ({ request }) => {
	for (const chemin of [
		'/api/medias',
		'/api/medias/file/logo-de-la-taverne.webp',
		'/assets/dessins/nain.webp',
		'/_next/image?url=%2Fassets%2Fdessins%2Fnain.webp&w=640&q=75',
	]) {
		const r = await request.get(chemin, { maxRedirects: 0 })
		expect([307, 401], chemin).toContain(r.status())
	}
})
test('robots.txt refuse tout, le contrôle de santé répond', async ({ request }) => {
	expect(await (await request.get('/robots.txt')).text()).toMatch(/Disallow: \/\s*$/m)
	expect((await request.get('/api/health')).status()).toBe(200)
})
test('un en-tête ajouté à la main n’ouvre rien', async ({ request }) => {
	const r = await request.get('/', {
		headers: { 'x-apercu': '1', 'x-middleware-subrequest': 'src/proxy:src/proxy:src/proxy:src/proxy:src/proxy' },
		maxRedirects: 0,
	})
	expect(r.status()).toBe(307)
})
test('un mauvais mot de passe reste dehors, le bon mène à la page demandée', async ({ page }) => {
	await page.goto('/carte')
	await expect(page.getByRole('heading', { level: 1 })).toHaveText(/porte est close/)
	const champ = page.getByLabel(/mot de passe/i)
	await champ.fill('ouvre-toi')
	await champ.press('Enter')
	await expect(page.getByText('Ce n’est pas le bon mot de passe.')).toBeVisible()
	await champ.fill(MOT_DE_PASSE)
	await champ.press('Enter')
	await page.waitForURL('**/carte')
	const cookie = (await page.context().cookies()).find(c => c.name === 'taverne_entree')
	expect(cookie).toMatchObject({ httpOnly: true, secure: true })
	expect(cookie?.value).not.toContain(MOT_DE_PASSE)
	// une fois entré, les images passées par l'optimiseur s'affichent
	for (const image of [
		'/_next/image?url=%2Fassets%2Fdessins%2Fnain.webp&w=640&q=75',
		'/_next/image?url=%2Fapi%2Fmedias%2Ffile%2Flogo-de-la-taverne.webp&w=640&q=75',
	])
		expect(await page.evaluate(async i => (await fetch(i)).status, image), image).toBe(200)
	// un robot qui passerait quand même la porte lirait encore « noindex »
	await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', /noindex/)
})
test('le lien de retour ne mène jamais ailleurs', async ({ page }) => {
	await page.goto('/entrer?suite=https://ailleurs.example/')
	await page.getByLabel(/mot de passe/i).fill(MOT_DE_PASSE)
	await page.getByLabel(/mot de passe/i).press('Enter')
	await page.waitForURL(`${FERME}/`)
})
test('sur téléphone, la page d’entrée tient dans l’écran', async ({ page }) => {
	await page.setViewportSize({ height: 844, width: 390 })
	await page.goto('/')
	const boite = await page.getByRole('button', { name: 'Montrer' }).boundingBox()
	expect((boite?.x ?? 999) + (boite?.width ?? 999)).toBeLessThanOrEqual(390)
})
