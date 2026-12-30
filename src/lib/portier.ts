/**
 * Le mot de passe provisoire du site. Le cookie en garde l'empreinte, jamais le mot de passe : changer SITE_PASSWORD
 * redemande le mot de passe à tout le monde. Signée avec le secret du serveur : sans lui, impossible de fabriquer un cookie
 * pour essayer des mots de passe sans passer par la page, qui les compte. Marche dans proxy.ts comme dans les actions
 * serveur (Web Crypto).
 */
export const COOKIE = 'taverne_entree'

export async function empreinte(motDePasse: string): Promise<string> {
	const enOctets = (texte: string) => new TextEncoder().encode(texte)
	const secret = enOctets(`taverne-des-aventuriers:${process.env.PAYLOAD_SECRET ?? ''}`)
	const cle = await crypto.subtle.importKey('raw', secret, { hash: 'SHA-256', name: 'HMAC' }, false, ['sign'])
	const hash = await crypto.subtle.sign('HMAC', cle, enOctets(motDePasse))
	return Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, '0')).join('')
}

/** Où aller une fois entré : une adresse de ce site, jamais d'un autre. */
export function suiteSure(valeur: unknown): string {
	if (typeof valeur !== 'string') return '/'
	try {
		const url = new URL(valeur, 'http://taverne.invalid')
		return url.origin === 'http://taverne.invalid' ? `${url.pathname}${url.search}` : '/'
	} catch {
		return '/'
	}
}

/** Ouverts à tous, même fermé : la page du mot de passe et ce qu'il lui faut, robots.txt, et le contrôle de santé. */
const OUVERTS = [
	'/entrer',
	'/robots.txt',
	'/api/health',
	'/assets/images/LTDALogo.webp',
	'/assets/v2/papier.webp',
	'/assets/v2/filet.svg',
	'/assets/v2/carte-porte.webp',
	'/assets/v2/carte-fixe-portrait.webp',
]
export const estOuvert = (chemin: string): boolean =>
	OUVERTS.includes(chemin) || /^\/assets\/icons\/[\w-]+\.(?:png|svg|ico|json)$/.test(chemin)

/**
 * Le code et les styles compilés ne disent rien du contenu : ils passent. Mais une adresse inventée là-dessous donne la page
 * « introuvable », avec le menu et les coordonnées : le site la rend vide à qui n'est pas entré (voir le layout).
 */
export const estCompile = (chemin: string): boolean => chemin.startsWith('/_next/static/') || chemin === '/favicon.ico'

/**
 * L'optimiseur d'images de Next relit l'original par une requête interne, sans aucun en-tête : ni cookie, ni même Host.
 * Depuis le réseau, une requête sans Host n'arrive pas jusqu'ici. L'adresse optimisée, elle, a déjà passé la porte.
 */
export const estLectureInterne = (chemin: string, enTetes: Headers): boolean =>
	!enTetes.has('host') && /^\/(?:assets|api\/medias\/file)\/[^?]+\.(?:webp|png|jpe?g|avif|svg|gif)$/i.test(chemin)
