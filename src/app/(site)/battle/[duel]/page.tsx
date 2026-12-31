import Image from 'next/image'
import { notFound } from 'next/navigation'
import Bouton from '@/components/site/Bouton'
import Entete from '@/components/site/Entete'
import Piece from '@/components/site/Piece'
import { Articles } from '@/components/site/Prose'
import Reveler from '@/components/site/Reveler'
import Titre from '@/components/site/Titre'
import { imageDe, page } from '@/lib/cms'
import { blocs } from '@/lib/riche'
import { fiche } from '@/lib/seo'
import type { BattleCocktail } from '@/payload-types'

type Props = { params: Promise<{ duel: string }> }
const DUELS = {
	cocktails: { autre: 'mocktails', slug: 'battle-cocktails' },
	mocktails: { autre: 'cocktails', slug: 'battle-mocktails' },
} as const
const VS = { height: 1024, src: '/assets/dessins/vs.webp', width: 1024 }
const duelDe = (nom: string) => (nom in DUELS ? DUELS[nom as keyof typeof DUELS] : null)

export async function generateMetadata({ params }: Props) {
	const { duel } = await params
	const d = duelDe(duel)
	if (!d) return {}
	const doc = await page(d.slug)
	return fiche(`/battle/${duel}`, doc, { titre: doc.titre })
}

function Champion({
	devant,
	doc,
	partie,
	serie,
}: {
	devant: boolean
	doc: BattleCocktail['gauche']
	partie: string
	serie: string
}) {
	const image = imageDe(doc.image)
	const points = doc.points ?? 0
	const etoiles = Math.min(5, doc.etoiles ?? 0)
	return (
		<article className="champion" data-partie={partie} data-devant={devant || undefined}>
			{image && <Image {...image} sizes="(max-width: 599px) 44vw, (max-width: 899px) 40vw, 32rem" className="pose" />}
			<div className="champion-texte" data-vierge>
				<Titre className="champion-nom" texte={doc.nom} />
				<p className="points">
					<b>{points}</b> {points > 1 ? 'points' : 'point'}
					{devant && <span className="cachet">En tête</span>}
				</p>
				{etoiles > 0 && (
					<p className="etoiles">
						<span aria-hidden="true">{'★'.repeat(etoiles)}</span> {etoiles === 1 ? '1 victoire' : `${etoiles} ${serie}`}
					</p>
				)}
				{doc.ingredients && (
					<ul className="ingredients">
						{doc.ingredients
							.split('\n')
							.filter(l => l.trim())
							.map(l => (
								<li key={l}>{l.trim()}</li>
							))}
					</ul>
				)}
			</div>
		</article>
	)
}

export default async function Battle({ params }: Props) {
	const d = duelDe((await params).duel)
	if (!d) notFound()
	const [doc, carte] = await Promise.all([page(d.slug), page('la-carte')])
	const [g, dr] = [doc.gauche.points ?? 0, doc.droite.points ?? 0]
	const part = g + dr ? (g / (g + dr)) * 100 : 50
	const serie = doc.motsSerie ?? ''
	const regles = blocs(doc.regles)

	return (
		<main id="contenu" className="page" data-lieu="battle">
			<Entete titre={doc.titre} dessin={VS} retour={{ lien: '/carte', texte: 'La carte' }}>
				{carte.battle?.phrase && <p className="entete-phrase">{carte.battle.phrase}</p>}
			</Entete>
			<section className="bande">
				<Reveler className="arene">
					<Champion doc={doc.gauche} devant={g > dr} partie="À gauche" serie={serie} />
					<Champion doc={doc.droite} devant={dr > g} partie="À droite" serie={serie} />
					<div className="jauge" data-vierge>
						<p className="muet">
							{doc.gauche.nom} : {g} points. {doc.droite.nom} : {dr} points.
						</p>
						<div
							className="jauge-barre"
							aria-hidden="true"
							style={{ gridTemplateColumns: `${part}fr ${100 - part}fr` }}
						>
							<span>{Math.round(part)} %</span>
							<span>{100 - Math.round(part)} %</span>
						</div>
					</div>
				</Reveler>
			</section>
			<section className="bande" data-partie="Titre et règles du jeu">
				<Piece entree="est" className="piece-etroite" decor="bagarre">
					<div className="salle">
						<Titre className="titre-salle" texte="*L*es règles du duel" />
						<Articles liste={regles} />
						<div className="boutons">
							<Bouton plein lien="/carte" texte="Voir toute la carte" />
							<Bouton
								lien={`/battle/${d.autre}`}
								texte={d.autre === 'cocktails' ? carte.battle?.boutonCocktails : carte.battle?.boutonMocktails}
							/>
						</div>
					</div>
				</Piece>
			</section>
		</main>
	)
}
