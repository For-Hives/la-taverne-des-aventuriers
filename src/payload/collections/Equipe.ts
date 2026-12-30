import { APIError, type CollectionBeforeOperationHook, type CollectionConfig } from 'payload'
import { siteOuvert } from '../../lib/reglages'
import { equipe } from '../acces'
import { TEMOIN } from '../champs'

const LONGUEUR = 10

const garder: CollectionBeforeOperationHook = ({ args, operation, req }) => {
	// Aucun e-mail ne part d'ici : le lien de secours finirait dans les journaux du serveur.
	if (operation === 'forgotPassword')
		throw new APIError('Demandez un nouveau mot de passe à une autre personne de l’équipe.', 403, undefined, true)
	// Le premier compte se crée sans être connecté. Une fois le site ouvert à tous, ce serait au premier venu.
	if (operation === 'create' && !req.user && siteOuvert())
		throw new APIError('Le premier compte se crée avant l’ouverture du site.', 403, undefined, true)
	if (operation !== 'create' && operation !== 'update') return args
	const motDePasse = (args as { data?: { password?: unknown } }).data?.password
	if (typeof motDePasse === 'string' && motDePasse && motDePasse.length < LONGUEUR)
		throw new APIError(`Un mot de passe d’au moins ${LONGUEUR} caractères, s’il vous plaît.`, 400, undefined, true)
	return args
}

export const Equipe: CollectionConfig = {
	access: { create: equipe, delete: equipe, read: equipe, update: equipe },
	admin: {
		components: {
			edit: {
				beforeDocumentControls: [
					{ clientProps: { mot: 'Nouvelle personne' }, path: '/components/admin/Titre#TitreParDefaut' },
					TEMOIN,
				],
				SaveButton: '/components/admin/Boutons#DonnerAcces',
			},
		},
		defaultColumns: ['prenom', 'email'],
		description:
			'Les personnes qui peuvent changer le site. Aucun message ne part d’ici : donnez-leur vous-même l’adresse et le mot de passe.',
		group: 'Réglages',
		hideAPIURL: true,
		useAsTitle: 'prenom',
	},
	auth: {
		cookies: { secure: process.env.NODE_ENV === 'production' },
		maxLoginAttempts: 8,
		tokenExpiration: 60 * 60 * 24 * 14,
	},
	fields: [
		{
			admin: { components: { Field: '/components/admin/Boutons#MontrerMotDePasse' } },
			name: 'montrer',
			type: 'ui',
		},
		{
			admin: { description: 'C’est le nom qui l’accueille ici.' },
			label: 'Prénom',
			name: 'prenom',
			type: 'text',
			validate: (v: string | null | undefined) => Boolean(v?.trim()) || 'Son prénom, s’il vous plaît.',
		},
		{
			admin: { components: { Field: '/components/admin/Boutons#DeconnexionDuCompte' } },
			name: 'sortie',
			type: 'ui',
		},
	],
	hooks: {
		// Personne ne se ferme la porte à soi-même : il reste donc toujours quelqu'un pour entrer.
		beforeDelete: [
			({ id, req }) => {
				if (req.user && Number(req.user.id) === Number(id))
					throw new APIError(
						'C’est votre propre accès. Une autre personne de l’équipe peut le supprimer.',
						409,
						undefined,
						true
					)
			},
		],
		beforeOperation: [garder],
	},
	labels: { plural: 'Qui peut modifier', singular: 'Personne' },
	slug: 'equipe',
}
