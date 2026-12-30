import { type NextRequest, NextResponse } from 'next/server'
import { COOKIE, empreinte, estCompile, estLectureInterne, estOuvert } from '@/lib/portier'
import { SITE_URL, siteOuvert } from '@/lib/reglages'

const SANS_ROBOTS = 'noindex, nofollow, noarchive, nosnippet, noimageindex, noai, noimageai'

/**
 * Tant que le site n'est pas ouvert (SITE_OUVERT), tout demande le mot de passe, l'admin et ses images compris, et aucun
 * robot n'est le bienvenu. En production, un mot de passe oublié ferme le site au lieu de l'ouvrir.
 */
export async function proxy(requete: NextRequest) {
	const { pathname, search, searchParams } = requete.nextUrl
	// L'aperçu de l'admin : cet en-tête ne peut venir que d'ici.
	const headers = new Headers(requete.headers)
	headers.delete('x-apercu')
	if (searchParams.get('apercu') === '1') headers.set('x-apercu', '1')

	const passer = () => NextResponse.next({ request: { headers } })
	const discret = (reponse: NextResponse) => {
		reponse.headers.set('X-Robots-Tag', SANS_ROBOTS)
		return reponse
	}
	// Ouvert, le site n'est indexé qu'à sa vraie adresse : une adresse provisoire n'en devient pas le double.
	if (siteOuvert()) return requete.headers.get('host') === new URL(SITE_URL).host ? passer() : discret(passer())

	if (estOuvert(pathname) || estCompile(pathname) || estLectureInterne(pathname, requete.headers))
		return discret(passer())
	const motDePasse = process.env.SITE_PASSWORD
	if (!motDePasse)
		return discret(
			process.env.NODE_ENV === 'production' ? new NextResponse('SITE_PASSWORD manque', { status: 503 }) : passer()
		)
	if (requete.cookies.get(COOKIE)?.value === (await empreinte(motDePasse))) return discret(passer())

	// Un fichier ou une API sans mot de passe : refusé, pas renvoyé vers une page.
	if (pathname.startsWith('/api/') || /\.\w{2,5}$/.test(pathname))
		return discret(new NextResponse(null, { status: 401 }))
	const entrer = new URL('/entrer', requete.url)
	entrer.searchParams.set('suite', `${pathname}${search}`)
	return discret(NextResponse.redirect(entrer))
}

export const config = { matcher: ['/(.*)'] }
