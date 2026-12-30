/**
 * Photographie les pages du site pour l'accueil de l'admin : `node scripts/vignettes-admin.mjs`, le site lancé en local.
 * À relancer quand une page change d'allure.
 */
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'
import sharp from 'sharp'

const BASE = process.env.BASE ?? 'http://localhost:3310'
const DOSSIER = 'public/assets/admin'
const PAGES = {
	accueil: '/',
	agenda: '/evenements',
	contact: '/contact',
	'la-carte': '/carte',
	ludotheque: '/bibliotheque-de-jeux',
	'qui-sommes-nous': '/qui-sommes-nous',
	reservation: '/reservation',
	site: '/',
}

await mkdir(DOSSIER, { recursive: true })
const navigateur = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const contexte = await navigateur.newContext({ locale: 'fr-FR', viewport: { height: 800, width: 1280 } })
await contexte.route(/googletagmanager|google-analytics|umami/, r => r.abort())
await Promise.all(
	Object.entries(PAGES).map(async ([slug, adresse]) => {
		const page = await contexte.newPage()
		await page.goto(BASE + adresse, { waitUntil: 'load' })
		await page.addStyleTag({ content: 'nextjs-portal { display: none }' })
		if (slug === 'site') await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
		await page.waitForTimeout(5000)
		const image = await page.screenshot()
		await sharp(image).resize(640).webp({ quality: 78 }).toFile(`${DOSSIER}/${slug}.webp`)
	})
)
await navigateur.close()
