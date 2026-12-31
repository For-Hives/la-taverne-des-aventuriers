import type { Page } from '@playwright/test'
import { derouler, expect, test } from '../outils'

/** Les machines de test n'ont pas de carte graphique : la cire s'y croit sur une vraie, la carte du fond reste fixe. */
const forcerLaCire = (page: Page) =>
	page.addInitScript(() => {
		const vrai = WebGL2RenderingContext.prototype.getParameter
		WebGL2RenderingContext.prototype.getParameter = function (nom) {
			const cire = (this.canvas as HTMLCanvasElement).className === 'cire-toile'
			return cire && nom === 0x92_46 ? 'Carte graphique des tests' : vrai.call(this, nom)
		}
	})

/** Les objets posés sur un mot ou sortis de l'écran, et ceux qu'un lecteur d'écran annoncerait. */
const relever = (page: Page) =>
	page.evaluate(() => {
		const mots: [DOMRect, string][] = []
		for (const salle of document.querySelectorAll('main .salle')) {
			const noeuds = document.createTreeWalker(salle, NodeFilter.SHOW_TEXT)
			const portee = document.createRange()
			while (noeuds.nextNode()) {
				const texte = noeuds.currentNode.textContent?.trim()
				if (!texte) continue
				const replie = noeuds.currentNode.parentElement?.closest('.produit-texte')?.getBoundingClientRect()
				portee.selectNodeContents(noeuds.currentNode)
				for (const r of portee.getClientRects())
					if (r.width > 2 && (!replie || r.top < replie.bottom)) mots.push([r, texte.slice(0, 30)])
			}
		}
		const fautes: string[] = []
		for (const objet of document.querySelectorAll<HTMLElement>('.objet')) {
			const o = objet.getBoundingClientRect()
			if (o.left < 0 || o.right > innerWidth) fautes.push(`${objet.dataset.objet} hors de l’écran`)
			const mot = mots.find(([r]) => o.left < r.right && o.right > r.left && o.top < r.bottom && o.bottom > r.top)
			if (mot) fautes.push(`${objet.dataset.objet} sur « ${mot[1]} »`)
		}
		return { fautes, lus: document.querySelectorAll('.objet:not([aria-hidden="true"] *)').length }
	})

test.describe('le mobilier des pièces', () => {
	test.use({ contextOptions: { reducedMotion: 'reduce' } })
	for (const chemin of [
		'/',
		'/carte',
		'/evenements',
		'/evenements/soiree-loup-garou-decembre26',
		'/reservation',
		'/bibliotheque-de-jeux',
	])
		test(`${chemin} : des objets partout, jamais sur un mot ni hors de l’écran`, async ({ page }) => {
			await page.goto(chemin)
			await derouler(page)
			await expect(page.locator('.objet').first()).toBeAttached()
			expect(await relever(page)).toEqual({ fautes: [], lus: 0 })
		})

	test('ils s’écartent quand une description se déplie', async ({ page }) => {
		await page.goto('/carte')
		await derouler(page)
		const suites = page.getByRole('button', { name: /^Lire la suite/ })
		for (let reste = await suites.count(); reste > 0; reste--) await suites.first().click()
		await expect.poll(() => relever(page)).toEqual({ fautes: [], lus: 0 })
	})
})

test.describe('le titre à la cire', () => {
	test('la cire coule, fige, et le titre reste un vrai titre', async ({ page }) => {
		await forcerLaCire(page)
		// le calcul se fait à côté de la page : sans ce worker, il la bloquerait un instant
		const calcul = page.waitForEvent('worker')
		await page.goto('/')
		expect((await calcul).url()).toContain('/_next/')
		const cire = page.locator('.cire')
		await expect(cire).toHaveAttribute('data-cire', 'prise', { timeout: 15_000 })
		await expect(page.locator('.cire-toile')).toHaveAttribute('aria-hidden', 'true')
		await expect(page.getByRole('heading', { level: 1 })).toHaveText('La Taverne des Aventuriers')
	})

	test('sans WebGL, il s’affiche à l’encre', async ({ page }) => {
		await page.addInitScript(() => {
			HTMLCanvasElement.prototype.getContext = () => null
		})
		await page.goto('/')
		await expect(page.locator('.cire')).toHaveAttribute('data-cire', 'encre')
		await expect(page.locator('.heros-titre')).toHaveCSS('color', 'rgb(88, 38, 21)')
	})

	test('il suit la largeur de l’écran', async ({ page }) => {
		await page.goto('/')
		const toile = page.locator('.cire-toile')
		await expect(toile).toBeVisible()
		const avant = (await toile.boundingBox())?.width ?? 0
		await page.setViewportSize({ width: 340, height: 700 })
		await expect.poll(async () => (await toile.boundingBox())?.width).not.toBe(avant)
		const [t, h] = [await toile.boundingBox(), await page.locator('.heros-titre').boundingBox()]
		expect(Math.abs((t?.x ?? 0) + (t?.width ?? 0) / 2 - (h?.x ?? 0) - (h?.width ?? 0) / 2)).toBeLessThan(2)
	})
})

test('un titre changé se remoule, et il s’imprime à l’encre', async ({ page }) => {
	await page.goto('/')
	const [cire, toile] = [page.locator('.cire'), page.locator('.cire-toile')]
	await expect(cire).toHaveAttribute('data-cire', 'prise')
	// à l'encre pendant le calcul, puis de nouveau à la cire
	const etapes = await page.evaluate(
		() =>
			new Promise<(string | undefined)[]>(resolve => {
				const cire = document.querySelector<HTMLElement>('.cire')
				const titre = document.querySelector('.heros-titre')
				if (!cire || !titre) return resolve([])
				const vues: (string | undefined)[] = []
				new MutationObserver(() => {
					vues.push(cire.dataset.cire)
					if (cire.dataset.cire === 'prise') resolve(vues)
				}).observe(cire, { attributeFilter: ['data-cire'] })
				titre.textContent = 'La Taverne des Dragons'
			})
	)
	expect(etapes).toEqual(['encre', 'prise'])
	await page.emulateMedia({ media: 'print' })
	await expect(toile).toBeHidden()
	await expect(page.locator('.heros-titre')).toHaveCSS('color', 'rgb(88, 38, 21)')
})

test('la barre de la carte désigne la catégorie où l’on arrive', async ({ page }) => {
	await page.goto('/carte')
	const liens = page.locator('.mini-plan a')
	const total = await liens.count()
	expect(total).toBeGreaterThan(3)
	for (const i of [1, Math.floor(total / 2)]) {
		const lien = liens.nth(i)
		const ancre = await lien.getAttribute('href')
		await lien.click()
		await expect(lien).toHaveAttribute('aria-current', /.+/)
		// le titre de la catégorie se lit sous la barre, avec de l'air
		await expect
			.poll(() =>
				page.evaluate(id => {
					const titre = document.querySelector(`${id} h2`)?.getBoundingClientRect()
					const barre = document.querySelector('.mini-plan')?.getBoundingClientRect()
					return titre && barre ? titre.top - barre.bottom : 0
				}, ancre)
			)
			.toBeGreaterThan(40)
	}
})
