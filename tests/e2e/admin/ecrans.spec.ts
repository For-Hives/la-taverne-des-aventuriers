import { expect, test } from '../outils'

const ECRANS = [
	'/admin',
	'/admin/aide',
	'/admin/account',
	'/admin/carte-et-prix',
	'/admin/collections/evenements/1/versions',
	'/admin/globals/battle-cocktails/versions',
	'/admin/collections/evenements',
	'/admin/collections/evenements/1',
	'/admin/collections/produits',
	'/admin/collections/produits/1',
	'/admin/collections/medias',
	'/admin/collections/equipe',
	...[
		'accueil',
		'agenda',
		'la-carte',
		'ludotheque',
		'reservation',
		'contact',
		'qui-sommes-nous',
		'mentions-legales',
		'pratique',
		'site',
		'battle-cocktails',
		'battle-mocktails',
	].map(g => `/admin/globals/${g}`),
]
for (const [nom, viewport] of [
	['ordinateur', { height: 900, width: 1440 }],
	['téléphone', { height: 844, width: 390 }],
] as const)
	test.describe(nom, () => {
		test.use({ viewport })
		for (const chemin of ECRANS)
			test(`${chemin} s’ouvre et tient dans l’écran`, async ({ page }) => {
				const consignes: string[] = []
				page.on('console', m => m.type() === 'error' && consignes.push(m.text()))
				expect((await page.goto(chemin))?.status()).toBe(200)
				await expect(page.locator('h1').first()).toBeVisible()
				expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
				expect(consignes.filter(c => !/Failed to load resource|ERR_FAILED/.test(c))).toEqual([])
			})
	})
