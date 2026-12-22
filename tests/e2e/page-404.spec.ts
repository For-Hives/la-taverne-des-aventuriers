// La page 404 charge son menu par une action serveur : elle doit rester utilisable quand PocketBase ne répond pas.
import { expect, test } from './outils'

test("404 sans menu : le lien vers l'accueil reste affiché, sans exception", async ({ erreursPage, page }) => {
	await page.route('**/page-inexistante', route =>
		route.request().method() === 'POST' ? route.abort('failed') : route.fallback()
	)
	const echecDuMenu = page.waitForEvent('requestfailed', requete => requete.method() === 'POST')
	const reponse = await page.goto('/page-inexistante')
	expect(reponse?.status()).toBe(404)
	await echecDuMenu
	await expect(page.getByRole('link', { name: 'Home' }).filter({ visible: true })).toHaveAttribute('href', '/')
	await expect(page.getByText('Loading...')).toHaveCount(0)
	expect(erreursPage).toEqual([])
})
