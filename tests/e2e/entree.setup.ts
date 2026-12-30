import { CLE, COMPTE, MOT_DE_PASSE } from '../outils/reglages'
import { expect, test } from './outils'

test('entrer, puis se connecter', async ({ page }) => {
	await page.goto('/admin')
	await page.getByLabel(/mot de passe/i).fill(MOT_DE_PASSE)
	await page.getByRole('button', { name: 'Pousser la porte' }).click()
	await page.waitForURL('**/admin/login**')
	await page.locator('#field-email').fill(COMPTE.email)
	await page.locator('#field-password').fill(COMPTE.password)
	await page.locator('form button[type=submit]').click()
	await expect(page.getByRole('heading', { level: 1, name: /Bon(jour|soir) Samuel/ })).toBeVisible()
	await page.context().storageState({ path: CLE })
})
