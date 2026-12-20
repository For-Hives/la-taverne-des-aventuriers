/**
 * JSON-LD à injecter dans <script type="application/ld+json"> : JSON.stringify n'échappe pas « < », donc un texte
 * du CMS contenant « </script> » fermerait la balise et le reste serait lu comme du HTML. « \u003c » est le même
 * caractère pour tout lecteur JSON (moteurs de recherche compris) : les données structurées ne changent pas.
 */
export function jsonLd(data: unknown): string {
	return JSON.stringify(data).replace(/</g, '\\u003c')
}
