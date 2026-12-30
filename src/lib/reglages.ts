/**
 * Un seul interrupteur : `SITE_OUVERT=1` met le site en public. Sans lui, la production reste derrière son mot de passe,
 * aucun moteur ne l'indexe et aucune statistique n'est envoyée.
 */
export const siteOuvert = (): boolean => process.env.SITE_OUVERT === '1'

/** L'adresse publique du site : canoniques, plan du site, partages. */
export const SITE_URL = 'https://latavernedesaventuriers.fr'
export const NOM = 'La Taverne des Aventuriers'
/** Absolue, au format des balises canonical (accueil sans barre finale). */
export const absolue = (chemin: string): string => (chemin === '/' ? SITE_URL : new URL(chemin, SITE_URL).href)

const S3 = ['S3_BUCKET', 'S3_ENDPOINT', 'S3_ACCESS_KEY_ID', 'S3_SECRET_ACCESS_KEY']
/**
 * Les variables sans lesquelles le serveur démarre, mais ne montre que des erreurs ou range les photos sur un disque effacé au
 * prochain déploiement. Leurs noms, jamais leurs valeurs. `IMAGES_LOCALES=1` : ce disque est voulu (les tests). Tant que le site
 * est fermé, il lui faut son mot de passe, et son adresse : sans elle, l'admin refuse tout enregistrement.
 */
export function reglagesManquants(env: Record<string, string | undefined> = process.env): string[] {
	const vides = (noms: string[]) => noms.filter(n => !env[n])
	return [
		...vides(['DATABASE_URI', 'PAYLOAD_SECRET']),
		...(env.SITE_OUVERT === '1' ? [] : vides(['SITE_PASSWORD', 'ADRESSE_PROVISOIRE'])),
		...(env.IMAGES_LOCALES === '1' ? [] : vides(S3)),
	]
}
