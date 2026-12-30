import { POIDS_MAX } from '@/payload/rayons'
import { annoncer } from './nouvelle'

const HORS_LIGNE = 'Pas de connexion. Rien n’a été changé, réessayez.'

/** La session dure deux semaines. Quand elle s'arrête, on mène à la porte, et on revient ici après. */
function reconnecter() {
	annoncer('Votre session s’est arrêtée. Reconnectez-vous, puis refaites votre geste.')
	window.location.assign(`/admin/login?redirect=${encodeURIComponent(window.location.pathname)}`)
}

/** Range une image dans la réserve, et rend son numéro. */
export async function envoyerImage(fichier: File, description: string): Promise<number> {
	if (fichier.size > POIDS_MAX) throw new Error('Cette photo pèse plus de 25 Mo. Choisissez-en une plus légère.')
	const formulaire = new FormData()
	formulaire.set('file', fichier)
	formulaire.set('_payload', JSON.stringify({ description }))
	const reponse = await fetch('/api/medias', { body: formulaire, credentials: 'include', method: 'POST' }).catch(() => {
		throw new Error(HORS_LIGNE)
	})
	if (!reponse.ok) throw new Error('L’image n’est pas passée. Choisissez un JPEG ou un PNG.')
	return ((await reponse.json()) as { doc: { id: number } }).doc.id
}

/** Un appel à l'admin ; une erreur revient en français, prête à être montrée. */
export async function appeler<T>(chemin: string, corps: unknown, methode: 'PATCH' | 'POST' = 'POST'): Promise<T> {
	let reponse: Response
	try {
		reponse = await fetch(`/api${chemin}`, {
			body: JSON.stringify(corps),
			credentials: 'include',
			headers: { 'Content-Type': 'application/json' },
			method: methode,
		})
	} catch {
		throw new Error(HORS_LIGNE)
	}
	const lu = (await reponse.json().catch(() => null)) as {
		error?: string
		errors?: { data?: { errors?: { message?: string }[] }; message?: string }[]
	} | null
	if (reponse.ok) return lu as T
	if (reponse.status === 401) reconnecter()
	throw new Error(
		lu?.error ??
			lu?.errors?.[0]?.data?.errors?.[0]?.message ??
			lu?.errors?.[0]?.message ??
			'Ça n’a pas marché. Rien n’a été changé, réessayez.'
	)
}
export const messageDe = (e: unknown) => (e instanceof Error ? e.message : 'Ça n’a pas marché, réessayez.')
