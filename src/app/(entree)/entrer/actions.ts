'use server'

import { timingSafeEqual } from 'node:crypto'
import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { noterEssai, oublierEssais, tropDEssais } from '@/lib/essais'
import { COOKIE, empreinte, suiteSure } from '@/lib/portier'

const pareil = (a: string, b: string) => {
	const [x, y] = [Buffer.from(a), Buffer.from(b)]
	return x.length === y.length && timingSafeEqual(x, y)
}

export async function entrer(_: string, form: FormData): Promise<string> {
	const attendu = process.env.SITE_PASSWORD
	const suite = suiteSure(form.get('suite'))
	if (!attendu) redirect(suite)
	// la dernière adresse est celle qu'a vue notre propre serveur d'entrée ; les autres, le visiteur peut les inventer
	const adresse = (await headers()).get('x-forwarded-for')?.split(',').at(-1)?.trim() ?? 'inconnue'
	if (tropDEssais(adresse)) return 'Trop d’essais. Attendez dix minutes, puis réessayez.'
	noterEssai(adresse)
	const donne = String(form.get('mot-de-passe') ?? '').trim()
	if (!pareil(await empreinte(donne), await empreinte(attendu))) {
		// Se tromper coûte une seconde : inutile d'essayer mille mots.
		await new Promise(r => setTimeout(r, 1000))
		return 'Ce n’est pas le bon mot de passe.'
	}
	oublierEssais(adresse)
	;(await cookies()).set(COOKIE, await empreinte(attendu), {
		httpOnly: true,
		maxAge: 60 * 60 * 24 * 60,
		path: '/',
		sameSite: 'lax',
		secure: process.env.NODE_ENV === 'production',
	})
	redirect(suite)
}
