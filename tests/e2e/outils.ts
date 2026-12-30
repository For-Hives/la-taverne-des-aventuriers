import { test as base, expect, type Page } from '@playwright/test'

/** Aucune mesure d'audience pendant les tests ; et toute erreur dans la page fait échouer le test. */
export const test = base.extend<{ erreurs: string[] }>({
	erreurs: [
		async ({ context, page }, use) => {
			const erreurs: string[] = []
			await context.route(/googletagmanager|google-analytics|umami|youtube|google\.com\/maps/, r => r.abort())
			page.on('pageerror', e => erreurs.push(e.message))
			page.on('response', r => {
				if (r.status() >= 500) erreurs.push(`${r.status()} ${r.url()}`)
			})
			await use(erreurs)
			expect(erreurs, 'erreurs dans la page').toEqual([])
		},
		{ auto: true },
	],
})
export { expect }

export const PAGES = [
	'/',
	'/evenements',
	'/evenements/soiree-loup-garou-decembre26',
	'/soirees/loup-garou',
	'/soirees/quiz',
	'/carte',
	'/battle/cocktails',
	'/battle/mocktails',
	'/bibliotheque-de-jeux',
	'/reservation',
	'/contact',
	'/qui-sommes-nous',
	'/mentions-legales',
	'/plan-du-site',
] as const

/** Parcourt toute la page, pour que les images qui attendent d'être vues se chargent. */
export async function derouler(page: Page) {
	await page.evaluate(async () => {
		for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight * 0.8) {
			scrollTo(0, y)
			await new Promise(r => setTimeout(r, 40))
		}
		scrollTo(0, 0)
	})
}
/** « 2027-03-12 », dans n jours, au calendrier de Nantes : après minuit, l'heure universelle est encore à la veille. */
export const dans = (n: number) => {
	const ici = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' })
	return new Date(Date.parse(`${ici}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10)
}

const estMardi = (jour: string) => new Date(`${jour}T12:00:00Z`).getUTCDay() === 2
/** Pareil, un jour où la taverne ouvre : le mardi, l'admin demanderait si c'est voulu. */
export const dansOuvert = (n: number) => dans(estMardi(dans(n)) ? n + 1 : n)
export const prochainMardi = () => dans([7, 8, 9, 10, 11, 12, 13].find(n => estMardi(dans(n))) ?? 7)
