import { randomBytes } from 'node:crypto'
import type { Page } from '@playwright/test'
import sharp from 'sharp'
import { dans, dansOuvert, expect, prochainMardi, test } from '../outils'

/**
 * Une semaine à la taverne, faite à la souris dans l'admin, puis vérifiée sur le site. Les gestes changent la même base,
 * donc ils se suivent.
 */
test.describe.configure({ mode: 'serial' })

const surLeSite = async (page: Page, chemin: string) => {
	const site = await page.context().newPage()
	await site.goto(chemin)
	return site
}
const region = (page: Page, nom: string) => page.getByRole('region', { name: nom })
/** « Mettre en ligne », et l'admin le confirme. */
async function mettreEnLigne(page: Page) {
	await page.locator('#action-save').click()
	await expect(page.locator('.payload-toast-container')).toContainText('Le site est à jour')
}

test('un verre servi, un point', async ({ page }) => {
	await page.goto('/admin')
	const compteur = region(page, 'Les duels du mois').locator('.lt-compteur').first()
	const avant = Number(await compteur.locator('output').textContent())
	await compteur.locator('button.plus').click()
	await compteur.locator('button.plus').click()
	await expect(compteur.locator('output')).toHaveText(String(avant + 2))
	const site = await surLeSite(page, '/battle/cocktails')
	await expect(site.locator('.points').first()).toHaveText(new RegExp(`^${avant + 2} points?`))
})

test('le mois est fini : le gagnant reste, un nouveau venu arrive', async ({ page }) => {
	await page.goto('/admin')
	await page
		.getByRole('button', { name: /préparer le duel suivant/ })
		.first()
		.click()
	const boite = page.getByRole('dialog', { name: 'Le duel suivant' })
	await boite.getByLabel('Son nouvel adversaire').fill('Souffle du givre')
	await boite.getByLabel(/Ingrédients/).fill('Menthe\nCitron vert')
	await boite.getByRole('button', { name: 'Lancer le duel' }).click()
	await expect(region(page, 'Les duels du mois')).toContainText('Le nouveau duel est lancé')
	await expect(region(page, 'Les duels du mois')).toContainText('Souffle du givre')
	const site = await surLeSite(page, '/battle/cocktails')
	await expect(site.getByRole('main')).toContainText('Souffle du givre')
	await expect(site.getByRole('main')).toContainText('Citron vert')
})

test('changer un prix depuis l’accueil, se raviser, signaler une rupture', async ({ page }) => {
	await page.goto('/admin')
	const prix = region(page, 'Prix et ruptures')
	await prix.getByLabel('Quelle boisson, quel plat ?').fill('feu du dra')
	const champ = prix.getByLabel('Prix de Feu du Dragon')
	const depart = await champ.inputValue()
	await champ.fill('neuf euros')
	await champ.press('Enter')
	await expect(prix).toContainText('Un nombre, comme 8,50')
	// une virgule oubliée ne part pas en ligne sans qu'on le confirme
	await champ.fill('950')
	await champ.press('Enter')
	await expect(prix).toContainText('950 €, au lieu de')
	await prix.getByRole('button', { name: 'Non' }).click()
	await expect(champ).toHaveValue(depart)
	await champ.fill('9,5')
	await champ.press('Enter')
	await expect(prix).toContainText('En ligne')
	const site = await surLeSite(page, '/carte')
	await expect(site.getByRole('main')).toContainText('9,50 €')
	await prix.getByRole('button', { name: 'Remettre' }).click()
	await expect(champ).toHaveValue(depart)
	await expect(prix.getByRole('button', { name: 'Remettre' })).toHaveCount(0)
	const fiche = site.locator('.produit', { hasText: 'Feu du Dragon' })
	const epuise = prix.getByRole('checkbox', { name: 'Épuisé' }).first()
	await epuise.check()
	await expect(prix).toContainText('C’est écrit sur le site')
	await site.reload()
	await expect(fiche).toContainText('Épuisé')
	await epuise.uncheck()
	await expect(prix).toContainText('De nouveau en vente')
})

test('ajouter une boisson, la marquer épuisée, la retirer de la carte', async ({ page }) => {
	await page.goto('/admin/carte-et-prix')
	const rayon = page.getByRole('region', { name: 'Shooters' })
	await rayon.getByRole('button', { name: '+ Ajouter ici' }).click()
	await rayon.getByLabel('Nom', { exact: true }).fill('Larme de fée')
	await rayon.getByLabel('Prix', { exact: true }).fill('4')
	await rayon.getByRole('button', { name: 'Ajouter à la carte' }).click()
	const ligne = rayon.getByRole('listitem').filter({ hasText: 'Larme de fée' })
	await expect(ligne).toBeVisible()
	await expect(rayon.getByRole('link', { name: /Écrire sa description/ })).toBeVisible()
	let site = await surLeSite(page, '/carte')
	await expect(site.getByRole('main')).toContainText('Larme de fée')
	const [epuise, visible] = [ligne.getByRole('checkbox').first(), ligne.getByRole('checkbox').last()]
	await Promise.all([page.waitForResponse(r => r.url().includes('/api/produits/') && r.ok()), epuise.check()])
	await site.reload()
	await expect(site.getByRole('main')).toContainText(/épuisé/i)
	await Promise.all([page.waitForResponse(r => r.url().includes('/api/produits/') && r.ok()), visible.uncheck()])
	site = await surLeSite(page, '/carte')
	await expect(site.getByRole('main')).not.toContainText('Larme de fée')
})

test('prévenir : complet samedi', async ({ page }) => {
	await page.goto('/admin')
	const annonce = region(page, 'Faire une annonce')
	await annonce.getByLabel(/En haut du site/).fill('Complet samedi, à dimanche !')
	await annonce.getByLabel('Jusqu’au').fill(dans(3))
	await annonce.getByRole('button', { name: 'Afficher' }).click()
	await expect(annonce).toContainText('Elle est en haut du site, jusqu’au')
	const site = await surLeSite(page, '/carte')
	await expect(site.locator('.annonce')).toHaveText('Complet samedi, à dimanche !')
	await annonce.getByRole('button', { name: 'Enlever' }).click()
	await expect(annonce).toContainText('Elle n’est plus sur le site.')
	await site.reload()
	await expect(site.locator('.annonce')).toHaveCount(0)
})

test('fermer un jour, puis changer d’avis', async ({ page }) => {
	await page.goto('/admin')
	const fermer = region(page, 'Fermer un jour')
	await fermer.getByLabel(/La raison/).fill('Mariage de Merlin')
	await fermer.getByLabel('Le', { exact: true }).fill(dans(0))
	await fermer.getByRole('button', { name: 'Fermer' }).click()
	await expect(fermer.getByRole('listitem')).toContainText('Mariage de Merlin')
	const site = await surLeSite(page, '/contact')
	await expect(site.locator('body')).toContainText('Mariage de Merlin')
	await fermer.getByRole('button', { name: 'Enlever' }).click()
	await expect(fermer.getByRole('listitem')).toHaveCount(0)
	await site.reload()
	await expect(site.locator('body')).not.toContainText('Mariage de Merlin')
})

test('refaire le quiz vendredi en huit', async ({ page }) => {
	await page.goto('/admin')
	const agenda = region(page, 'L’agenda')
	const modele = agenda.locator('.lt-modeles li').first()
	const nom = (await modele.locator('b').textContent()) ?? ''
	await modele.getByRole('button', { name: 'Refaire' }).click()
	await modele.getByLabel('Quel jour ?').fill(dansOuvert(9))
	await modele.getByRole('button', { name: 'Préparer' }).click()
	await page.waitForURL(/\/evenements\/\d+/)
	await expect(page.locator('#field-titre')).not.toHaveValue('')
	const titre = await page.locator('#field-titre').inputValue()
	expect(nom).toContain(titre.split(' ')[0])
	// la date écrite dans le texte a suivi ; celle de l'affiche, l'admin ne peut pas la changer : il prévient
	await expect(page.locator('.lt-alerte')).toHaveCount(1)
	await expect(page.locator('.lt-alerte')).toContainText('C’est l’affiche du')
	// rien n'est en ligne avant qu'on l'ait relu
	const site = await surLeSite(page, '/evenements')
	const avant = await site.getByRole('main').locator('a[href^="/evenements/"]').count()
	await page.locator('#action-save').click()
	const boite = page.getByRole('dialog')
	await expect(boite).toContainText('Mettre en ligne quand même ?')
	await expect(boite).toContainText('L’affiche est celle du')
	await boite.getByRole('button', { name: 'Oui, mettre en ligne' }).click()
	await expect(page.locator('.payload-toast-container')).toContainText('C’est enregistré')
	await page.goto('/admin')
	await expect(region(page, 'L’agenda').locator('.lt-affiches')).toContainText(titre)
	await site.reload()
	expect(await site.getByRole('main').locator('a[href^="/evenements/"]').count()).toBeGreaterThanOrEqual(avant)
	await expect(site.getByRole('main')).toContainText(titre)
})

test('refaire une soirée depuis sa propre fiche', async ({ page }) => {
	await page.goto('/admin/collections/evenements/1')
	await page.getByRole('button', { name: /même soirée|Refaire/ }).click()
	await page.getByLabel('Quel jour ?').fill(dans(40))
	await page.getByLabel('Quel jour ?').press('Enter')
	await page.waitForURL(url => /\/evenements\/\d+/.test(url.pathname) && !url.pathname.endsWith('/evenements/1'))
	await expect(page.locator('#field-titre')).not.toHaveValue('')
})

test('une date se tape comme on l’écrit en France', async ({ page }) => {
	await page.goto('/admin/collections/evenements/create')
	const date = page.locator('#field-date input')
	for (const [tape, lu] of [
		['12/01/2031', /12 janv\.? 2031/],
		['22/1/31', /22 janv\.? 2031/],
		['5 février 2031', /5 févr\.? 2031/],
		['23.01.2031', /23 janv\.? 2031/],
		['18 janvier', /18 janv\.? 20\d\d/],
	] as const) {
		await date.fill('')
		// au rythme d'une main : le calendrier finit de se fermer après qu'on a quitté la case
		await date.pressSequentially(tape, { delay: 50 })
		await date.press('Tab')
		await expect(date).toHaveValue(lu)
		await page.waitForTimeout(200)
	}
	await expect(page.locator('.lt-alerte')).toHaveCount(0)
	// ce qu'on ne comprend pas se dit, et l'ancienne date reste
	await date.fill('')
	await date.pressSequentially('samedi prochain')
	await date.press('Tab')
	await expect(page.locator('#field-date')).toContainText('« samedi prochain » : je n’ai pas compris ce jour')
	await date.fill('')
	await date.pressSequentially('03/02/2020')
	await date.press('Tab')
	await expect(page.locator('.lt-alerte')).toContainText('3 février 2020 est déjà passé')
})

test('ajouter une soirée, de la page blanche au site', async ({ page }) => {
	await page.goto('/admin')
	await page.getByRole('link', { name: 'Ajouter une soirée' }).click()
	await page.waitForURL(/evenements\/(create|\d+)/)
	await expect(page.locator('.doc-header__title, h1').first()).not.toHaveText(/^\d+$/)
	await page.locator('#field-titre').fill('Nuit des dragons')
	const date = page.locator('#field-date input')
	await date.click()
	await page.locator('.react-datepicker__navigation--next').click()
	const quinze = page.locator('.react-datepicker__day--015:not(.react-datepicker__day--outside-month)')
	// la taverne ferme le mardi
	const mardi = (await quinze.getAttribute('aria-label'))?.includes('mardi')
	await (mardi ? page.locator('.react-datepicker__day--016') : quinze).click()
	// une heure à moitié tapée n'abîme pas l'aperçu
	await page.locator('#field-heure').fill('huit heures')
	await expect(page.frameLocator('iframe').locator('h1')).toContainText('Nuit des dragons')
	await expect(page.frameLocator('iframe').locator('body')).not.toContainText(/NaN|undefined|1970/)
	await page.locator('#field-heure').fill('20h30')
	await page.locator('#field-resume').fill('Une nuit entière avec les dragons, jusqu’au dernier dé.')
	// sans affiche, on le dit avant de publier
	await page.locator('#action-save').click()
	await expect(page.getByRole('dialog')).toContainText('Elle n’a pas d’affiche.')
	await page.getByRole('button', { name: 'Non, je corrige' }).click()
	// un seul geste : la photo du téléphone, sans rien à décrire
	const affiche = await sharp({ create: { background: '#8d2026', channels: 3, height: 1600, width: 900 } })
		.jpeg()
		.toBuffer()
	const choix = page.waitForEvent('filechooser')
	await page.getByRole('button', { name: 'Choisir l’affiche sur cet appareil' }).click()
	await (await choix).setFiles({ buffer: affiche, mimeType: 'image/jpeg', name: 'IMG_2041.jpg' })
	await expect(page.getByRole('button', { name: 'Prendre une autre affiche' })).toBeVisible()
	await mettreEnLigne(page)
	await expect(page.locator('#field-heure')).toHaveValue('20:30')
	const site = await surLeSite(page, '/evenements')
	await site
		.getByRole('main')
		.getByRole('link', { name: /Nuit des dragons/ })
		.first()
		.click()
	await expect(site.locator('h1')).toContainText('Nuit des dragons')
	await expect(site.getByRole('main')).toContainText('20 h 30')
	await expect(site.getByRole('main')).toContainText('jusqu’au dernier dé')
	await expect(site.getByRole('img', { name: /Affiche : Nuit des dragons/ }).first()).toBeVisible()
	const accueil = await surLeSite(page, '/')
	await expect(accueil.getByRole('main')).toContainText('Nuit des dragons')
})

test('écrire dans l’éditeur de texte : gras et liste arrivent sur le site', async ({ page }) => {
	await page.goto('/admin/collections/evenements?search=dragons')
	await page.getByRole('link', { name: /Nuit des dragons/ }).click()
	const editeur = page.locator('.rich-text-lexical [contenteditable=true]').first()
	await editeur.click()
	await page.keyboard.type('Venez en ')
	await page.keyboard.press('ControlOrMeta+b')
	await page.keyboard.type('armure')
	await page.keyboard.press('ControlOrMeta+b')
	await page.keyboard.type(' complète.')
	await page.keyboard.press('Enter')
	await page.keyboard.type('- un dé à vingt faces')
	await mettreEnLigne(page)
	await page.reload()
	await expect(editeur.locator('strong')).toHaveText('armure')
	await expect(editeur.locator('li')).toHaveText('un dé à vingt faces')
	const site = await surLeSite(page, '/evenements')
	await site
		.getByRole('main')
		.getByRole('link', { name: /Nuit des dragons/ })
		.first()
		.click()
	const contenu = site.getByRole('main')
	await expect(contenu).toContainText('Venez en armure complète.')
	await expect(contenu.locator('strong', { hasText: 'armure' })).toBeVisible()
	await expect(contenu.locator('li', { hasText: 'un dé à vingt faces' })).toBeVisible()
})

test('changer une phrase d’une page, la voir avant, la mettre en ligne', async ({ page }) => {
	await page.goto('/admin/globals/reservation')
	const champ = page.locator('input[id^="field-"][type=text], textarea[id^="field-"]').first()
	await expect(champ).toBeVisible()
	const avant = await champ.inputValue()
	await champ.fill(`${avant} et dragons`)
	const site = await surLeSite(page, '/reservation')
	await expect(site.getByRole('main')).not.toContainText('et dragons')
	const apercu = page.frameLocator('iframe')
	await expect(apercu.locator('main')).toContainText('et dragons')
	await mettreEnLigne(page)
	await site.reload()
	await expect(site.getByRole('main')).toContainText('et dragons')
})

test('j’ai fait une bêtise : l’historique la défait', async ({ page }) => {
	await page.goto('/admin/globals/reservation/versions')
	await expect(page.getByRole('heading', { name: 'Revenir en arrière' })).toBeVisible()
	const moments = page.locator('.lt-historique li')
	await expect(moments.first()).toContainText('Aujourd’hui à')
	await expect(moments.first()).toContainText('En ligne')
	// on reconnaît le changement à ses mots, même au bout d'une phrase
	await expect(moments.first().locator('mark')).toHaveText('et dragons')
	await moments.last().getByRole('button', { name: 'Remettre' }).click()
	await expect(moments.last()).toContainText('Tout revient à ce moment')
	await moments.last().getByRole('button', { name: 'Oui, remettre' }).click()
	await page.waitForURL(/globals\/reservation$/)
	await expect(page.locator('.payload-toast-container')).toContainText('pas encore sur le site')
	const champ = page.locator('input[id^="field-"][type=text], textarea[id^="field-"]').first()
	await expect(champ).not.toHaveValue(/et dragons/)
	// tant qu'on n'a pas mis en ligne, les clients voient encore la phrase, et l'accueil le rappelle
	const site = await surLeSite(page, '/reservation')
	await expect(site.getByRole('main')).toContainText('et dragons')
	await site.goto('/admin')
	await expect(region(site, 'À compléter')).toContainText('La page Réservation')
	await mettreEnLigne(page)
	await site.goto('/reservation')
	await expect(site.getByRole('main')).not.toContainText('et dragons')
})

test('retirer une soirée du site, la retrouver dans la liste', async ({ page }) => {
	await page.goto('/admin/collections/evenements?search=dragons')
	await page.getByRole('link', { name: /Nuit des dragons/ }).click()
	await page.getByRole('button', { name: 'Retirer du site' }).click()
	await expect(page.getByRole('dialog')).toContainText('Retirer cette soirée du site ?')
	await page.getByRole('button', { name: 'Oui, la retirer' }).click()
	await expect(page.getByRole('button', { name: 'Retirer du site' })).toHaveCount(0)
	await page.goto('/admin/collections/evenements?search=dragons')
	await expect(page.getByRole('row', { name: /Nuit des dragons/ })).toContainText('Pas sur le site')
	expect((await page.request.get('/evenements')).ok()).toBe(true)
	expect(await (await page.request.get('/evenements')).text()).not.toContain('Nuit des dragons')
})

test('sur un téléphone, la page se montre en plein écran, puis se referme', async ({ page }) => {
	await page.setViewportSize({ height: 844, width: 390 })
	await page.goto('/admin/globals/reservation')
	const apercu = page.locator('.live-preview-window')
	await expect(apercu).toBeHidden()
	await page.getByRole('button', { name: 'Voir l’aperçu' }).click()
	await expect(apercu).toBeVisible()
	await expect(page.frameLocator('iframe').locator('h1')).toBeVisible()
	await page.getByRole('button', { name: 'Revenir aux champs' }).click()
	await expect(apercu).toBeHidden()
})

test('une photo d’appareil récent, plus de 10 Mo, entre dans la réserve', async ({ page }) => {
	const [width, height] = [4000, 3000]
	const bruit = randomBytes(width * height * 3)
	const buffer = await sharp(bruit, { raw: { channels: 3, height, width } })
		.jpeg({ quality: 97 })
		.toBuffer()
	expect(buffer.length).toBeGreaterThan(10.5e6)
	await page.goto('/admin/collections/medias/create')
	await expect(page.locator('.doc-header__title, h1').first()).toHaveText('Nouvelle image')
	await page.locator('input[type=file]').setInputFiles({ buffer, mimeType: 'image/jpeg', name: 'salle.jpg' })
	await page.locator('#field-description').fill('La salle, un soir de fête')
	await page.getByRole('button', { name: 'Garder cette image' }).click()
	await page.waitForURL(/medias\/\d+/)
})

test('sur un téléphone, tous les jours du calendrier se touchent', async ({ page }) => {
	await page.setViewportSize({ height: 664, width: 390 })
	await page.goto('/admin/collections/evenements/1')
	await page.locator('#field-date input').click()
	const jours = page.locator('.react-datepicker__day')
	await expect(jours.first()).toBeVisible()
	const couverts = await jours.evaluateAll(
		tous =>
			tous.filter(j => {
				const { height, left, top, width } = j.getBoundingClientRect()
				const [x, y] = [left + width / 2, top + height / 2]
				return y > 0 && y < window.innerHeight && !j.contains(document.elementFromPoint(x, y))
			}).length
	)
	expect(couverts).toBe(0)
})

test('une heure illisible : on dit quel jour, et on y va', async ({ page }) => {
	await page.setViewportSize({ height: 844, width: 390 })
	await page.goto('/admin/globals/pratique')
	const heure = page.locator('#field-horaires__samedi__de')
	// l'admin relit la fiche un instant après la frappe ; plus vite, sa réponse effacerait le cadre rouge
	const relue = page.waitForResponse(r => r.request().method() === 'POST' && r.url().includes('/globals/pratique'))
	await heure.fill('25h')
	await relue
	await page.locator('#action-save').click()
	await expect(page.locator('.payload-toast-container')).toContainText(/samedi|entourée de rouge/)
	await expect(heure).toBeInViewport()
	await expect(heure).toBeFocused()
})

test('donner un accès : deux mots de passe différents se voient', async ({ page }) => {
	await page.goto('/admin/collections/equipe/create')
	await page.locator('#field-email').fill('lou@taverne.test')
	await page.locator('#field-password').fill('sesame-ouvre-toi')
	await page.locator('#field-confirm-password').fill('sesame-ouvre-toa')
	await page.locator('#field-prenom').fill('Lou')
	await page.getByRole('button', { name: 'Donner l’accès' }).click()
	await expect(page.getByText('Les deux mots de passe sont différents.')).toBeVisible()
	await page.getByLabel('Montrer le mot de passe').check()
	await page.locator('#field-password').fill('sesame-ouvre-toi!')
	await expect(page.locator('#field-password')).toHaveAttribute('type', 'text')
	await expect(page.locator('#field-confirm-password')).toHaveAttribute('type', 'text')
})

test('une image dit où elle est montrée, et ne se supprime pas tant qu’elle l’est', async ({ page }) => {
	await page.goto('/admin/collections/evenements/1')
	const affiche = await page.evaluate(async () => (await (await fetch('/api/evenements/1?depth=0')).json()).affiche)
	await page.goto(`/admin/collections/medias/${affiche}`)
	const ou = page.locator('.lt-usages')
	await expect(ou.getByRole('link').first()).toHaveText(/^La soirée «/)
	await expect(page.locator('.file-details__remove')).toBeHidden()
	const { status } = await page.evaluate(async id => {
		const r = await fetch(`/api/medias/${id}`, {
			body: JSON.stringify({ deletedAt: new Date().toISOString() }),
			headers: { 'Content-Type': 'application/json' },
			method: 'PATCH',
		})
		return { status: r.status }
	}, affiche)
	expect(status).toBe(409)
})

test('se déconnecter, en toutes lettres', async ({ page }) => {
	await page.goto('/admin/account')
	await expect(page.getByRole('main').getByRole('link', { name: 'Se déconnecter' })).toBeVisible()
})

test('au téléphone, un prix puis « Épuisé » coup sur coup : les deux sont en ligne', async ({ browser }) => {
	const contexte = await browser.newContext({
		hasTouch: true,
		storageState: await test.info().project.use.storageState,
		viewport: { height: 844, width: 390 },
	})
	const page = await contexte.newPage()
	await page.goto('/admin/carte-et-prix')
	const ligne = page.getByRole('listitem').filter({ hasText: 'Ginger Beer' })
	const lire = () =>
		page.evaluate(async () => {
			const { docs } = await (await fetch('/api/produits?where[nom][equals]=Ginger Beer&depth=0')).json()
			return { epuise: docs[0].epuise, prix: docs[0].prix }
		})
	for (const [prix, epuise] of [
		['4,20', true],
		['4', false],
	] as const) {
		await ligne.getByRole('textbox').fill(prix)
		await ligne.getByText('Épuisé').tap()
		await expect(ligne).toContainText('En ligne')
		await expect.poll(lire).toEqual({ epuise, prix: Number(prix.replace(',', '.')) })
	}
	await contexte.close()
})

test('chercher un rayon, puis quelque chose qui n’existe pas', async ({ page }) => {
	await page.goto('/admin/carte-et-prix')
	const cherche = page.getByLabel('Chercher sur la carte')
	await cherche.fill('biere')
	await expect(page.getByRole('heading', { name: 'Bières pression' })).toBeVisible()
	await expect(page.getByRole('heading', { name: 'Cocktails' })).toHaveCount(0)
	// les mots dans le désordre, au pluriel ou sans accent
	await cherche.fill('dragons feu')
	await expect(page.getByRole('link', { name: /Feu du Dragon/ })).toBeVisible()
	await cherche.fill('hydromel')
	await expect(page.getByText('Rien à ce nom')).toBeVisible()
	await page.getByRole('button', { name: 'Toute la carte' }).click()
	await expect(page.getByRole('heading', { name: 'Cocktails' })).toBeVisible()
})

test('« Supprimer ? » s’ouvre sur « Non, revenir », et dit vrai quand c’est pour toujours', async ({ page }) => {
	await page.goto('/admin/collections/produits/1')
	await page.locator('.doc-controls__popup button').first().click()
	await page.locator('#action-delete').click()
	await expect(page.locator('#confirm-cancel')).toBeFocused()
	const action = page.locator('#confirm-action .btn__label')
	const dit = () => action.evaluate(e => getComputedStyle(e, '::after').content)
	expect(await dit()).toBe('none')
	await page.locator('#delete-forever').check()
	expect(await dit()).toContain('Supprimer pour toujours')
	await page.locator('#confirm-cancel').click()
})

test('partir aussitôt après avoir tapé ne perd rien', async ({ page }) => {
	await page.goto('/admin/globals/contact')
	const champ = page.locator('main form input[type=text]').first()
	const avant = await champ.inputValue()
	await champ.fill(`${avant} zut`)
	await page.locator('.app-header a[href="/admin"]').first().click()
	await page.waitForURL(/\/admin$/)
	await page.goto('/admin/globals/contact')
	await expect(champ).toHaveValue(`${avant} zut`)
	await champ.fill(avant)
	await mettreEnLigne(page)
})

test('« Mettre en ligne » pendant la sauvegarde automatique : le clic n’est pas perdu', async ({ page }) => {
	// un serveur lent : le bouton reste éteint une seconde
	await page.route(/autosave=true/, async route => {
		await new Promise(suite => setTimeout(suite, 1000))
		await route.continue()
	})
	await page.goto('/admin/globals/contact')
	const champ = page.locator('main form input[type=text]').first()
	const avant = await champ.inputValue()
	const bouton = page.locator('#action-save')
	for (const texte of [`${avant} zut`, avant]) {
		const sauvegarde = page.waitForRequest(/autosave=true/)
		await champ.fill(texte)
		await sauvegarde
		await expect(bouton).toBeDisabled()
		const cadre = await bouton.boundingBox()
		if (!cadre) throw new Error('pas de bouton')
		await page.mouse.click(cadre.x + cadre.width / 2, cadre.y + cadre.height / 2)
		await expect(page.locator('.payload-toast-container')).toContainText('Le site est à jour')
		await page.reload()
		await expect(champ).toHaveValue(texte)
	}
})

test('une annonce dit jusqu’à quand elle reste', async ({ page }) => {
	await page.goto('/admin')
	const annonce = region(page, 'Faire une annonce')
	await annonce.getByLabel(/En haut du site/).fill('Complet samedi')
	await annonce.getByRole('button', { name: 'Afficher' }).click()
	await expect(annonce).toContainText('jusqu’à ce que vous l’enleviez')
	await expect(annonce).toContainText('sans date de fin')
	await annonce.getByRole('button', { name: 'Enlever' }).click()
	await expect(annonce).toContainText('Rien d’affiché')
})

test('« Annuler mes changements » le dit, et sans connexion on le dit en français', async ({ page }) => {
	await page.goto('/admin/globals/contact')
	const champ = page.locator('main form input[type=text]').first()
	const avant = await champ.inputValue()
	const garde = page.waitForResponse(/autosave=true/)
	await champ.fill(`${avant} zut`)
	await garde
	await page.locator('#action-revert-to-published').click()
	await page.getByRole('dialog').locator('#confirm-action').click()
	const messages = page.locator('.payload-toast-container')
	await expect(messages).toContainText('Vos changements sont annulés')
	await expect(champ).toHaveValue(avant)
	await page.goto('/admin/globals/pratique')
	await page.locator('#field-annonce__texte').fill('Sans réseau')
	await page.context().setOffline(true)
	await page.locator('#action-save').click()
	await expect(messages).toContainText('Pas de connexion')
	await page.context().setOffline(false)
})

test('au téléphone, la liste des soirées tient dans l’écran, état compris', async ({ page }) => {
	await page.setViewportSize({ height: 844, width: 390 })
	await page.goto('/admin/collections/evenements')
	const etat = page.locator('.cell-_status').first()
	await expect(etat).toBeVisible()
	const cadre = await etat.boundingBox()
	expect((cadre?.x ?? 999) + (cadre?.width ?? 0)).toBeLessThanOrEqual(390)
	await expect(page.getByRole('button', { name: /Colonnes|Filtres/ })).toHaveCount(0)
})

test('annuler ses changements sur une soirée jette le brouillon, et ne le publie pas', async ({ page }) => {
	await page.goto('/admin/collections/evenements/1')
	const champ = page.locator('#field-titre')
	const avant = await champ.inputValue()
	const garde = page.waitForResponse(/autosave=true/)
	await champ.fill('Titre à jeter')
	await garde
	await page.locator('#action-revert-to-published').click()
	await page.getByRole('dialog').locator('#confirm-action').click()
	await expect(page.locator('.payload-toast-container')).toContainText('Vos changements sont annulés')
	await page.reload()
	await expect(champ).toHaveValue(avant)
	const enLigne = await page.evaluate(async () => (await (await fetch('/api/evenements/1?depth=0')).json()).titre)
	expect(enLigne).toBe(avant)
})

test('une page ouverte à deux garde les mots des deux', async ({ page }) => {
	const autre = await page.context().newPage()
	const champs = (p: Page) => p.locator('main form input[type=text]:visible')
	for (const p of [page, autre]) {
		await p.goto('/admin/globals/contact')
		await expect(champs(p).first()).toBeVisible()
	}
	const titre = await champs(page).first().inputValue()
	const garde = (p: Page) => p.waitForResponse(/autosave=true/)
	let fait = garde(page)
	await champs(page).first().fill(`${titre} un`)
	await fait
	await autre.locator('.tabs-field__tab-button', { hasText: 'Dans Google' }).click()
	const google = autre.locator('#field-seoTitre')
	const avant = await google.inputValue()
	fait = garde(autre)
	await google.fill(`${avant} deux`)
	await fait
	const lue = await page.evaluate(async () => (await fetch('/api/globals/contact?draft=true&depth=0')).json())
	expect(lue).toMatchObject({ seoTitre: `${avant} deux`, titre: `${titre} un` })
	await page.reload()
	await page.locator('#action-revert-to-published').click()
	await page.getByRole('dialog').locator('#confirm-action').click()
	// l'admin rouvre l'onglet où l'on était
	await expect(page.locator('#field-seoTitre')).toHaveValue(avant)
	await page.locator('.tabs-field__tab-button', { hasText: 'La page' }).click()
	await expect(champs(page).first()).toHaveValue(titre)
})

test('une sauvegarde qui échoue retient le départ, et se rattrape', async ({ page }) => {
	await page.goto('/admin/globals/contact')
	const champ = page.locator('main form input[type=text]:visible').first()
	const avant = await champ.inputValue()
	await page.route(/autosave=true/, route => route.abort())
	await champ.fill(`${avant} sans réseau`)
	await page.locator('.app-header a[href="/admin"]').first().click()
	const boite = page.getByRole('dialog', { name: 'Vos derniers mots ne sont pas enregistrés' })
	await expect(boite).toBeVisible()
	await expect(page).toHaveURL(/globals\/contact/)
	await boite.getByRole('button', { name: 'Rester ici' }).click()
	await expect(champ).toHaveValue(`${avant} sans réseau`)
	await page.locator('.app-header a[href="/admin"]').first().click()
	await boite.getByRole('button', { name: 'Réessayer, puis partir' }).click()
	await expect(boite).toContainText('Toujours pas.')
	await page.unroute(/autosave=true/)
	await boite.getByRole('button', { name: 'Réessayer, puis partir' }).click()
	await expect(page).toHaveURL(/\/admin$/)
	await page.goto('/admin/globals/contact')
	await expect(champ).toHaveValue(`${avant} sans réseau`)
	await page.locator('#action-revert-to-published').click()
	await page.getByRole('dialog').locator('#confirm-action').click()
	await expect(champ).toHaveValue(avant)
})

test('une photo trop lourde est refusée en français', async ({ page }) => {
	await page.goto('/admin/collections/medias/create')
	await page
		.locator('input[type=file]')
		.first()
		.setInputFiles({ buffer: Buffer.alloc(25_500_000), mimeType: 'image/jpeg', name: 'lourde.jpg' })
	await page.locator('#field-description').fill('Une photo énorme')
	await page.locator('#action-save').click()
	await expect(page.locator('.payload-toast-container')).toContainText('plus de 25 Mo')
})

test('ouvert sans heures, ou jusqu’à midi : ça ne part pas en ligne', async ({ page }) => {
	await page.goto('/admin/globals/pratique')
	// l'admin relit le formulaire un quart de seconde après la case ; cliquer avant, aucune main n'y arrive
	const relu = page.waitForResponse(r => r.request().method() === 'POST' && r.url().endsWith('/admin/globals/pratique'))
	await page.locator('#field-horaires__mardi__ouvert').check()
	await relu
	await page.locator('#action-save').click()
	await expect(page.locator('.payload-toast-container')).toContainText(/heure|corriger|incorrect|invalide/i)
	await expect(page.locator('main form')).toContainText('À quelle heure ouvrez-vous ?')
	await expect(page.locator('.payload-toast-container')).not.toContainText('Le site est à jour')
	const site = await surLeSite(page, '/contact')
	await expect(site.getByRole('main')).toContainText(/mardi\s*Fermé/i)
})

test('une soirée un mardi : la taverne est fermée, on le dit avant', async ({ page }) => {
	await page.goto('/admin/collections/evenements/create')
	await page.locator('#field-titre').fill('Quiz du mardi')
	const date = page.locator('#field-date input')
	const mardi = prochainMardi().split('-').reverse().join('/')
	await date.pressSequentially(mardi)
	await date.press('Tab')
	await expect(page.locator('.lt-alerte')).toContainText('Le mardi, la taverne est fermée.')
	await page.locator('#field-heure').fill('20h')
	await page.locator('#action-save').click()
	await expect(page.getByRole('dialog')).toContainText('Le mardi, la taverne est fermée.')
	await page.getByRole('button', { name: 'Non, je corrige' }).click()
})

test('la liste des soirées se cherche sans se soucier des accents', async ({ page }) => {
	const total = async (mot: string) => {
		await page.goto(`/admin/collections/evenements?search=${encodeURIComponent(mot)}`)
		await expect(page.locator('.collection-list')).toBeVisible()
		return page.locator('tbody tr').count()
	}
	const sans = await total('Decembre 2026')
	expect(sans).toBeGreaterThan(0)
	expect(await total('Décembre 2026')).toBe(sans)
	expect(await total('2026 décembre')).toBe(sans)
})

test('sur un ordinateur très lent, partir aussitôt ne perd rien non plus', async ({ page }) => {
	const lent = await page.context().newCDPSession(page)
	await page.goto('/admin/globals/contact')
	const champ = page.locator('main form input[type=text]:visible').first()
	const avant = await champ.inputValue()
	await expect(page.frameLocator('iframe').locator('main')).toBeVisible()
	await lent.send('Emulation.setCPUThrottlingRate', { rate: 12 })
	await champ.fill(`${avant} lentement`)
	await page.locator('.app-header a[href="/admin"]').first().click()
	await page.waitForURL(/\/admin$/, { timeout: 60_000 })
	await lent.send('Emulation.setCPUThrottlingRate', { rate: 1 })
	await page.goto('/admin/globals/contact')
	await expect(champ).toHaveValue(`${avant} lentement`)
	await page.locator('#action-revert-to-published').click()
	await page.getByRole('dialog').locator('#confirm-action').click()
	await expect(champ).toHaveValue(avant)
})

test('session finie au milieu d’une phrase : on dit quoi faire', async ({ page }) => {
	await page.goto('/admin/globals/contact')
	const champ = page.locator('main form input[type=text]:visible').first()
	const avant = await champ.inputValue()
	await page.context().clearCookies({ name: 'payload-token' })
	await champ.fill(`${avant} sans session`)
	await page.locator('#action-save').click()
	await expect(page.locator('.payload-toast-container').first()).toContainText('Votre session s’est arrêtée')
	await expect(champ).toHaveValue(`${avant} sans session`)
})

test('la même case à deux : on le dit, rien n’est perdu, et on ne publie pas sans relire', async ({ page }) => {
	const autre = await page.context().newPage()
	const enBref = (p: Page) => p.locator('#field-resume')
	for (const p of [page, autre]) {
		await p.goto('/admin/collections/evenements/2')
		await expect(enBref(p)).toBeVisible()
	}
	const avant = await enBref(page).inputValue()
	const garde = (p: Page) => p.waitForResponse(/autosave=true/)
	let fait = garde(autre)
	await enBref(autre).fill('Les mots de l’autre')
	await fait
	fait = garde(page)
	await enBref(page).fill('Mes mots')
	await fait
	await expect(page.locator('.payload-toast-container')).toContainText('Quelqu’un d’autre écrit en ce moment')
	await expect(page.locator('.payload-toast-container')).toContainText('En bref')

	// l'autre écran montre encore ses mots : il ne met pas en ligne les nôtres sans les avoir lus
	const titre = autre.locator('#field-titre')
	const nom = await titre.inputValue()
	await autre.route(/autosave=true/, route => route.abort())
	await titre.fill(`${nom} !`)
	await autre.unroute(/autosave=true/)
	await autre.locator('#action-save').click()
	const relire = autre.getByRole('dialog', { name: 'Quelqu’un a changé cette fiche' })
	await expect(relire).toContainText('En bref')
	await expect(relire).toContainText('Ce que vous avez écrit est enregistré')
	await relire.getByRole('button', { name: 'Relire la fiche' }).click()
	await expect(enBref(autre)).toHaveValue('Mes mots')
	await expect(titre).toHaveValue(`${nom} !`)
	const lue = await page.evaluate(async () => (await fetch('/api/evenements/2?depth=0')).json())
	expect(lue).toMatchObject({ resume: avant || null, titre: nom })

	const versions = await page.evaluate(async () =>
		(await fetch('/api/evenements/versions?where[parent][equals]=2&limit=0&depth=0')).json()
	)
	expect(versions.docs.map((v: { version: { resume: string } }) => v.version.resume)).toContain('Les mots de l’autre')
	await autre.locator('#action-revert-to-published').click()
	await autre.getByRole('dialog').locator('#confirm-action').click()
	await expect(titre).toHaveValue(nom)
})

test('« Mettre en ligne » refusé, puis partir : on retient', async ({ page }) => {
	await page.goto('/admin/collections/produits')
	await page.locator('tbody a').first().click()
	const nom = page.locator('#field-nom')
	const avant = await nom.inputValue()
	await page.route(/\/api\/produits\/\d+/, route =>
		route.request().method() === 'GET'
			? route.continue()
			: route.fulfill({ json: { errors: [{ message: 'Votre session s’est arrêtée.' }] }, status: 403 })
	)
	await nom.fill(`${avant} refusé`)
	await page.locator('#action-save').click()
	await expect(page.locator('.payload-toast-container')).toContainText('Votre session s’est arrêtée')
	await page.locator('.app-header a[href="/admin"]').first().click()
	const boite = page.getByRole('dialog', { name: 'Vos changements ne sont pas enregistrés' })
	await expect(boite.getByRole('link', { name: /Reconnectez-vous/ })).toBeVisible()
	await expect(page.getByRole('dialog')).toHaveCount(1)
	await boite.getByRole('button', { name: 'Rester ici' }).click()
	await expect(nom).toHaveValue(`${avant} refusé`)
	// reconnecté ailleurs, on peut réessayer sans rien retaper
	await expect(page.locator('#action-save')).toBeEnabled()
	await page.locator('.app-header a[href="/admin"]').first().click()
	await boite.getByRole('button', { name: 'Partir quand même' }).click()
	await expect(page).toHaveURL(/\/admin$/)
})

test('le bouton Retour ne perd rien : ni une boisson, ni une soirée', async ({ page }) => {
	await page.goto('/admin/collections/produits')
	await page.locator('tbody a').first().click()
	const nom = page.locator('#field-nom')
	const avant = await nom.inputValue()
	await nom.fill(`${avant} changé`)
	await page.goBack()
	const boite = page.getByRole('dialog', { name: 'Vos changements ne sont pas enregistrés' })
	await expect(boite).toBeVisible()
	await expect(page).toHaveURL(/produits\/\d+/)
	await boite.getByRole('button', { name: 'Rester ici' }).click()
	await expect(nom).toHaveValue(`${avant} changé`)
	await page.goBack()
	await boite.getByRole('button', { name: 'Partir quand même' }).click()
	await expect(page).toHaveURL(/collections\/produits(\?.*)?$/)

	await page.goto('/admin/collections/evenements')
	await page.locator('tbody a').first().click()
	const resume = page.locator('#field-resume')
	await expect(resume).toBeVisible()
	const adresse = page.url()
	await resume.fill('Tapé juste avant Retour')
	await page.goBack()
	await expect(page).toHaveURL(/collections\/evenements(\?.*)?$/)
	await page.goto(adresse)
	await expect(resume).toHaveValue('Tapé juste avant Retour')
})

test('session finie, puis partir : on dit de se reconnecter, et rien n’est perdu', async ({ page }) => {
	await page.goto('/admin/globals/contact')
	const champ = page.locator('main form input[type=text]:visible').first()
	const avant = await champ.inputValue()
	await page.route(/autosave=true/, route =>
		route.fulfill({ json: { errors: [{ message: 'Votre session s’est arrêtée.' }] }, status: 403 })
	)
	await champ.fill(`${avant} sans session`)
	await page.locator('.app-header a[href="/admin"]').first().click()
	const boite = page.getByRole('dialog', { name: 'Vos derniers mots ne sont pas enregistrés' })
	await expect(boite.getByRole('link', { name: /Reconnectez-vous/ })).toHaveAttribute('target', '_blank')
	await page.unroute(/autosave=true/)
	await boite.getByRole('button', { name: 'Réessayer, puis partir' }).click()
	await expect(page).toHaveURL(/\/admin$/)
	await page.goto('/admin/globals/contact')
	await expect(champ).toHaveValue(`${avant} sans session`)
	await page.locator('#action-revert-to-published').click()
	await page.getByRole('dialog').locator('#confirm-action').click()
	await expect(champ).toHaveValue(avant)
})

test('ouvrir la fiche de l’affiche, puis revenir : on continue de veiller sur la soirée', async ({ page }) => {
	const combien = () =>
		page.evaluate(
			async () =>
				(await (await fetch('/api/evenements/versions?where[parent][equals]=4&limit=0&depth=0')).json()).docs.length
		)
	await page.goto('/admin/collections/evenements/4')
	const resume = page.locator('#field-resume')
	const avant = await resume.inputValue()
	const ecrire = async (mots: string) => {
		const fait = page.waitForResponse(/autosave=true/)
		await resume.fill(mots)
		await fait
	}
	await ecrire('Un')
	const depart = await combien()
	await page.locator('.upload-relationship-details__edit').click()
	await expect(page.locator('dialog[open], .payload__modal-item[open]').first()).toBeVisible()
	await page.keyboard.press('Escape')
	await expect(page.locator('dialog[open], .payload__modal-item[open]')).toHaveCount(0)
	for (const mots of ['Un deux', 'Un deux trois', 'Un deux trois quatre']) await ecrire(mots)
	expect(await combien()).toBe(depart)
	await page.route(/autosave=true/, route => route.abort())
	await resume.fill('Sans réseau')
	await page.locator('.app-header a[href="/admin"]').first().click()
	const boite = page.getByRole('dialog', { name: 'Vos derniers mots ne sont pas enregistrés' })
	await expect(boite).toBeVisible()
	await page.unroute(/autosave=true/)
	await boite.getByRole('button', { name: 'Rester ici' }).click()
	await ecrire(avant)
})

test('un duel renommé ailleurs : nos ingrédients ne disparaissent pas en silence', async ({ page }) => {
	const autre = await page.context().newPage()
	for (const p of [page, autre]) {
		await p.goto('/admin/globals/battle-cocktails')
		await expect(p.locator('#field-gauche__nom')).toBeVisible()
	}
	const nom = await page.locator('#field-gauche__nom').inputValue()
	await autre.locator('#field-gauche__nom').fill(`${nom} corrigé`)
	await mettreEnLigne(autre)
	await page.locator('#field-gauche__ingredients').fill('Rhum\nCitron')
	await page.locator('#action-save').click()
	const boite = page.getByRole('dialog', { name: 'Quelqu’un a changé cette fiche' })
	await expect(boite).toContainText('copiez-les avant de relire')
	await boite.getByRole('button', { name: 'Rester ici' }).click()
	await expect(page.locator('#field-gauche__ingredients')).toHaveValue('Rhum\nCitron')
	await page.locator('#action-save').click()
	await boite.getByRole('button', { name: 'Relire la fiche' }).click()
	await expect(page.locator('#field-gauche__nom')).toHaveValue(`${nom} corrigé`)
	await page.locator('#field-gauche__nom').fill(nom)
	await mettreEnLigne(page)
})

test('accueil, liste, soirée, puis Retour : on revoit la liste', async ({ page }) => {
	await page.goto('/admin')
	await page.getByRole('link', { name: 'Toutes les soirées' }).click()
	await expect(page).toHaveURL(/collections\/evenements/)
	await page.locator('tbody a').first().click()
	await expect(page.locator('#field-resume')).toBeVisible()
	await page.goBack()
	await expect(page).toHaveURL(/collections\/evenements(\?.*)?$/)
	await expect(page.locator('tbody a').first()).toBeVisible()
	await expect(page.locator('#field-resume')).toHaveCount(0)
	// et en abandonnant une boisson changée
	await page.goto('/admin/collections/produits')
	await page.locator('tbody a').first().click()
	await page.locator('#field-nom').fill('Abandonné')
	await page.goBack()
	await page.getByRole('button', { name: 'Partir quand même' }).click()
	await expect(page.locator('tbody a').first()).toBeVisible()
	await expect(page.locator('#field-nom')).toHaveCount(0)
})

test('4500 € au lieu de 4,50 € sur la fiche d’une boisson : on demande', async ({ page }) => {
	await page.goto('/admin/collections/produits')
	await page.locator('tbody a').first().click()
	const prix = page.locator('#field-prix')
	const avant = await prix.inputValue()
	await prix.fill('950')
	await page.locator('#action-save').click()
	const boite = page.getByRole('dialog')
	await expect(boite).toContainText('950 €, au lieu de')
	await boite.locator('#confirm-cancel').click()
	await prix.fill(avant)
	const enLigne = await page.evaluate(async () =>
		(await fetch(location.pathname.replace('/admin/collections', '/api'))).json()
	)
	expect(String(enLigne.prix)).toBe(avant)
})

test('« Remettre » reste affiché jusqu’à la mise en ligne, pas après', async ({ page }) => {
	await page.goto('/admin/collections/evenements/5')
	const resume = page.locator('#field-resume')
	for (const mots of ['Première', 'Deuxième']) {
		await resume.fill(mots)
		await mettreEnLigne(page)
		await page.reload()
	}
	await page.goto('/admin/collections/evenements/5/versions')
	await page.getByRole('button', { name: 'Remettre' }).first().click()
	await page.getByRole('button', { name: 'Oui, remettre' }).click()
	const messages = page.locator('.payload-toast-container')
	await expect(messages).toContainText('pas encore sur le site')
	await mettreEnLigne(page)
	await expect(messages).not.toContainText('pas encore sur le site')
})

test('les mots pas finis d’un autre ne partent pas en ligne pendant qu’on confirme', async ({ page }) => {
	const autre = await page.context().newPage()
	await page.goto('/admin')
	const id = await page.evaluate(async () => {
		const corps = {
			_status: 'published',
			date: '2020-02-07T12:00:00.000Z',
			genre: 'quiz',
			resume: 'Rendez-vous samedi',
			titre: 'À deux',
		}
		const options = { body: JSON.stringify(corps), headers: { 'Content-Type': 'application/json' }, method: 'POST' }
		return (await (await fetch('/api/evenements', options)).json()).doc.id
	})
	for (const p of [page, autre]) {
		await p.goto(`/admin/collections/evenements/${id}`)
		await expect(p.locator('#field-resume')).toHaveValue('Rendez-vous samedi')
	}
	const enLigne = () =>
		page.evaluate(async n => (await (await fetch(`/api/evenements/${n}?depth=0`)).json()).resume, id)
	const fait = autre.waitForResponse(/autosave=true/)
	await autre.locator('#field-resume').fill('Pas finis, samedi')
	await fait
	// la sauvegarde automatique rapporte ces mots pendant qu'on clique
	await page.locator('#field-heure').fill('20h10')
	await page.locator('#action-save').click()
	const oui = page.getByRole('button', { name: 'Oui, mettre en ligne' })
	const relire = page.getByRole('dialog', { name: 'Quelqu’un a changé cette fiche' })
	// le texte dit samedi, la soirée est un vendredi : on demande d'abord
	await expect(oui).toBeVisible()
	await expect(page.locator('#field-resume')).toHaveValue('Pas finis, samedi')
	await oui.click()
	await expect(relire).toContainText('En bref')
	expect(await enLigne()).toBe('Rendez-vous samedi')
	// relu : le second clic met en ligne
	await relire.getByRole('button', { name: 'Rester ici' }).click()
	await page.waitForTimeout(2100)
	await page.locator('#action-save').click()
	await oui.click()
	await expect.poll(enLigne).toBe('Pas finis, samedi')

	// la deuxième fois, on le redit
	const messages = page.locator('.payload-toast-container')
	await page.reload()
	await autre.reload()
	for (const mots of ['Encore', 'Et encore']) {
		const ecrit = autre.waitForResponse(/autosave=true/)
		await autre.locator('#field-resume').fill(mots)
		await ecrit
		const recu = page.waitForResponse(/autosave=true/)
		await page.locator('#field-heure').fill(mots === 'Encore' ? '20h20' : '20h30')
		await recu
		await expect(messages).toContainText('Quelqu’un d’autre vient de changer')
		await messages.locator('[data-close-button]').first().click()
		await expect(page.getByText('Quelqu’un d’autre vient de changer')).toHaveCount(0)
	}
	// à la corbeille, elle n'est plus « En ligne »
	await page.evaluate(
		n =>
			fetch(`/api/evenements/${n}`, {
				body: JSON.stringify({ deletedAt: new Date().toISOString() }),
				headers: { 'Content-Type': 'application/json' },
				method: 'PATCH',
			}),
		id
	)
	await page.goto('/admin/collections/evenements/trash')
	const ligne = page.locator('tbody tr', { hasText: 'À deux' })
	await expect(ligne).toContainText('À la corbeille')
	await expect(ligne).not.toContainText('En ligne')
})

test('une image changée dans sa fenêtre : ni Retour ni Échap ne la perdent', async ({ page }) => {
	await page.goto('/admin/collections/evenements?search=Kaamelott')
	await page.locator('tbody a', { hasText: 'Kaamelott' }).first().click()
	await page.locator('.upload-relationship-details__edit').click()
	const description = page.locator('.doc-drawer #field-description')
	await description.fill('Une description changée')
	await page.goBack()
	const boite = page.getByRole('dialog', { name: 'Vos changements ne sont pas enregistrés' })
	await expect(boite).toContainText('Garder cette image')
	await boite.getByRole('button', { name: 'Rester ici' }).click()
	await expect(description).toHaveValue('Une description changée')
	await description.press('Escape')
	await expect(page.locator('[id^="leave-without-saving"]').first()).toBeVisible()
	await page.locator('[id^="leave-without-saving"] #confirm-cancel').click()
	await expect(description).toHaveValue('Une description changée')
	await page.goBack()
	await boite.getByRole('button', { name: 'Partir quand même' }).click()
	await expect(page.locator('tbody a').first()).toBeVisible()
})

test('ajouter une boisson à 450 € : on demande avant', async ({ page }) => {
	await page.goto('/admin/carte-et-prix')
	const rayon = page.locator('section', { has: page.getByRole('heading', { name: 'Bières pression' }) })
	await rayon.getByRole('button', { name: '+ Ajouter ici' }).click()
	await rayon.getByLabel('Nom').fill('Bière sans virgule')
	await rayon.getByLabel('Prix, 25 cl').fill('450')
	await rayon.getByRole('button', { name: 'Ajouter à la carte' }).click()
	await expect(rayon).toContainText('450 €, c’est bien ça ?')
	await rayon.getByLabel('Prix, 25 cl').fill('4,50')
	await rayon.getByRole('button', { name: 'Ajouter à la carte' }).click()
	await expect(rayon).toContainText('est sur la carte')
	await page.evaluate(async () => {
		const { docs } = await (await fetch('/api/produits?where[nom][equals]=Bière sans virgule')).json()
		await fetch(`/api/produits/${docs[0].id}`, { method: 'DELETE' })
	})
})

test('connexion lente : ce qu’on remplit pendant une sauvegarde reste rempli', async ({ page }) => {
	await page.goto('/admin/collections/evenements/create')
	await page.waitForURL(/evenements\/\d+/)
	let lent = true
	await page.route(/autosave=true/, async route => {
		const reponse = await route.fetch()
		if (lent) await new Promise(r => setTimeout(r, 3000))
		await route.fulfill({ response: reponse })
	})
	const envoi = page.waitForRequest(/autosave=true/)
	const retour = page.waitForResponse(/autosave=true/)
	await page.locator('#field-titre').fill('Nuit au ralenti')
	await envoi
	// trois champs l'un après l'autre, avant que la réponse n'arrive
	await page.locator('#field-date input').fill('15/01/2027')
	await page.locator('#field-heure').click()
	await page.locator('#field-heure').fill('20h30')
	await page.locator('#field-resume').fill('Au ralenti')
	await retour
	lent = false
	await expect
		.poll(async () => {
			const lue = await page.evaluate(async () =>
				(await fetch(`${location.pathname.replace('/admin/collections', '/api')}?depth=0&draft=true`)).json()
			)
			return [lue.titre, lue.date?.slice(0, 10), lue.heure, lue.resume]
		})
		.toEqual(['Nuit au ralenti', '2027-01-15', '20:30', 'Au ralenti'])
	await expect(page.locator('#field-date input')).toHaveValue(/15 janv/)
	await expect(page.locator('#field-heure')).toHaveValue(/20.30/)
	await expect(page.locator('#field-resume')).toHaveValue('Au ralenti')
	await page.evaluate(() => fetch(location.pathname.replace('/admin/collections', '/api'), { method: 'DELETE' }))
})
