import type { DocumentViewServerProps } from 'payload'
import { type Changement, changements, contenu, imagesPerdues } from '@/lib/changement'
import { Remettre } from './Remettre'

type Version = {
	id: number | string
	latest?: boolean
	updatedAt: string
	version: Record<string, unknown> & { _status?: string }
}

/** Les mots qui ont changé, entre ceux qui les entourent. */
function Mots({ c }: { c: Changement }) {
	if (c.image) return <small>{c.enleve ? 'Une image enlevée' : 'Une image changée'}</small>
	if (!c.mots) return <small>Une date, un chiffre ou une case</small>
	return (
		<small>
			{c.enleve ? 'Enlevé : ' : ''}« {c.avant}
			<mark>{c.mots}</mark>
			{c.apres} »{c.autres ? `, et ${c.autres > 1 ? `${c.autres} autres textes` : 'un autre texte'}` : ''}
		</small>
	)
}

/** « Hier à 14 h 21 », à l'heure de Nantes. */
function quand(iso: string, maintenant: Date): string {
	const d = new Date(iso)
	const o = { timeZone: 'Europe/Paris' } as const
	const jour = (x: Date) => x.toLocaleDateString('fr-CA', o)
	const heure = d.toLocaleTimeString('fr-FR', { ...o, hour: 'numeric', minute: '2-digit' }).replace(':', ' h ')
	const hier = new Date(maintenant.getTime() - 864e5)
	const mot =
		jour(d) === jour(maintenant)
			? 'Aujourd’hui'
			: jour(d) === jour(hier)
				? 'Hier'
				: d.toLocaleDateString('fr-FR', { ...o, day: 'numeric', month: 'long', weekday: 'long' })
	return `${mot} à ${heure}`
}

/** L'historique d'une page ou d'une soirée : une liste de moments, et un bouton pour y revenir. */
export async function Historique({ initPageResult }: DocumentViewServerProps) {
	const { collectionConfig, docID, globalConfig, req } = initPageResult
	const { payload } = req
	const slug = (collectionConfig?.slug ?? globalConfig?.slug) as 'evenements'
	const commun = { depth: 0, limit: 30, overrideAccess: false, req, sort: '-updatedAt', user: req.user } as const
	const { docs } = collectionConfig
		? await payload.findVersions({ ...commun, collection: slug, where: { parent: { equals: docID } } })
		: await payload.findGlobalVersions({ ...commun, slug: slug as never })
	const versions = docs as unknown as Version[]
	const maintenant = new Date()
	// les pages des duels n'ont pas de brouillon : ce qui est enregistré est en ligne
	const enLigne = versions.find(v => !v.version._status || v.version._status === 'published')
	// deux versions de suite qui disent la même chose n'en font qu'une, la plus récente ; plus loin, ce sont deux moments
	const distinctes = versions
		.map(v => ({ dit: contenu(v.version), v }))
		.filter(({ dit }, i, toutes) => JSON.stringify(dit) !== JSON.stringify(toutes[i - 1]?.dit))
	const publie = enLigne && JSON.stringify(contenu(enLigne.version))
	// chaque ligne se reconnaît à ce qu'elle a apporté ; la plus ancienne, à ce qu'on a changé depuis
	const rangEnLigne = distinctes.findIndex(({ dit }) => JSON.stringify(dit) === publie)
	const lignes = distinctes.map(({ dit, v }, i) => {
		const avant = distinctes[i + 1]?.dit
		const apres = distinctes[i - 1]?.dit
		return {
			enLigne: i === rangEnLigne,
			perdues: distinctes[0] ? imagesPerdues(distinctes[0].dit, dit) : 0,
			quoi: avant ? changements(dit, avant) : apres ? changements(dit, apres) : [],
			v,
		}
	})
	const direct = !versions.some(v => v.version._status)
	const fiche = collectionConfig ? `/admin/collections/${slug}/${docID}` : `/admin/globals/${slug}`

	return (
		<div className="lt-accueil lt-historique gutter--left gutter--right">
			<header className="lt-tete">
				<div>
					<h2>Revenir en arrière</h2>
					<p>
						{lignes.length > 1
							? `Ce qui a changé à chaque fois est surligné. Pour défaire un changement, remettez le moment juste en dessous. ${
									direct
										? 'Ici, c’est en ligne tout de suite.'
										: 'Le site ne change pas tout de suite : vous relisez, puis « Mettre en ligne ».'
								}`
							: 'Rien à défaire pour l’instant. Chaque changement sera gardé ici.'}
					</p>
				</div>
				<a className="lt-bouton" href={fiche}>
					Retour à la fiche
				</a>
			</header>
			<ul className="lt-lignes">
				{lignes.map(({ enLigne, perdues, quoi, v }, i) => (
					<li key={v.id}>
						<span>
							<b>{quand(v.updatedAt, maintenant)}</b>
							{i > 0 && i === lignes.length - 1 ? (
								<small>La plus ancienne gardée, avant tous ces changements</small>
							) : (
								quoi.map(c => <Mots key={`${c.avant}${c.mots}`} c={c} />)
							)}
						</span>
						{enLigne ? <i className="lt-statut vert">En ligne</i> : null}
						{i === 0 ? (
							<i className="lt-statut">Maintenant</i>
						) : (
							<Remettre
								direct={direct}
								fiche={fiche}
								images={perdues}
								id={collectionConfig ? Number(docID) : undefined}
								slug={slug}
								version={v.id}
							/>
						)}
					</li>
				))}
			</ul>
		</div>
	)
}
