import type { Page } from '@playwright/test'
import { expect, test } from '../outils'

/** Les machines de test n'ont pas de carte graphique : on y force la carte animée, là où c'est elle qu'on vérifie. */
const forcerLaCarte = (page: Page) =>
	page.addInitScript(() => {
		const vrai = WebGL2RenderingContext.prototype.getParameter
		WebGL2RenderingContext.prototype.getParameter = function (nom) {
			// 0x9246 : UNMASKED_RENDERER_WEBGL
			return nom === 0x92_46 ? 'Carte graphique des tests' : vrai.call(this, nom)
		}
	})

test('sans carte graphique, le dessin fixe tout de suite, et pas de 3D à télécharger', async ({ page }) => {
	await page.goto('/')
	await expect(page.locator('html')).toHaveAttribute('data-carte', 'fixe')
	expect(await page.locator('canvas').first().getAttribute('data-engine')).toBeNull()
	await expect(page.locator('h1')).toBeVisible()
})

test('on passe d’une page à l’autre sans perdre la carte', async ({ page, viewport }) => {
	await forcerLaCarte(page)
	await page.goto('/')
	await expect(page.locator('html')).toHaveAttribute('data-carte', 'pret')
	const toile = page.locator('canvas').first()
	await expect(toile).toBeAttached()
	await toile.evaluate(c => c.setAttribute('data-temoin', '1'))
	const telephone = (viewport?.width ?? 0) < 800
	const aller = async (nom: RegExp, adresse: string) => {
		if (telephone) await page.getByRole('button', { name: 'Menu' }).click()
		await page
			.getByRole('navigation', { name: telephone ? 'Toutes les pages' : 'Menu principal' })
			.getByRole('link', { name: nom })
			.click()
		await page.waitForURL(`**${adresse}`)
		await expect(page.locator('h1')).toBeVisible()
	}
	await aller(/^carte$/i, '/carte')
	await aller(/^[ÉE]v[éèe]nements$/, '/evenements')
	await expect(page.locator('dialog[open]')).toHaveCount(0)
	await page.goBack()
	await page.waitForURL('**/carte')
	await expect(page.locator('canvas[data-temoin]')).toBeAttached()
})
test('sur un téléphone, une longue description se déplie', async ({ page, viewport }) => {
	await page.goto('/carte')
	const suite = page.getByRole('button', { name: /^Lire la suite/ })
	if ((viewport?.width ?? 0) > 800) return expect(suite).toHaveCount(0)
	const texte = page.locator('.produit-texte').first()
	const replie = (await texte.boundingBox())?.height ?? 0
	await suite.first().click()
	await expect(page.getByRole('button', { name: /^Replier/ })).toHaveAttribute('aria-expanded', 'true')
	expect((await texte.boundingBox())?.height).toBeGreaterThan(replie * 1.4)
})
test('une soirée se range dans le calendrier du téléphone', async ({ page, request }) => {
	await page.goto('/evenements')
	const lien = page.getByRole('main').locator('a[href^="/evenements/"]').first()
	const adresse = await lien.getAttribute('href')
	await lien.click()
	await page.waitForURL(`**${adresse}`)
	const ics = await request.get(`${adresse}/calendrier.ics`)
	expect(ics.headers()['content-type']).toContain('text/calendar')
	expect(await ics.text()).toMatch(/^BEGIN:VCALENDAR\r\n[\s\S]+END:VCALENDAR\r\n$/)
	expect((await request.get('/evenements/nulle-part/calendrier.ics')).status()).toBe(404)
})
test.describe('sans JavaScript', () => {
	test.use({ javaScriptEnabled: false })
	test('tout se lit quand même', async ({ page }) => {
		for (const chemin of ['/', '/carte', '/evenements']) {
			await page.goto(chemin)
			await expect(page.locator('h1')).toBeVisible()
			await expect(page.locator('h2').first()).toBeVisible()
		}
	})
})
test.describe('avec les animations réduites', () => {
	test.use({ contextOptions: { reducedMotion: 'reduce' } })
	test('la carte ne bouge pas', async ({ page }) => {
		await page.goto('/')
		await expect(page.locator('h1')).toBeVisible()
		// une couleur qui se fond n'est pas un mouvement
		const mouvements = await page.evaluate(() =>
			document
				.getAnimations()
				.filter(a => a.playState === 'running')
				.map(a => (a instanceof CSSTransition ? a.transitionProperty : 'animation'))
				.filter(nom => !nom.endsWith('color'))
		)
		expect(mouvements).toEqual([])
	})
})
test('au clavier, on saute directement au contenu', async ({ page }) => {
	await page.goto('/carte')
	await page.keyboard.press('Tab')
	const premier = page.locator(':focus')
	await expect(premier).toHaveAttribute('href', '#contenu')
	await expect(premier).toBeVisible()
})
