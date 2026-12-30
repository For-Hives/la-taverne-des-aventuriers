import { DefaultTemplate } from '@payloadcms/next/templates'
import { redirect } from 'next/navigation'
import type { AdminViewServerProps } from 'payload'

const QUESTIONS: [string, string, string, string][] = [
	[
		'Ajouter une soirée',
		'Depuis l’accueil, « Ajouter une soirée », ou « Refaire » si elle ressemble à une ancienne. Le nom, le jour, l’heure, l’affiche, puis « Mettre en ligne ».',
		'/admin/collections/evenements/create',
		'Ajouter une soirée',
	],
	[
		'Il n’y a plus de cidre',
		'Sur l’accueil, cherchez-le dans « Prix et ruptures » et cochez « Épuisé ». Le site l’écrit tout de suite. Décochez quand il est revenu : rien ne se décoche tout seul.',
		'/admin/carte-et-prix',
		'La carte et les prix',
	],
	[
		'Changer un texte ou une photo',
		'Choisissez la page sur l’accueil. Vous écrivez, l’aperçu montre la page : à côté sur un ordinateur, avec « Voir l’aperçu » sur un téléphone. Les clients ne voient rien avant « Mettre en ligne ».',
		'/admin#lt-pages',
		'Les pages du site',
	],
	[
		'J’ai fait une bêtise',
		'Pas encore en ligne : « Annuler mes changements », en haut de la fiche. Déjà en ligne : l’onglet « Historique », puis « Remettre » en face du bon moment. Pour une page ou une soirée, relisez puis « Mettre en ligne » : le site garde l’erreur jusque-là. Une soirée, une boisson ou une image supprimée : l’onglet « Corbeille » de sa liste.',
		'/admin',
		'Ma taverne',
	],
	[
		'C’est complet samedi',
		'Sur l’accueil, « Faire une annonce ». Écrivez-la, donnez-lui un dernier jour, « Afficher » : elle est en haut de toutes les pages, et s’enlève seule le lendemain.',
		'/admin#lt-prevenir',
		'Faire une annonce',
	],
	[
		'Le duel du mois est fini',
		'Sur l’accueil, sous le duel, « Le mois est fini ». Dites qui a gagné et le nom du nouveau venu : les points repartent de zéro. L’ancien duel reste dans l’historique.',
		'/admin#lt-duels',
		'Les duels du mois',
	],
	[
		'On ferme samedi',
		'Sur l’accueil, « Fermer un jour ». Les horaires du site et la page Contact suivent, et tout redevient normal le lendemain.',
		'/admin#lt-fermer',
		'Fermer un jour',
	],
	[
		'Donner un accès à quelqu’un',
		'Son prénom, son adresse e-mail et un mot de passe d’au moins dix caractères. Aucun message ne part : c’est vous qui lui donnez les deux.',
		'/admin/collections/equipe/create',
		'Donner un accès',
	],
]

/** « Comment on fait ? », dans les mots du bar. */
export function Aide({ initPageResult, params, searchParams }: AdminViewServerProps) {
	const { locale, permissions, req, visibleEntities } = initPageResult
	if (!req.user) redirect('/admin/login?redirect=/admin/aide')
	return (
		<DefaultTemplate
			i18n={req.i18n}
			locale={locale}
			params={params}
			payload={req.payload}
			permissions={permissions}
			searchParams={searchParams}
			user={req.user}
			visibleEntities={visibleEntities}
		>
			<div className="lt-accueil gutter--left gutter--right">
				<header className="lt-tete">
					<div>
						<h1>Besoin d’aide ?</h1>
						<p>Une page ou une soirée se reprend dans son historique ; ce qu’on supprime attend dans la corbeille.</p>
					</div>
				</header>
				<div className="lt-aide">
					{QUESTIONS.map(([question, reponse, href, mot]) => (
						<section key={question}>
							<h2>{question}</h2>
							<p>{reponse}</p>
							<a href={href}>{mot}</a>
						</section>
					))}
				</div>
				<p>
					Autre chose, ou quelque chose qui ne marche pas ? Écrivez à Andy, qui a fait le site :{' '}
					<a href="https://andy-cinquin.com" target="_blank" rel="noreferrer">
						andy-cinquin.com
					</a>
				</p>
			</div>
		</DefaultTemplate>
	)
}
