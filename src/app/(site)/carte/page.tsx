import Image from 'next/image'
import Bouton from '@/components/site/Bouton'
import Entete from '@/components/site/Entete'
import MiniPlan from '@/components/site/MiniPlan'
import type { Decor } from '@/components/site/objets'
import Piece from '@/components/site/Piece'
import Repli from '@/components/site/Repli'
import Titre, { Phrase } from '@/components/site/Titre'
import { imageDe, page, produits } from '@/lib/cms'
import { jsonLd, laCarte } from '@/lib/donnees-structurees'
import { lier, sansEtoiles } from '@/lib/lettres'
import { couperNom, direPrix } from '@/lib/produits'
import { fiche } from '@/lib/seo'
import { deuxPrix, RAYONS, type Rayon } from '@/payload/rayons'
import type { Produit } from '@/payload-types'

export const generateMetadata = async () => {
	const doc = await page('la-carte')
	return fiche('/carte', doc, { titre: doc.titre })
}

/** Les salles de la taverne : ce qui se commande ensemble se range ensemble. */
const SALLES: { id: string; nom: string; rayons: Rayon[]; colonnes?: string; decor: Decor }[] = [
	{ decor: 'cocktails', id: 'cocktails', nom: 'Cocktails', rayons: ['cocktails'] },
	{ decor: 'sansAlcool', id: 'sans-alcool', nom: 'Sans alcool', rayons: ['mocktails'] },
	{ decor: 'classiques', id: 'classiques', nom: 'Classiques', rayons: ['long-drinks', 'shooters'] },
	{ decor: 'manger', id: 'manger', nom: 'À manger', rayons: ['planches', 'plaisirs'] },
	{
		colonnes: '1fr 1fr',
		decor: 'bieres',
		id: 'bieres',
		nom: 'Bières',
		rayons: ['bieres-pression', 'bieres-bouteille'],
	},
	{
		colonnes: '1fr 1fr',
		decor: 'vins',
		id: 'vins',
		nom: 'Vins',
		rayons: ['vins-rouges', 'vins-blancs', 'vins-roses'],
	},
	{ colonnes: '1fr 1fr', decor: 'softs', id: 'softs', nom: 'Fraîches et chaudes', rayons: ['softs', 'chaudes'] },
]

function Ligne({ epuise, prix2, produit: p }: { epuise: string; prix2: [string, string] | null; produit: Produit }) {
	const { nom, precision } = couperNom(p.nom)
	const image = imageDe(p.image)
	return (
		<li className={`produit ${image ? 'produit-dessine' : ''}`} data-epuise={p.epuise || undefined}>
			{image && (
				<span className="produit-image">
					<Image {...image} alt="" sizes="12rem" className="dessin" />
				</span>
			)}
			<div className="produit-tete">
				<h3>{lier(nom)}</h3>
				<p className="prix">
					{p.epuise ? (
						<b>{epuise}</b>
					) : (
						<>
							<b>
								{prix2 && <span className="etiquette">{prix2[0]} </span>}
								{direPrix(p.prix)}
							</b>
							{prix2 && p.prixGrand && (
								<b>
									<span className="etiquette">{prix2[1]} </span>
									{direPrix(p.prixGrand)}
								</b>
							)}
						</>
					)}
				</p>
			</div>
			{(precision || p.volume) && (
				<p className="precision">{[precision, p.volume && `${p.volume} cl`].filter(Boolean).join(' · ')}</p>
			)}
			{p.description?.trim() && <Repli de={nom} texte={lier(p.description.trim())} />}
		</li>
	)
}

export default async function Carte() {
	const [doc, site, tous] = await Promise.all([page('la-carte'), page('site'), produits()])
	const epuise = site.mots?.epuise || 'Épuisé'
	const salles = SALLES.map(s => ({
		...s,
		rayons: s.rayons
			.map(r => ({
				label: RAYONS.find(x => x.value === r)?.label,
				liste: tous.filter(p => p.rayon === r),
				rayon: r,
				textes: doc.rayons?.[r.replaceAll('-', '_') as keyof NonNullable<typeof doc.rayons>],
			}))
			.filter(r => r.liste.length > 0),
	})).filter(s => s.rayons.length > 0)

	return (
		<main id="contenu" className="page page-carte" data-lieu="carte">
			<Entete titre={doc.titre}>
				{doc.intro && (
					<p className="accroche">
						<Phrase texte={doc.intro} />
					</p>
				)}
			</Entete>
			<script
				type="application/ld+json"
				// « < » échappé par jsonLd
				dangerouslySetInnerHTML={{
					__html: jsonLd(
						laCarte(
							salles.flatMap(s =>
								s.rayons.map(r => ({ nom: sansEtoiles(r.textes?.titre || r.label), produits: r.liste }))
							)
						)
					),
				}}
			/>
			<MiniPlan salles={salles.map(({ id, nom }) => ({ id, nom }))} />
			<div data-partie="Les rayons">
				{salles.map((s, i) => (
					<section key={s.id} id={s.id} className="bande salle-carte" aria-label={s.nom}>
						<Piece
							porte={i % 2 ? 0.28 : 0.72}
							colonnes={s.rayons.length > 1 ? s.colonnes : undefined}
							angles={i % 2 ? 'carres' : 'ronds'}
							decor={s.decor}
						>
							{s.rayons.map(({ label, liste, rayon, textes }, rang) => {
								const prix2 = deuxPrix(rayon)
								const dessine = liste.some(p => p.image)
								return (
									<div
										key={rayon}
										data-rayon={rayon}
										// un troisième rayon occupe toute la largeur sous les deux premiers
										className={s.colonnes && rang === 2 ? 'salle salle-large' : 'salle'}
									>
										<div className="rayon-tete">
											<Titre className="titre-salle" texte={textes?.titre || label} />
											{prix2 && (
												<p className="prix prix-legende" aria-hidden="true">
													<span>{prix2[0]}</span>
													<span>{prix2[1]}</span>
												</p>
											)}
										</div>
										{textes?.phrase && <p className="rayon-phrase">{textes.phrase}</p>}
										<ul className={dessine ? 'liste liste-dessinee' : 'liste'}>
											{liste.map(p => (
												<Ligne key={p.id} produit={p} prix2={prix2} epuise={epuise} />
											))}
										</ul>
									</div>
								)
							})}
						</Piece>
					</section>
				))}
			</div>

			<section className="bande" data-partie="L’invitation aux battles">
				<Piece entree="est" className="piece-etroite" decor="bagarre">
					<div className="salle invitation">
						<Titre texte={doc.battle?.titre} />
						{doc.battle?.phrase && <p className="fiche-resume">{doc.battle.phrase}</p>}
						<div className="boutons">
							<Bouton plein lien="/battle/cocktails" texte={doc.battle?.boutonCocktails} />
							<Bouton lien="/battle/mocktails" texte={doc.battle?.boutonMocktails} />
						</div>
					</div>
				</Piece>
				{doc.mention && (
					<p className="mention" data-partie="Bas de la carte" data-vierge>
						{doc.mention}
					</p>
				)}
			</section>
		</main>
	)
}
