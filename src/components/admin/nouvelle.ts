/** Un mot à dire après un changement de page : ce qui vient de se passer, et ce qu'il reste à faire. */
const CLE = 'taverne-nouvelle'
/** Le message lui-même : il s'en va quand c'est fait, ou quand on passe à autre chose. */
export const NOUVELLE = 'lt-nouvelle'
export type Nouvelle = { mot: string; reste?: boolean }
export const annoncer = (mot: string, reste = false) =>
	sessionStorage.setItem(CLE, JSON.stringify({ mot, reste } satisfies Nouvelle))
export function lireNouvelle(): Nouvelle | null {
	const lue = sessionStorage.getItem(CLE)
	sessionStorage.removeItem(CLE)
	return lue ? (JSON.parse(lue) as Nouvelle) : null
}
