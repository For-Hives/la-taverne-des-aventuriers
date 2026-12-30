import type { AfterErrorHook } from 'payload'

/**
 * Dit quel champ pose problème, en production aussi. Next construit deux copies de Payload (les pages et l'API) : une
 * erreur levée par l'une n'est pas reconnue par l'autre et perd la liste des champs. On la remet dans la réponse.
 */
export const direQuelChamp: AfterErrorHook = ({ error, result }) => {
	const { name, message, data } = error as Error & { data?: { errors?: unknown; relire?: string[] } }
	if (name === 'Locked')
		return {
			response: {
				errors: [{ message: 'Quelqu’un a cette fiche ouverte en ce moment. Réessayez dans quelques minutes.', name }],
			},
		}
	if (data?.relire) return { response: { errors: [{ data, message, name }] } }
	// une panne, la base qui ne répond plus : Payload le dit en anglais
	if (JSON.stringify(result ?? '').includes('Something went wrong.'))
		return {
			response: { errors: [{ message: 'Le site ne répond pas. Rien n’a été changé, réessayez dans une minute.' }] },
		}
	if (name !== 'ValidationError' || !Array.isArray(data?.errors)) return
	// « Ouvre à » existe sept fois : on dit lequel
	const jours = data.errors.flatMap(({ path }: { path?: string }) => /^horaires\.(\w+)\./.exec(path ?? '')?.[1] ?? [])
	const longs = data.errors.some((e: { message?: string }) => e.message?.startsWith('Ouvert '))
	const precis = jours.length
		? longs
			? `Le ${[...new Set(jours)].join(' et le ')}, la taverne serait ouverte presque toute la journée. Vérifiez l’heure de fermeture.`
			: `L’heure du ${[...new Set(jours)].join(' et du ')} ne se lit pas. Écrivez-la comme 19h30.`
		: data.errors.some((e: { path?: string }) => e.path === 'file')
			? 'Cette image ne passe pas. Choisissez un JPEG ou un PNG.'
			: message
	// Payload dit en anglais ce qu'il n'aime pas dans un fichier
	const errors = data.errors.map((e: { path?: string }) => (e.path === 'file' ? { ...e, message: precis } : e))
	return { response: { errors: [{ name, message: precis, data: { ...data, errors } }] } }
}
