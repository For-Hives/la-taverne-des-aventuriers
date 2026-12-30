import type { AdminViewServerProps } from 'payload'
import { decaler, etatDe, type Horaires, jourDe } from '@/lib/horaires'
import { JOURS } from '@/payload/rayons'
import type { Evenement, Media } from '@/payload-types'
import { direHeure } from '@/utils/heure'
import { Annonce, Fermetures } from './Annonce'
import { ChercherPrix } from './CartePrixClient'
import { Duel, type DuelDuMois } from './Duel'
import { Refaire } from './Refaire'

/**
 * Le premier écran : ce qu'on change toutes les semaines, sans avoir à ouvrir une fiche ; puis les pages, puis ce qui
 * manque. Personne ne devrait avoir à savoir comment le site est fait pour trouver la phrase à changer.
 */

const vignette = (m?: Media | number | null) => (m && typeof m === 'object' ? (m.sizes?.vignette?.url ?? m.url) : null)
const enClair = (jour: string, o: Intl.DateTimeFormatOptions) =>
	new Date(jour).toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris', ...o })

const PAGES = [
	['accueil', 'Accueil', '/'],
	['agenda', 'Événements', '/evenements'],
	['la-carte', 'La carte', '/carte'],
	['ludotheque', 'Ludothèque', '/bibliotheque-de-jeux'],
	['reservation', 'Réservation', '/reservation'],
	['contact', 'Contact', '/contact'],
	['qui-sommes-nous', 'Qui sommes-nous ?', '/qui-sommes-nous'],
	['site', 'Menu et pied de page', '/'],
] as const

export async function Accueil(props: AdminViewServerProps) {
	const { req } = props.initPageResult
	const { payload, user } = req
	const maintenant = new Date()
	const aujourdhui = jourDe(maintenant)
	const minuit = `${aujourdhui}T00:00:00.000Z`
	const moisProchain = decaler(`${aujourdhui.slice(0, 7)}-28`, 5).slice(0, 7)
	const moisSuivant = decaler(`${moisProchain}-28`, 5).slice(0, 7)

	const [avenir, passees, brouillons, pratique, cocktails, mocktails, produits, reservation, pages, dansUnMois] =
		await Promise.all([
			payload.find({
				collection: 'evenements',
				depth: 1,
				draft: true,
				limit: 6,
				select: { _status: true, affiche: true, date: true, heure: true, titre: true },
				sort: 'date',
				where: {
					or: [{ date: { greater_than_equal: minuit } }, { autreDate: { greater_than_equal: minuit } }],
					titre: { exists: true },
				},
			}),
			payload.find({
				collection: 'evenements',
				depth: 1,
				limit: 40,
				select: { affiche: true, date: true, genre: true, titre: true },
				sort: '-date',
				where: { date: { less_than: minuit } },
			}),
			// tout ce qui attend un « Mettre en ligne »
			payload.find({
				collection: 'evenements',
				depth: 0,
				draft: true,
				limit: 50,
				select: { _status: true, date: true, titre: true },
				where: { _status: { equals: 'draft' }, titre: { exists: true } },
			}),
			payload.findGlobal({ depth: 0, slug: 'pratique' }),
			payload.findGlobal({ depth: 1, slug: 'battle-cocktails' }),
			payload.findGlobal({ depth: 1, slug: 'battle-mocktails' }),
			payload.find({
				collection: 'produits',
				depth: 0,
				limit: 0,
				pagination: false,
				select: { cache: true, description: true, epuise: true, nom: true, prix: true, prixGrand: true, rayon: true },
				sort: 'ordre',
			}),
			payload.findGlobal({ depth: 0, draft: true, slug: 'reservation' }),
			Promise.all(
				PAGES.map(([slug]) => payload.findGlobal({ depth: 0, draft: true, select: { _status: true }, slug }))
			),
			payload.find({
				collection: 'evenements',
				depth: 0,
				draft: true,
				limit: 1,
				select: { titre: true },
				where: {
					date: { greater_than_equal: `${moisProchain}-01`, less_than: `${moisSuivant}-01` },
					titre: { exists: true },
				},
			}),
		])
	const modifiees = PAGES.filter((_, i) => pages[i]._status === 'draft')

	// Une soirée retirée du site l'a été exprès : on ne la réclame pas. Restent les neuves, et les changements oubliés.
	const ids = brouillons.docs.map(b => b.id)
	const publiee = { equals: 'published' }
	const [enLigne, dejaVues] = ids.length
		? await Promise.all([
				payload.find({
					collection: 'evenements',
					depth: 0,
					pagination: false,
					select: { titre: true },
					where: { _status: publiee, id: { in: ids } },
				}),
				payload.findVersions({
					collection: 'evenements',
					depth: 0,
					pagination: false,
					select: { parent: true },
					where: { parent: { in: ids }, 'version._status': publiee },
				}),
			])
		: [{ docs: [] }, { docs: [] }]
	const surLeSite = new Set(enLigne.docs.map(e => e.id))
	const connues = new Set([...surLeSite, ...dejaVues.docs.map(v => Number(v.parent))])
	const commencees = (brouillons.docs as Evenement[]).filter(b => !connues.has(b.id))
	const changees = (brouillons.docs as Evenement[]).filter(b => surLeSite.has(b.id))

	const etat = etatDe(pratique as Horaires, maintenant)
	// la dernière soirée de chaque genre : c'est elle qu'on refait le mois suivant
	const modeles: Evenement[] = []
	for (const e of passees.docs as Evenement[])
		if (e.genre !== 'autre' && e.genre !== 'fete' && !modeles.some(m => m.genre === e.genre)) modeles.push(e)

	const duel = (d: typeof cocktails, genre: DuelDuMois['duel'], nom: string): DuelDuMois => {
		const c = (x: (typeof cocktails)['gauche']) => ({
			etoiles: x?.etoiles ?? 0,
			image: vignette(x?.image),
			nom: x?.nom || 'À nommer',
			points: x?.points ?? 0,
			vraiNom: x?.nom ?? '',
		})
		return { droite: c(d.droite), duel: genre, gauche: c(d.gauche), nom }
	}
	const sansDescription = produits.docs.filter(
		p => ['cocktails', 'mocktails'].includes(p.rayon) && !p.description
	).length
	// « épuisé ce soir », mais plus personne n'y a touché depuis deux jours
	const { docs: oublies } = await payload.find({
		collection: 'produits',
		depth: 0,
		limit: 3,
		req,
		sort: 'updatedAt',
		where: {
			cache: { not_equals: true },
			epuise: { equals: true },
			updatedAt: { less_than: new Date(maintenant.getTime() - 2 * 864e5).toISOString() },
		},
	})
	const manque = [
		!avenir.totalDocs && {
			href: '/admin/collections/evenements/create',
			pourquoi: 'L’agenda et l’accueil du site montrent les dernières soirées en attendant.',
			quoi: 'Aucune soirée à venir',
		},
		avenir.totalDocs > 0 &&
			!dansUnMois.totalDocs &&
			Number(aujourdhui.slice(8)) > 20 && {
				href: '/admin/collections/evenements/create',
				pourquoi: 'Le mois prochain est vide pour l’instant.',
				quoi: `Le programme de ${enClair(`${moisProchain}-01T12:00:00Z`, { month: 'long' })}`,
			},
		...modifiees.map(([slug, nom]) => ({
			href: `/admin/globals/${slug}`,
			pourquoi: 'Modifiée, pas encore en ligne.',
			quoi: `La page ${nom}`,
		})),
		...oublies.map(p => ({
			href: '/admin/carte-et-prix',
			pourquoi: `Marqué « épuisé » depuis le ${enClair(p.updatedAt, { day: 'numeric', month: 'long' })}. De retour ?`,
			quoi: p.nom,
		})),
		...changees.map(e => ({
			href: `/admin/collections/evenements/${e.id}`,
			pourquoi: 'Modifiée, pas encore en ligne.',
			quoi: e.titre,
		})),
		...commencees.map(e => ({
			href: `/admin/collections/evenements/${e.id}`,
			pourquoi: 'Commencée, pas encore sur le site.',
			quoi: e.titre,
		})),
		sansDescription > 0 && {
			href: '/admin/carte-et-prix',
			pourquoi: 'On ne sait pas ce qu’il y a dedans.',
			quoi: `${sansDescription} cocktail${sansDescription > 1 ? 's' : ''} sans description`,
		},
		!reservation.image && {
			href: '/admin/globals/reservation#field-image',
			pourquoi: 'La page tient sans, mais une photo de la salle donne envie.',
			quoi: 'Une photo pour la page Réservation',
		},
	].filter(m => !!m)
	const prenom = user && 'prenom' in user && typeof user.prenom === 'string' ? ` ${user.prenom}` : ''
	const salut =
		Number(
			maintenant
				.toLocaleTimeString('fr-FR', { hour: '2-digit', hourCycle: 'h23', timeZone: 'Europe/Paris' })
				.slice(0, 2)
		) >= 18
			? 'Bonsoir'
			: 'Bonjour'

	return (
		<div className="lt-accueil gutter--left gutter--right">
			<header className="lt-tete">
				<div>
					<h1>
						{salut}
						{prenom}
					</h1>
					<p className={etat.ouvert ? 'lt-etat ouvert' : 'lt-etat'}>
						{etat.ouvert
							? `La taverne est ouverte jusqu’à ${direHeure(etat.ferme)}.`
							: etat.prochaine
								? `La taverne est fermée${etat.motif ? ` (${etat.motif})` : ''}. Elle ouvre ${etat.prochaine.quand} à ${direHeure(etat.prochaine.heure)}.`
								: 'La taverne est fermée.'}{' '}
						<a href="/admin/globals/pratique">Changer les horaires</a>
					</p>
				</div>
				<div className="lt-tete-liens">
					<a href="/admin/aide">Besoin d’aide ?</a>
					<a className="lt-bouton" href="/" target="_blank" rel="noreferrer">
						Voir le site ↗
					</a>
				</div>
			</header>

			{/* au téléphone, les gestes du soir sont loin sous l'agenda */}
			<nav className="lt-raccourcis" aria-label="Aller à">
				<a href="#lt-duels">Compter les points</a>
				<a href="#lt-prix">Prix, épuisé</a>
				<a href="#lt-prevenir">Annonce</a>
				<a href="#lt-fermer">Fermer un jour</a>
			</nav>

			<section className="lt-agenda" aria-labelledby="lt-agenda">
				<header>
					<h2 id="lt-agenda">L’agenda</h2>
					<a href="/admin/collections/evenements">Toutes les soirées</a>
				</header>
				<ul className="lt-affiches">
					<li>
						<a className="lt-ajouter" href="/admin/collections/evenements/create">
							<b>+</b>
							Ajouter une soirée
						</a>
					</li>
					{avenir.docs.length ? null : (
						<li>
							<p className="lt-rien">
								Rien de prévu pour l’instant. Ajoutez une soirée, ou refaites-en une qui a bien marché.
							</p>
						</li>
					)}
					{(avenir.docs as Evenement[]).map(e => (
						<li key={e.id}>
							<a className="lt-affiche" href={`/admin/collections/evenements/${e.id}`}>
								{vignette(e.affiche) ? (
									// biome-ignore lint/performance/noImgElement: l'admin montre la vignette telle qu'elle est rangée
									<img src={vignette(e.affiche) ?? ''} alt="" />
								) : (
									<span className="lt-sans-affiche">Pas d’affiche</span>
								)}
								<small>
									{enClair(e.date, { day: 'numeric', month: 'long', weekday: 'short' })}
									{e.heure ? `, ${direHeure(e.heure)}` : ''}
								</small>
								<b>{e.titre}</b>
								{e._status === 'draft' ? (
									<i>{surLeSite.has(e.id) ? 'Changements à publier' : 'Pas sur le site'}</i>
								) : null}
							</a>
						</li>
					))}
				</ul>
				{modeles.length ? (
					<div className="lt-modeles">
						<h3>Refaire une soirée</h3>
						<p>On garde l’affiche et le texte, avec la nouvelle date. Vous relisez avant de publier.</p>
						<ul>
							{modeles.map(m => (
								<li key={m.id}>
									{vignette(m.affiche) ? (
										// biome-ignore lint/performance/noImgElement: l'admin montre la vignette telle qu'elle est rangée
										<img src={vignette(m.affiche) ?? ''} alt="" />
									) : null}
									<span>
										<b>{m.titre}</b>
										<small>{enClair(m.date, { day: 'numeric', month: 'long' })}</small>
									</span>
									<Refaire id={m.id} />
								</li>
							))}
						</ul>
					</div>
				) : null}
			</section>

			<section aria-labelledby="lt-duels">
				<header>
					<h2 id="lt-duels">Les duels du mois</h2>
					<p>Un verre commandé, un point. C’est sur le site aussitôt.</p>
				</header>
				<div className="lt-deux">
					<Duel {...duel(cocktails, 'cocktails', 'Cocktails')} />
					<Duel {...duel(mocktails, 'mocktails', 'Mocktails')} />
				</div>
			</section>

			<div className="lt-trois">
				<section aria-labelledby="lt-prix">
					<header>
						<h2 id="lt-prix">Prix et ruptures</h2>
						<a href="/admin/carte-et-prix">Toute la carte</a>
					</header>
					<ChercherPrix produits={produits.docs} />
				</section>
				<section aria-labelledby="lt-prevenir">
					<header>
						<h2 id="lt-prevenir">Faire une annonce</h2>
					</header>
					<Annonce
						active={Boolean(pratique.annonce?.active)}
						jusquau={pratique.annonce?.jusquau}
						texte={pratique.annonce?.texte ?? ''}
					/>
				</section>
				<section aria-labelledby="lt-fermer">
					<header>
						<h2 id="lt-fermer">Fermer un jour</h2>
					</header>
					<Fermetures
						fermes={JOURS.filter(j => !(pratique as Horaires).horaires?.[j]?.ouvert)}
						prevues={(pratique.exceptions ?? []).filter(e => jourDe(e.au ?? e.du) >= aujourdhui)}
					/>
				</section>
			</div>

			<section aria-labelledby="lt-pages">
				<header>
					<h2 id="lt-pages">Les pages du site</h2>
					<p>Vous écrivez, l’aperçu montre la page. Rien n’est en ligne avant « Mettre en ligne ».</p>
				</header>
				<ul className="lt-pages">
					{PAGES.map(([slug, nom, adresse]) => (
						<li key={slug}>
							<a href={`/admin/globals/${slug}`}>
								{/* biome-ignore lint/performance/noImgElement: capture déjà à sa taille */}
								<img src={`/assets/admin/${slug}.webp`} alt="" loading="lazy" />
								<b>{nom}</b>
								{modifiees.some(m => m[0] === slug) ? <i>Changements à publier</i> : null}
							</a>
							<a href={adresse} target="_blank" rel="noreferrer" aria-label={`Voir la page ${nom} sur le site`}>
								Voir ↗
							</a>
						</li>
					))}
				</ul>
			</section>

			{manque.length ? (
				<section aria-labelledby="lt-manque">
					<header>
						<h2 id="lt-manque">À compléter</h2>
					</header>
					<ul className="lt-lignes">
						{manque.map(m => (
							<li key={m.quoi}>
								<a href={m.href}>
									<b>{m.quoi}</b>
									<span>{m.pourquoi}</span>
								</a>
							</li>
						))}
					</ul>
				</section>
			) : null}
		</div>
	)
}
