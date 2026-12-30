import { APIError, type CollectionBeforeOperationHook, type CollectionConfig, type PayloadRequest } from 'payload'
import { siteOuvert } from '../../lib/reglages'
import { equipe, imageSeule } from '../acces'
import { ancienId, TEMOIN } from '../champs'
import { IMAGES } from '../rayons'
import { usages } from '../usages'

/** Une image encore montrée quelque part ne se supprime pas : la fiche se retrouverait nue. */
async function garderSiElleSert(id: number, req: PayloadRequest) {
	const ou = (await usages(id, req)).map(u => u.mot)
	if (ou.length)
		throw new APIError(
			`Cette image sert encore : ${ou.slice(0, 3).join(', ')}${ou.length > 3 ? ` et ${ou.length - 3} autres` : ''}. Changez-la là-bas d’abord.`,
			409,
			undefined,
			true
		)
}

/** Remplacer le fichier effacerait l'ancien pour de bon, partout à la fois. On ajoute la nouvelle, on la choisit. */
const jamaisRemplacer: CollectionBeforeOperationHook = ({ args, operation, req }) => {
	if (operation === 'update' && (req.file || req.query?.uploadEdits))
		throw new APIError(
			'Une image ne se remplace pas. Ouvrez la page ou la soirée où elle est, et choisissez-en une autre.',
			409,
			undefined,
			true
		)
	return args
}

/**
 * Toutes les images du site. Une photo de téléphone suffit : elle est réduite et convertie en WebP à l'envoi. En local les
 * fichiers vont dans `medias/` (hors du dépôt) ; en production dans le bucket R2, dès que ses variables sont posées.
 */
export const Medias: CollectionConfig = {
	access: { create: equipe, delete: equipe, read: imageSeule, update: equipe },
	admin: {
		components: {
			edit: {
				beforeDocumentControls: [
					{ clientProps: { mot: 'Nouvelle image' }, path: '/components/admin/Titre#TitreParDefaut' },
					TEMOIN,
				],
				SaveButton: '/components/admin/Boutons#GarderImage',
			},
		},
		defaultColumns: ['filename', 'description', 'updatedAt'],
		description: 'Toutes les images du site. Touchez-en une pour voir où elle est montrée.',
		group: 'La réserve',
		hideAPIURL: true,
		pagination: { defaultLimit: 50 },
		useAsTitle: 'description',
	},
	defaultSort: '-createdAt',
	fields: [
		{
			admin: {
				description: 'Ce que l’image montre, en une phrase. Elle est lue à voix haute aux personnes malvoyantes.',
			},
			label: 'Description',
			name: 'description',
			required: true,
			type: 'text',
		},
		{
			admin: { components: { Field: '/components/admin/Usages#Usages' } },
			name: 'usages',
			type: 'ui',
		},
		ancienId,
	],
	hooks: {
		beforeChange: [
			async ({ data, operation, originalDoc, req }) => {
				// à la corbeille aussi : elle en disparaîtrait pour de bon sans qu'on y repense
				if (operation === 'update' && data.deletedAt && !originalDoc?.deletedAt)
					await garderSiElleSert(Number(originalDoc?.id), req)
				return data
			},
		],
		beforeDelete: [({ id, req }) => garderSiElleSert(Number(id), req)],
		beforeOperation: [jamaisRemplacer],
	},
	labels: { plural: 'Images', singular: 'Image' },
	slug: 'medias',
	trash: true,
	upload: {
		adminThumbnail: 'vignette',
		// aucune des tailles n'est recadrée : il n'y a pas de point à choisir
		focalPoint: false,
		formatOptions: { format: 'webp', options: { quality: 84 } },
		imageSizes: [
			{ formatOptions: { format: 'webp', options: { quality: 78 } }, name: 'vignette', width: 420 },
			// une affiche debout partagée sur WhatsApp ou Facebook y serait coupée : elle se pose entière sur du papier
			{
				background: '#e8d5ac',
				fit: 'contain',
				formatOptions: { format: 'jpeg', options: { quality: 80 } },
				height: 630,
				name: 'partage',
				width: 1200,
				withoutEnlargement: false,
			},
		],
		mimeTypes: IMAGES,
		modifyResponseHeaders: ({ headers }) => {
			// une image changée change de nom : le navigateur peut garder celles qu'il a
			if (headers.has('Content-Type'))
				// site fermé : aucun relais ne garde une image qu'il pourrait servir sans mot de passe
				headers.set(
					'Cache-Control',
					`${siteOuvert() ? 'public' : 'private'}, max-age=604800, stale-while-revalidate=2592000`
				)
			return headers
		},
		resizeOptions: { width: 2000, withoutEnlargement: true },
		// une adresse d'image à coller : une question de plus, et des photos dont personne ne connaît les droits
		pasteURL: false,
		staticDir: 'medias',
	},
}
