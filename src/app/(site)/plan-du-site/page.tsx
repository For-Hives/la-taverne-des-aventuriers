import Link from 'next/link'
import Entete from '@/components/site/Entete'
import Piece from '@/components/site/Piece'
import Titre from '@/components/site/Titre'
import { direDate, sansDate } from '@/lib/agenda'
import { page, soirees } from '@/lib/cms'
import { lier, sansEtoiles } from '@/lib/lettres'
import { PAGES } from '@/lib/pages'
import { fiche } from '@/lib/seo'
import { GENRES } from '@/payload/rayons'

export const generateMetadata = () =>
	fiche(
		'/plan-du-site',
		{ seoDescription: 'Toutes les pages et toutes les soirées de La Taverne des Aventuriers, bar à jeux à Nantes.' },
		{ titre: 'Plan du site' }
	)

const SALLES = [
	{ chemins: ['/', '/qui-sommes-nous', '/contact', '/reservation'], titre: '*L*a grande salle' },
	{ chemins: ['/carte', '/battle/cocktails', '/battle/mocktails'], titre: '*L*e comptoir' },
	{ chemins: ['/evenements', '/bibliotheque-de-jeux'], titre: '*L*a table de jeu' },
	{ chemins: ['/mentions-legales', '/plan-du-site'], titre: '*L*e cellier' },
]

export default async function PlanDuSite() {
	const [toutes, { rendezVous }] = await Promise.all([soirees(), page('agenda')])
	const annees = [...new Set(toutes.map(s => s.date.slice(0, 4)))]
	return (
		<main id="contenu" className="page" data-lieu="foret">
			<Entete titre="*P*lan du site">
				<p className="entete-phrase">Chaque salle de la taverne, et la porte qui y mène.</p>
			</Entete>
			<section className="bande">
				<Piece angles="ronds" colonnes="1fr 1fr" decor="conseils">
					{SALLES.map(s => (
						<div key={s.titre} className="salle">
							<Titre className="titre-salle" texte={s.titre} />
							<ul className="liens">
								{PAGES.filter(p => s.chemins.includes(p.chemin)).map(p => (
									<li key={p.chemin}>
										<Link href={p.chemin}>{p.label}</Link>
									</li>
								))}
								{s.chemins.includes('/evenements') &&
									GENRES.map(
										g =>
											'page' in g && (
												<li key={g.value}>
													<Link href={`/soirees/${g.value}`}>
														{sansEtoiles(rendezVous?.[g.value]?.titre || g.page)}
													</Link>
												</li>
											)
									)}
							</ul>
						</div>
					))}
				</Piece>
			</section>
			<section className="bande">
				<Titre vierge className="titre-bande" texte="*T*outes les soirées" />
				<Piece entree="est" decor="chroniques">
					<div className="salle">
						{annees.map((a, i) => (
							<details key={a} className="annee" open={i === 0}>
								<summary>{a}</summary>
								<div className="registre">
									{toutes
										.filter(s => s.date.startsWith(a))
										.map(s => (
											<Link key={s.id} href={`/evenements/${s.adresse}`} prefetch={false}>
												<time dateTime={s.date.slice(0, 10)}>
													{direDate(s.date, { day: 'numeric', month: 'long' })}
												</time>
												<span>{lier(sansEtoiles(sansDate(s.titre)))}</span>
											</Link>
										))}
								</div>
							</details>
						))}
					</div>
				</Piece>
			</section>
		</main>
	)
}
