import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'

import { test as base, expect, type Locator, type Page } from '@playwright/test'

/**
 * Pages publiques couvertes : [nom de la capture, chemin, statut HTTP attendu, h1]. La 404 n'a pas de h1 (null).
 * Une route ajoutée au sitemap doit être ajoutée ici : seo.spec.ts le vérifie.
 */
export const PAGES: ReadonlyArray<readonly [string, string, number, string | null]> = [
	['accueil', '/', 200, 'La Taverne Des Aventuriers'],
	['carte', '/carte', 200, 'Carte & Boissons - Cocktails et Menu de La Taverne des Aventuriers'],
	['evenements', '/evenements', 200, 'Événements & Animations'],
	['evenement-detail', '/evenements/soiree-1ans', 200, '1 Ans de la Taverne des Aventuriers !'],
	[
		'evenement-a-la-une',
		'/evenements/programme-novembre-2026',
		200,
		"Programmation Novembre 2026 - La Taverne s'Anime !",
	],
	['bibliotheque-de-jeux', '/bibliotheque-de-jeux', 200, 'Ludothèque'],
	['contact', '/contact', 200, 'Adresse'],
	['reservation', '/reservation', 200, 'Réservation - Bar à Jeux La Taverne des Aventuriers à Nantes'],
	['qui-sommes-nous', '/qui-sommes-nous', 200, 'Qui Sommes-nous ?'],
	['battle-cocktails', '/battle/cocktails', 200, 'Bataille de Cocktails'],
	['battle-mocktails', '/battle/mocktails', 200, 'Bataille de Mocktails'],
	['mentions-legales', '/mentions-legales', 200, 'Mentions Légales'],
	['plan-du-site', '/plan-du-site', 200, 'Plan du site'],
	['og-generator', '/og-generator', 200, 'La Taverne Des Aventuriers'],
	['404', '/page-inexistante', 404, null],
	['evenement-inconnu', '/evenements/evenement-inconnu', 404, null],
]

// Fichier wasm de Rive : celui du paquet installé, vu depuis @rive-app/react-canvas qui l'emploie.
const depuisRive = createRequire(createRequire(__filename).resolve('@rive-app/react-canvas'))
const DOSSIER_RIVE = dirname(depuisRive.resolve('@rive-app/canvas/package.json'))
const VERSION_RIVE: string = JSON.parse(readFileSync(join(DOSSIER_RIVE, 'package.json'), 'utf8')).version
const ADRESSE_WASM_RIVE = `https://unpkg.com/@rive-app/canvas@${VERSION_RIVE}/rive.wasm`

/** Erreur console, ou réponse 4xx/5xx du site, relevée pendant un test. */
type Incident = { adresse: string; statut?: number; texte: string }

const estLocale = (adresse: string) => URL.canParse(adresse) && new URL(adresse).hostname === '127.0.0.1'

/**
 * Chaque test tourne hors ligne : tout ce qui ne vient pas du serveur local est refusé (Vimeo, Google Analytics,
 * Umami…). Seule exception, le wasm de Rive : le site le demande à unpkg.com, il est servi ici depuis node_modules, et
 * seulement si la version demandée est celle du paquet installé. Les exceptions JavaScript de la page sont relevées.
 * `incidents` relève en plus les erreurs console et les réponses en erreur : à demander dans les tests qui ouvrent une
 * seule page (un parcours qui change de page interrompt des préchargements, ce que Next peut signaler en console).
 */
export const test = base.extend<{ erreursPage: string[]; incidents: Incident[] }>({
	erreursPage: [
		async ({ page }, use) => {
			const erreurs: string[] = []
			page.on('pageerror', erreur => erreurs.push(String(erreur)))
			await page.context().route('**/*', route => {
				const adresse = route.request().url()
				if (adresse === ADRESSE_WASM_RIVE) {
					return route.fulfill({
						contentType: 'application/wasm',
						headers: { 'access-control-allow-origin': '*' },
						path: join(DOSSIER_RIVE, 'rive.wasm'),
					})
				}
				return estLocale(adresse) ? route.continue() : route.abort('blockedbyclient')
			})
			await use(erreurs)
		},
		{ auto: true },
	],
	incidents: async ({ page }, use) => {
		const incidents: Incident[] = []
		page.on('console', message => {
			const adresse = message.location().url
			// Une ressource d'un domaine refusé plus haut écrit une erreur console à l'adresse de ce domaine.
			const domaineRefuse = URL.canParse(adresse) && !estLocale(adresse)
			if (message.type() === 'error' && !domaineRefuse) incidents.push({ adresse, texte: message.text() })
		})
		// 127.0.0.1 quel que soit le port : les images de fond peuvent venir directement du faux PocketBase.
		page.on('response', reponse => {
			const adresse = reponse.url()
			if (reponse.status() >= 400 && estLocale(adresse)) {
				incidents.push({
					adresse,
					statut: reponse.status(),
					texte: `${reponse.request().method()} ${reponse.status()}`,
				})
			}
		})
		await use(incidents)
	},
})

/**
 * Incidents à signaler. Sur une page qui doit répondre 404, les 404 de son adresse sont normaux : le document, le POST
 * de l'action serveur du menu, et le message que Chromium écrit en console pour chacun.
 */
export function incidentsInattendus(incidents: Incident[], adressePage: string, statutAttendu: number) {
	return incidents.filter(({ adresse, statut, texte }) => {
		const est404 = statut === 404 || (statut === undefined && texte.includes('status of 404'))
		return !(statutAttendu === 404 && est404 && adresse === adressePage)
	})
}

export { expect }

/**
 * Zones neutralisées dans les captures, faute de pouvoir les figer :
 * - la vidéo Vimeo de l'accueil (lecteur tiers, bloqué hors ligne) ;
 * - les animations Rive (canvas : chevalier de la page 404), qui avancent avec le temps.
 * Elles restent dans la mise en page (visibility), seul leur contenu est masqué.
 */
export const STYLE_CAPTURE = `
	iframe[src*="vimeo"], canvas { visibility: hidden !important; }
`

/**
 * Fait défiler toute la page pour déclencher les apparitions au défilement, puis attend images et polices.
 * `style` (captures seulement) est posé avant les dernières attentes, comme lors de la production des références.
 */
export async function preparerPage(page: Page, style?: string) {
	// Pas d'horloge figée côté navigateur : GSAP avance avec Date.now, le chargeur ne disparaîtrait jamais.
	// Les dates affichées dépendent du serveur, figé par DATE_FIGEE (scripts/instantane/figer-date.mjs).
	// Le chargeur finit à opacité 0 (il reste dans le DOM) : on attend cet état, échec franc sinon.
	await page.waitForFunction(
		() => [...document.querySelectorAll('.loader-wrapper')].every(e => getComputedStyle(e).opacity === '0'),
		null,
		{ polling: 100, timeout: 20_000 }
	)
	const hauteurVue = page.viewportSize()?.height ?? 900
	for (let y = 0, tours = 0; tours < 400; tours++) {
		const total = await page.evaluate(() => document.documentElement.scrollHeight)
		if (y >= total) break
		await page.evaluate(v => window.scrollTo({ behavior: 'instant', top: v }), y)
		await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))))
		y += Math.round(hauteurVue * 0.7)
	}
	await page.evaluate(() => window.scrollTo({ behavior: 'instant', top: document.documentElement.scrollHeight }))
	// Rattrapage : éléments encore à opacité 0 parce que leur IntersectionObserver a été manqué.
	for (let passe = 0; passe < 4; passe++) {
		const reste = await page.evaluate(async () => {
			const caches = [
				...document.querySelectorAll<HTMLElement>('body [style*="opacity:0"], body [style*="opacity: 0"]'),
			].filter(e => e.getBoundingClientRect().height > 0 && !e.closest('.loader-wrapper'))
			for (const e of caches) {
				e.scrollIntoView({ behavior: 'instant', block: 'center' })
				await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))
			}
			return caches.length
		})
		if (!reste) break
	}
	await page.evaluate(async () => {
		const images = [...document.images]
		for (const image of images) image.loading = 'eager'
		const limite = Date.now() + 30_000
		while (Date.now() < limite && images.some(i => !i.complete)) await new Promise(r => setTimeout(r, 100))
		await Promise.all(images.filter(i => i.complete && i.naturalWidth).map(i => i.decode().catch(() => {})))
		await document.fonts.ready
	})
	await page.evaluate(() => window.scrollTo({ behavior: 'instant', top: 0 }))
	if (style) await page.addStyleTag({ content: style })
	await page.waitForLoadState('networkidle')
	// Laisse finir les animations JS (GSAP, framer-motion) relancées par le retour en haut de page.
	await page.waitForFunction(
		() =>
			document.getAnimations().filter(
				a =>
					a.playState === 'running' &&
					// Les animations liées au défilement (frise des événements) ne finissent jamais : on les ignore.
					a.timeline === document.timeline &&
					a.effect?.getComputedTiming().iterations !== Number.POSITIVE_INFINITY
			).length === 0,
		null,
		{ polling: 200, timeout: 15_000 }
	)
}

/** Images affichées mais cassées ou jamais arrivées. Celles que la mise en page masque ne se chargent pas : ignorées. */
export function imagesCassees(page: Page) {
	return page.evaluate(() =>
		[...document.images]
			.filter(image => image.getClientRects().length > 0 && !(image.complete && image.naturalWidth > 0))
			.map(image => image.currentSrc || image.src)
	)
}

/**
 * Éléments restés à opacité 0, hors chargeur : une animation d'apparition qui n'a pas joué. toBeVisible de Playwright
 * ne les voit pas, il accepte l'opacité 0.
 */
export function elementsTransparents(page: Page) {
	return page.evaluate(() =>
		[...document.querySelectorAll('body *')]
			.filter(
				e =>
					getComputedStyle(e).opacity === '0' && e.getBoundingClientRect().height > 0 && !e.closest('.loader-wrapper')
			)
			.map(e => `<${e.tagName.toLowerCase()} class="${e.getAttribute('class')}">`)
	)
}

/** Nombre de pixels peints dans un canvas 2D. */
export function pixelsPeints(canvas: Locator) {
	return canvas.evaluate(element => {
		const source = element as HTMLCanvasElement
		const { height, width } = source
		const contexte = Object.assign(document.createElement('canvas'), { height, width }).getContext('2d')
		if (!contexte || !height || !width) return 0
		contexte.drawImage(source, 0, 0)
		const { data } = contexte.getImageData(0, 0, width, height)
		let peints = 0
		for (let i = 3; i < data.length; i += 4) if (data[i] > 0) peints++
		return peints
	})
}

/**
 * Pour les captures pleine page : masque les éléments fixes (barre de navigation, menu mobile, bouton de retour
 * en haut). En émulation téléphone, Chromium les dessine à une hauteur qui varie d'une capture pleine page à
 * l'autre ; ils sont vérifiés à part, dans la capture de l'écran d'ouverture.
 */
export async function masquerElementsFixes(page: Page) {
	await page.evaluate(() => {
		for (const element of document.querySelectorAll<HTMLElement>('body *')) {
			if (getComputedStyle(element).position === 'fixed') element.style.setProperty('visibility', 'hidden', 'important')
		}
	})
}
