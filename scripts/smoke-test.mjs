// Test de fumée : démarre le site déjà construit (next start) contre le faux PocketBase et contrôle les pages principales.
// Lancer avec : pnpm test (après pnpm build:ci).
import { spawn } from 'node:child_process'

const PORT = Number(process.env.SMOKE_PORT ?? 13100)
const BASE = `http://127.0.0.1:${PORT}`

// [chemin, statut attendu, texte attendu dans le HTML : il prouve que la donnée du faux PocketBase arrive bien dans la page,
//  textes interdits facultatifs]
const PAGES = [
	['/', 200, 'soiree-jeux'],
	['/carte', 200, 'Cocktail factice'],
	['/evenements', 200, 'soiree-future'],
	['/evenements/soiree-future', 200, 'soiree-future'],
	// Images des événements : taille annoncée au navigateur, sinon il demande du 3840 px à l'optimiseur pour une boîte de 700 px.
	['/evenements', 200, 'sizes="(min-width: 1024px) 768px, 100vw"'],
	['/bibliotheque-de-jeux', 200, 'eux games_hero_title'],
	['/contact', 200, 'ontact schedule_title'],
	['/reservation', 200, 'éservation how_to_title'],
	['/qui-sommes-nous', 200, 'ui who_are_we_title'],
	['/battle/cocktails', 200, 'Cocktail A'],
	// La canonical de la battle des cocktails pointait vers /battle, qui n'existe pas (404).
	[
		'/battle/cocktails',
		200,
		'href="https://latavernedesaventuriers.fr/battle/cocktails"',
		['href="https://latavernedesaventuriers.fr/battle"'],
	],
	['/battle/mocktails', 200, 'Mocktail A'],
	['/mentions-legales', 200, 'Mentions'],
	['/plan-du-site', 200, 'Plan du site | La Taverne des Aventuriers'],
	// Contrôle de santé de Coolify : 200 sans dépendre de PocketBase (voir aussi le serveur sans PocketBase plus bas).
	['/api/health', 200, '{"status":"ok"}'],
	['/page-qui-n-existe-pas', 404, ''],
	// Un événement inconnu doit donner la 404 du site, pas une erreur 500.
	['/evenements/evenement-inconnu', 404, 'noindex', ['could not be found', 'Événement non trouvé']],
	// Une erreur de PocketBase autre que « introuvable » doit rester une erreur, jamais une 404.
	['/evenements/erreur-serveur-simulee', 500, ''],
]

// Coloration du CMS : *L*a → L en rouge. Le faux PocketBase met des astérisques dans des champs de chaque type de
// rendu (scripts/fake-pocketbase.mjs). [chemin, fragments HTML attendus]
const ROUGE = texte => `<span class="text-custom-red-100">${texte}</span>`
const COLORED = [
	[
		'/',
		[
			`${ROUGE('É')}vénement soiree-jeux`,
			`${ROUGE('La&nbsp;Taverne')}&nbsp;bar_title`,
			`${ROUGE('R')}éservez reservation_card description`,
		],
	],
	['/evenements', [`${ROUGE('É')}vénement soiree-future`, `${ROUGE('É')}vénement soiree-quiz`]],
	['/evenements/soiree-future', [`${ROUGE('É')}vénement soiree-future</h1>`]],
	['/contact', [`${ROUGE('C')}ontact schedule_title`, `${ROUGE('Nous trouver')} howtosection_title`]],
	['/bibliotheque-de-jeux', [`${ROUGE('J')}eux games_hero_title`, `${ROUGE('C')}arte card1_title`]],
	['/reservation', [`${ROUGE('R')}éservation how_to_title`]],
	['/qui-sommes-nous', [`${ROUGE('Q')}ui who_are_we_title`]],
	['/battle/cocktails', [`${ROUGE('C')}ocktail A`]],
	['/battle/mocktails', [`${ROUGE('M')}ocktail A`]],
	// Plan du site : le titre de l'événement en texte brut, sans astérisque.
	['/plan-du-site', ['>Événement soiree-future<']],
]

/** Textes bruts d'une page : title, meta, alt, aria-label et JSON-LD ne doivent montrer aucune astérisque. */
function plainTexts(html) {
	const decode = text => text.replaceAll('&quot;', '"').replaceAll('&amp;', '&')
	return [
		...[...html.matchAll(/<title>([^<]*)<\/title>/g)].map(match => `title : ${match[1]}`),
		...[...html.matchAll(/<meta [^>]*content="([^"]*)"/g)].map(match => `meta : ${decode(match[1])}`),
		...[...html.matchAll(/ (alt|aria-label)="([^"]*)"/g)].map(match => `${match[1]} : ${decode(match[2])}`),
		...[...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map(
			match => `JSON-LD : ${match[1]}`
		),
	]
}

async function checkColoredTitles() {
	const failures = []
	for (const [path, fragments] of COLORED) {
		const html = await (await fetch(BASE + path)).text()
		for (const fragment of fragments) {
			const ok = html.includes(fragment)
			console.log(`${ok ? 'ok ' : 'KO '} ${path} coloré : ${fragment}`)
			if (!ok) failures.push(`${path} : ${fragment}`)
		}
		const withStars = plainTexts(html).filter(text => text.includes('*'))
		console.log(`${withStars.length === 0 ? 'ok ' : 'KO '} ${path} sans astérisque en texte brut`)
		for (const text of withStars) {
			console.log(`    ${text.slice(0, 160)}`)
			failures.push(`${path} : astérisque dans ${text.slice(0, 60)}`)
		}
	}
	return failures
}

// Chevalier de la page 404 : fichiers Rive intacts (ils avaient été réencodés en UTF-8, ce qui les rendait illisibles).
const RIVE = [
	['/assets/animation/chevalier.riv', 4681635],
	['/assets/animation/chevaliermobile.riv', 4681655],
]

// PocketBase injoignable : port fermé, mais jeton présent pour passer par le vrai chemin d'appel.
const OUTAGE_PORT = PORT + 1
const OUTAGE_PB_URL = `http://127.0.0.1:${Number(process.env.SMOKE_CLOSED_PORT ?? PORT + 2)}`

function startServer(port, env = {}) {
	return spawn('pnpm', ['exec', 'next', 'start', '-H', '127.0.0.1', '-p', String(port)], {
		detached: true,
		env: { ...process.env, ...env },
		stdio: ['ignore', 'inherit', 'inherit'],
	})
}

const servers = [startServer(PORT)]

async function waitForServer(base) {
	for (let attempt = 0; attempt < 60; attempt += 1) {
		try {
			await fetch(`${base}/favicon.ico`)
			return
		} catch {
			await new Promise(resolve => setTimeout(resolve, 500))
		}
	}
	throw new Error('next start ne répond pas')
}

const SITE = 'https://latavernedesaventuriers.fr'
const SITEMAP_URLS = [
	SITE,
	...[
		'/carte',
		'/evenements',
		'/bibliotheque-de-jeux',
		'/reservation',
		'/contact',
		'/qui-sommes-nous',
		'/battle/cocktails',
		'/battle/mocktails',
		'/mentions-legales',
		'/plan-du-site',
	].map(path => SITE + path),
	// Événements du faux PocketBase (scripts/fake-pocketbase.mjs), qui les renvoie sans les trier.
	...['soiree-future', 'soiree-passee', 'soiree-jeux', 'soiree-quiz'].map(slug => `${SITE}/evenements/${slug}`),
]

/** Intégration : /sitemap.xml et /robots.txt tels que le build de production les sert. */
async function checkSitemapAndRobots() {
	const failures = []
	const check = (ok, label) => {
		console.log(`${ok ? 'ok ' : 'KO '} ${label}`)
		if (!ok) failures.push(label)
	}

	const sitemap = await fetch(`${BASE}/sitemap.xml`)
	const xml = await sitemap.text()
	check(sitemap.status === 200, `${sitemap.status} /sitemap.xml`)
	check(
		sitemap.headers.get('content-type')?.startsWith('application/xml'),
		`/sitemap.xml en ${sitemap.headers.get('content-type')}`
	)
	check(xml.includes('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"'), '/sitemap.xml : balise urlset')
	const locs = [...xml.matchAll(/<loc>([^<]*)<\/loc>/g)].map(match => match[1])
	check(JSON.stringify(locs) === JSON.stringify(SITEMAP_URLS), `/sitemap.xml : ${locs.length} adresses attendues`)
	check(!xml.includes('og-generator'), '/sitemap.xml sans /og-generator')
	check(xml.includes('<lastmod>2026-01-01T00:00:00.000Z</lastmod>'), '/sitemap.xml : date des événements')

	const robots = await fetch(`${BASE}/robots.txt`)
	const txt = await robots.text()
	check(robots.status === 200, `${robots.status} /robots.txt`)
	check(
		robots.headers.get('content-type')?.startsWith('text/plain'),
		`/robots.txt en ${robots.headers.get('content-type')}`
	)
	check(/^User-Agent: \*$/m.test(txt) && /^Allow: \/$/m.test(txt), '/robots.txt : tout le site autorisé')
	check(/^Disallow: \/og-generator$/m.test(txt), '/robots.txt : /og-generator interdit')
	check(txt.includes(`Sitemap: ${SITE}/sitemap.xml`), '/robots.txt : adresse du sitemap')
	return failures
}

// En-têtes de sécurité (next.config.ts) : sur une page, une ressource statique et une 404. Pas d'en-tête X-Powered-By.
const SECURITY_HEADERS = {
	'permissions-policy': 'camera=(), microphone=(), geolocation=(), payment=()',
	'referrer-policy': 'strict-origin-when-cross-origin',
	'strict-transport-security': 'max-age=31536000',
	'x-content-type-options': 'nosniff',
	'x-frame-options': 'SAMEORIGIN',
}

async function checkSecurityHeaders() {
	const failures = []
	for (const path of ['/', '/carte', '/robots.txt', '/page-qui-n-existe-pas']) {
		const res = await fetch(BASE + path)
		await res.text()
		const wrong = Object.entries(SECURITY_HEADERS).filter(([name, value]) => res.headers.get(name) !== value)
		const poweredBy = res.headers.get('x-powered-by')
		const ok = wrong.length === 0 && poweredBy === null
		console.log(`${ok ? 'ok ' : 'KO '} ${path} en-têtes de sécurité`)
		for (const [name] of wrong) console.log(`    ${name} : ${res.headers.get(name)}`)
		if (poweredBy !== null) console.log(`    x-powered-by : ${poweredBy}`)
		if (!ok) failures.push(`${path} : en-têtes de sécurité`)
	}
	// /battle n'existe pas : redirection vers la battle des cocktails (lien encore présent dans le CMS).
	const battle = await fetch(`${BASE}/battle`, { redirect: 'manual' })
	await battle.text()
	const battleOk = battle.status === 307 && battle.headers.get('location') === '/battle/cocktails'
	console.log(`${battleOk ? 'ok ' : 'KO '} ${battle.status} /battle → ${battle.headers.get('location')}`)
	if (!battleOk) failures.push('/battle : redirection')
	return failures
}

const hasReplacementChar = bytes => {
	for (let i = 0; i + 2 < bytes.length; i += 1) {
		if (bytes[i] === 0xef && bytes[i + 1] === 0xbf && bytes[i + 2] === 0xbd) return true
	}
	return false
}

async function main() {
	await waitForServer(BASE)
	const failures = []
	for (const [path, status, marker, forbidden = []] of PAGES) {
		const res = await fetch(BASE + path)
		const html = await res.text()
		const ok = res.status === status && html.includes(marker) && !forbidden.some(text => html.includes(text))
		console.log(`${ok ? 'ok ' : 'KO '} ${res.status} ${path}`)
		if (!ok) failures.push(path)
	}
	// L'optimiseur d'images repose sur sharp : une image locale doit ressortir en WebP.
	const image = await fetch(`${BASE}/_next/image?url=%2Fassets%2Fimages%2Felfattention.png&w=256&q=75`, {
		headers: { accept: 'image/webp' },
	})
	const imageOk = image.status === 200 && image.headers.get('content-type') === 'image/webp'
	console.log(`${imageOk ? 'ok ' : 'KO '} ${image.status} ${image.headers.get('content-type')} /_next/image`)
	if (!imageOk) failures.push('/_next/image')
	// Hôtes d'images (next.config.ts) : hors des fichiers du PocketBase du site, l'optimiseur refuse (400) sans rien
	// télécharger, avec les mêmes largeur et qualité que l'image locale ci-dessus. Avant, tout sous-domaine des
	// domaines du site et de andy-cinquin.fr était accepté.
	for (const url of [
		'https://autre.latavernedesaventuriers.fr/photo.png',
		'https://autre.latavernedesaventuriers.com/photo.png',
		'https://autre.andy-cinquin.fr/photo.png',
		'https://api.latavernedesaventuriers.fr/hors-fichiers/photo.png',
		'http://api.latavernedesaventuriers.fr/api/files/collection/id/photo.png',
		'https://api.latavernedesaventuriers.fr:8443/api/files/collection/id/photo.png',
	]) {
		const refus = await fetch(`${BASE}/_next/image?url=${encodeURIComponent(url)}&w=256&q=75`)
		await refus.text()
		const refusOk = refus.status === 400
		console.log(`${refusOk ? 'ok ' : 'KO '} ${refus.status} /_next/image refuse ${url}`)
		if (!refusOk) failures.push(`/_next/image accepte ${url}`)
	}
	failures.push(...(await checkSitemapAndRobots()))
	failures.push(...(await checkSecurityHeaders()))
	failures.push(...(await checkColoredTitles()))
	for (const [path, size] of RIVE) {
		const res = await fetch(BASE + path)
		const bytes = new Uint8Array(await res.arrayBuffer())
		const header = new TextDecoder().decode(bytes.subarray(0, 4))
		const ok = res.status === 200 && header === 'RIVE' && bytes.length === size && !hasReplacementChar(bytes)
		console.log(`${ok ? 'ok ' : 'KO '} ${res.status} ${bytes.length} octets ${path}`)
		if (!ok) failures.push(path)
	}
	// Panne de PocketBase : une page d'événement doit répondre en erreur (5xx), surtout pas en 404.
	const outageBase = `http://127.0.0.1:${OUTAGE_PORT}`
	servers.push(startServer(OUTAGE_PORT, { PB_SERVER_URL: OUTAGE_PB_URL, PB_USER_TOKEN: 'jeton-factice' }))
	await waitForServer(outageBase)
	const health = await fetch(`${outageBase}/api/health`)
	const healthOk = health.status === 200 && (await health.text()) === '{"status":"ok"}'
	console.log(`${healthOk ? 'ok ' : 'KO '} ${health.status} /api/health (PocketBase injoignable)`)
	if (!healthOk) failures.push('/api/health (PocketBase injoignable)')
	const outage = await fetch(`${outageBase}/evenements/pocketbase-injoignable`)
	await outage.text()
	const outageOk = outage.status >= 500
	console.log(
		`${outageOk ? 'ok ' : 'KO '} ${outage.status} /evenements/pocketbase-injoignable (PocketBase injoignable)`
	)
	if (!outageOk) failures.push('/evenements/pocketbase-injoignable (PocketBase injoignable)')
	if (failures.length > 0) throw new Error(`Pages en échec : ${failures.join(', ')}`)
}

try {
	await main()
	console.log('Test de fumée réussi')
} catch (error) {
	console.error(error)
	process.exitCode = 1
} finally {
	for (const server of servers) {
		try {
			process.kill(-server.pid)
		} catch {
			// next start s'est déjà arrêté.
		}
	}
}
