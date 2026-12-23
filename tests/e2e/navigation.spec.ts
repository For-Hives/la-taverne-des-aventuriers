// Parcours dans un vrai navigateur, sur les données figées : chaque page répond et s'affiche en entier sans erreur, la
// navigation principale (bureau et téléphone) et le pied de page mènent aux bonnes pages, les données arrivent jusqu'à
// l'écran. Avec les captures (visuel.spec.ts), ce contrôle autorise Renovate à fusionner seul une mise à jour.
// Le site n'a aucun formulaire : le contact passe par un lien mailto, la réservation par des liens.
import {
	elementsTransparents,
	expect,
	imagesCassees,
	incidentsInattendus,
	PAGES,
	pixelsPeints,
	preparerPage,
	test,
} from './outils'

const MENU = [
	['Qui Sommes-nous', '/qui-sommes-nous'],
	['Carte', '/carte'],
	['Ludothèque', '/bibliotheque-de-jeux'],
	['Évènements', '/evenements'],
	['Réservation', '/reservation'],
	['Contact', '/contact'],
] as const

for (const [nom, chemin, statut, h1] of PAGES) {
	test(`la page ${nom} répond ${statut} et s'affiche sans erreur`, async ({ erreursPage, incidents, page }) => {
		const reponse = await page.goto(chemin)
		expect(reponse?.status()).toBe(statut)
		await preparerPage(page)
		if (h1) {
			await expect(page.locator('h1').first()).toBeVisible()
			await expect(page.locator('h1').first()).toHaveText(h1)
		} else {
			// 404 : le menu ramène à l'accueil et le chevalier est dessiné. Il est immobile au repos : on ne teste pas son
			// animation. Sans le wasm de Rive, le canvas existe mais reste vide.
			await expect(page.getByRole('link', { name: 'Home' }).filter({ visible: true })).toHaveAttribute('href', '/')
			await expect(page.locator('canvas')).toBeVisible()
			await expect.poll(() => pixelsPeints(page.locator('canvas'))).toBeGreaterThan(10_000)
		}
		await expect.poll(() => imagesCassees(page), 'images cassées').toEqual([])
		// Le dock de /carte est transparent tout en haut de la page : on descend un peu pour qu'il apparaisse.
		await page.evaluate(() => window.scrollTo({ behavior: 'instant', top: 400 }))
		await expect.poll(() => elementsTransparents(page), 'éléments restés transparents').toEqual([])
		expect(incidentsInattendus(incidents, page.url(), statut)).toEqual([])
		expect(erreursPage).toEqual([])
	})
}

// Casse franche de la mise en forme (Tailwind, polices), que ni le statut ni les textes ne montrent.
for (const chemin of ['/', '/carte', '/battle/cocktails']) {
	test(`mise en forme de ${chemin} : barre de navigation fixe et police Cardinal`, async ({ page }) => {
		await page.goto(chemin)
		const barre = page.locator('nav').filter({ visible: true })
		await expect(barre).toHaveCSS('position', 'fixed')
		await expect(barre.locator('> div').first()).toHaveCSS('background-color', 'rgb(255, 252, 238)')
		await expect
			.poll(() =>
				page.evaluate(() =>
					// Nom exact choisi par next/font (« Cardinal »), à côté de sa police de repli (« Cardinal Fallback »).
					[...document.fonts].filter(f => /cardinal/i.test(f.family) && !/fallback/i.test(f.family)).map(f => f.status)
				)
			)
			.toContain('loaded')
	})
}

test('menu principal : chaque entrée ouvre sa page', async ({ page }) => {
	const telephone = test.info().project.name === 'telephone'
	for (const [libelle, chemin] of MENU) {
		await page.goto('/mentions-legales')
		if (telephone) {
			await page.getByRole('button', { name: 'Toggle navigation menu' }).click()
		}
		const lien = page.getByRole('link', { exact: true, name: libelle }).filter({ visible: true }).first()
		await lien.click()
		await expect(page).toHaveURL(chemin)
		await expect(page.locator('h1').first()).toBeVisible()
	}
})

test('pied de page : liens internes et réseaux sociaux', async ({ page }) => {
	await page.goto('/')
	const pied = page.locator('.bg-FooterImage')
	for (const [libelle, chemin] of [
		['Carte', '/carte'],
		['Qui sommes-nous ?', '/qui-sommes-nous'],
		['Evènements', '/evenements'],
		['Ludothèque', '/bibliotheque-de-jeux'],
		['Contact', '/contact'],
		['Mentions légales', '/mentions-legales'],
		['Plan du site', '/plan-du-site'],
	] as const) {
		// Nom accessible = aria-label venu du CMS : on cible le texte affiché.
		await expect(pied.locator('a').filter({ hasText: new RegExp(`^${libelle.replace('?', '\\?')}$`) })).toHaveAttribute(
			'href',
			chemin
		)
	}
	await expect(pied.getByRole('link', { name: 'allez sur notre instagram' })).toHaveAttribute('href', /instagram\.com/)
	await expect(pied.getByRole('link', { name: 'allez sur notre facebook' })).toHaveAttribute('href', /facebook\.com/)
	await pied.locator('a[href="/plan-du-site"]').click()
	await expect(page).toHaveURL('/plan-du-site')
})

test('contact : adresse e-mail en lien mailto', async ({ page }) => {
	await page.goto('/contact')
	await expect(page.locator('a[href="mailto:contact@latavernedesaventuriers.fr"]').first()).toBeAttached()
})

test('carte : les bières et les vins arrivent par action serveur', async ({ page }) => {
	await page.goto('/carte')
	await expect(page.getByRole('heading', { name: 'Bières et Vins' })).toBeVisible()
	// La liste se remplit côté client après le chargement, depuis l'instantané (première bière enregistrée).
	await expect(page.locator('#beer-wine').getByText('La Moustache (Brasserie du Bouffay) 4.5%')).toBeVisible()
})

test('carte : le dock mène à la section « Planches »', async ({ page }) => {
	await page.goto('/carte')
	// Images chargées avant le clic ; le test suivant couvre un clic pendant leur chargement.
	await preparerPage(page)
	await page.evaluate(() => window.scrollTo({ behavior: 'instant', top: 400 }))
	const positionPlanches = () =>
		page.locator('#planches').evaluate(e => e.getBoundingClientRect().top / window.innerHeight)
	expect(await positionPlanches()).toBeGreaterThan(1)
	await page.getByRole('link', { exact: true, name: 'Planches' }).click()
	await expect.poll(positionPlanches).toBeLessThan(1)
	expect(await positionPlanches()).toBeGreaterThanOrEqual(0)
})

test('carte : le premier clic du dock atteint « Planches » même si les images arrivent en route', async ({ page }) => {
	// Les images (lazy) arrivent pendant le défilement et agrandissent les sections au-dessus de la cible.
	await page.route('**/_next/image?*', async route => {
		await new Promise(r => setTimeout(r, 150))
		await route.fallback()
	})
	await page.goto('/carte')
	// Liste remplie côté client : la page est hydratée, le clic passe bien par le dock.
	await expect(page.locator('#beer-wine').getByText('La Moustache (Brasserie du Bouffay) 4.5%')).toBeVisible()
	await page.evaluate(() => window.scrollTo({ behavior: 'instant', top: 400 }))
	await page.getByRole('link', { exact: true, name: 'Planches' }).click()
	// Position de la section une fois la page immobile pendant une seconde.
	const arret = await page.locator('#planches').evaluate(async section => {
		let position = Number.NaN
		for (let immobile = 0; immobile < 10; ) {
			await new Promise(r => setTimeout(r, 100))
			const haut = Math.round(section.getBoundingClientRect().top)
			immobile = haut === position ? immobile + 1 : 0
			position = haut
		}
		return position
	})
	// scroll-mt-32 : 128 px sous le haut de la fenêtre.
	expect(Math.abs(arret - 128)).toBeLessThanOrEqual(2)
})

test('battles : on passe des cocktails aux mocktails et retour', async ({ page }) => {
	await page.goto('/battle/cocktails')
	await page.getByRole('link', { name: 'Battle de mocktails' }).click()
	await expect(page).toHaveURL('/battle/mocktails')
	await page.getByRole('link', { name: 'Battle de cocktails' }).click()
	await expect(page).toHaveURL('/battle/cocktails')
})

test("événements : la page liste ouvre le détail d'un événement", async ({ page }) => {
	await page.goto('/evenements')
	await page.locator('a[href="/evenements/soiree-1ans"]').filter({ visible: true }).first().click()
	await expect(page).toHaveURL('/evenements/soiree-1ans')
	await expect(page.locator('h1').first()).toContainText('1 Ans')
})
