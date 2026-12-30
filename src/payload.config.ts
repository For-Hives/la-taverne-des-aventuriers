import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { postgresAdapter, sql } from '@payloadcms/db-postgres'
import { s3Storage } from '@payloadcms/storage-s3'
import { fr } from '@payloadcms/translations/languages/fr'
import { buildConfig } from 'payload'
import sharp from 'sharp'
// Imports relatifs, pas « @/ » : la ligne de commande de Payload lit ce fichier hors de Next.
import { SITE_URL } from './lib/reglages'
import { apercuDe } from './payload/apercu'
import { editeur } from './payload/champs'
import { Equipe } from './payload/collections/Equipe'
import { Evenements } from './payload/collections/Evenements'
import { Medias } from './payload/collections/Medias'
import { Produits } from './payload/collections/Produits'
import { direQuelChamp } from './payload/direQuelChamp'
import { BattleCocktails, BattleMocktails } from './payload/globals/Battles'
import { Pratique } from './payload/globals/Pratique'
import { PAGES } from './payload/globals/pages'
import { raccourcis } from './payload/raccourcis'
import { POIDS_MAX } from './payload/rayons'

const dossier = path.dirname(fileURLToPath(import.meta.url))

/**
 * Signe les sessions de l'équipe. En production il vient de l'environnement : sans lui le serveur refuse de démarrer,
 * plutôt que de signer avec une valeur connue de tous.
 */
const secret = (() => {
	const v = process.env.PAYLOAD_SECRET
	if (v) return v
	if (process.env.NODE_ENV === 'production' && process.env.NEXT_PHASE !== 'phase-production-build')
		throw new Error('PAYLOAD_SECRET manque')
	return 'developpement-local-seulement'
})()

/** R2 (API S3) : actif dès que ses quatre variables sont posées ; sinon les images restent sur le disque, dans medias/. */
const r2 = {
	accessKeyId: process.env.S3_ACCESS_KEY_ID,
	bucket: process.env.S3_BUCKET,
	endpoint: process.env.S3_ENDPOINT,
	secretAccessKey: process.env.S3_SECRET_ACCESS_KEY,
}
const r2Pret = Object.values(r2).every(Boolean)
// une seule oubliée, et les photos partiraient sans bruit sur un disque effacé au prochain déploiement
if (!r2Pret && Object.values(r2).some(Boolean))
	throw new Error('S3_BUCKET, S3_ENDPOINT, S3_ACCESS_KEY_ID et S3_SECRET_ACCESS_KEY vont ensemble : il en manque')

/** « devoreur » trouve « dévoreur », et « Décembre » trouve « Decembre » : les listes de l'admin cherchent sans les accents. */
const AVEC = 'ÀÂÄÇÉÈÊËÎÏÔÖÙÛÜàâäçéèêëîïôöùûü'
const SANS = 'AAACEEEEIIOOUUUaaaceeeeiioouuu'
const sansAccents = (base: ReturnType<typeof postgresAdapter>): typeof base => ({
	...base,
	init: args => {
		const adaptateur = base.init(args)
		adaptateur.operators = {
			...adaptateur.operators,
			like: (colonne, valeur) =>
				sql`translate(${colonne}::text, ${AVEC}, ${SANS}) ILIKE translate(${valeur}::text, ${AVEC}, ${SANS})`,
		}
		return adaptateur
	},
})

export default buildConfig({
	admin: {
		autoLogin: false,
		avatar: 'default',
		components: {
			afterLogin: ['/components/admin/Boutons#MotDePasseOublie'],
			afterNavLinks: ['/components/admin/Nav#LiensUtiles'],
			beforeNavLinks: ['/components/admin/Nav#LiensDuJour'],
			graphics: { Icon: '/components/admin/Marque#Icone', Logo: '/components/admin/Marque#Logo' },
			logout: { Button: '/components/admin/Boutons#Deconnexion' },
			providers: ['/components/admin/Marque#Polices', '/components/admin/Veille#Veille'],
			views: {
				aide: { Component: '/components/admin/Aide#Aide', meta: { title: 'Besoin d’aide ?' }, path: '/aide' },
				carte: {
					Component: '/components/admin/CartePrix#CartePrix',
					meta: { title: 'La carte et les prix' },
					path: '/carte-et-prix',
				},
				dashboard: { Component: '/components/admin/Accueil#Accueil' },
			},
		},
		dateFormat: 'd MMMM yyyy, HH:mm',
		importMap: { baseDir: dossier },
		livePreview: {
			breakpoints: [
				{ height: 844, label: 'Téléphone', name: 'telephone', width: 390 },
				{ height: 1180, label: 'Tablette', name: 'tablette', width: 820 },
				{ height: 900, label: 'Ordinateur', name: 'ordinateur', width: 1440 },
			],
			collections: ['evenements'],
			globals: [...PAGES.map(p => p.slug), 'battle-cocktails', 'battle-mocktails', 'pratique'],
			openByDefault: true,
			// à la corbeille, il n'y a plus de page à montrer
			url: ({ collectionConfig, data, globalConfig }) =>
				data?.deletedAt ? null : apercuDe(collectionConfig?.slug ?? globalConfig?.slug ?? 'accueil', data),
		},
		meta: { description: 'Tout le site, dans vos mots.', titleSuffix: ' · La Taverne' },
		theme: 'light',
		// en bas, les messages couvriraient « Mettre en ligne » sur un téléphone
		toast: { position: 'top-center' },
		timezones: { defaultTimezone: 'Europe/Paris' },
		user: Equipe.slug,
	},
	collections: [Evenements, Produits, Medias, Equipe],
	// Une session n'est acceptée que depuis ces adresses. `serverURL` reste vide exprès : l'admin et ses images gardent des
	// adresses relatives, donc rien ne change le jour où le site passe de son adresse provisoire à la vraie.
	csrf: process.env.NODE_ENV === 'production' ? [SITE_URL, process.env.ADRESSE_PROVISOIRE ?? ''].filter(Boolean) : [],
	db: sansAccents(
		postgresAdapter({
			migrationDir: path.resolve(dossier, 'payload/migrations'),
			pool: {
				connectionString: process.env.DATABASE_URI || 'postgres://postgres@127.0.0.1:5543/taverne',
				// une base qui ne répond plus donne la page d'erreur, pas une page blanche qui tourne sans fin
				connectionTimeoutMillis: 5000,
				query_timeout: 10_000,
			},
			// En local, le schéma suit le code ; ailleurs (tests, production), seules les migrations le changent.
			push: !process.env.DATABASE_URI,
		})
	),
	editor: editeur,
	endpoints: [...raccourcis],
	hooks: { afterError: [direQuelChamp] },
	globals: [Pratique, BattleCocktails, BattleMocktails, ...PAGES],
	graphQL: { disable: true },
	i18n: {
		fallbackLanguage: 'fr',
		supportedLanguages: { fr },
		translations: {
			fr: {
				error: {
					correctInvalidFields: 'Il reste à corriger ce qui est entouré de rouge.',
					insufficientClipboardPermissions: 'Votre navigateur ne laisse pas coller ici.',
					invalidClipboardData: 'Rien à coller ici : copiez d’abord une ligne.',
					noFilesUploaded: 'Choisissez d’abord une image.',
					followingFieldsInvalid_one: 'Une chose à corriger :',
					followingFieldsInvalid_other: 'À corriger :',
					// toute l'équipe a tous les droits : un refus veut toujours dire que la session est finie
					notAllowedToPerformAction:
						'Votre session s’est arrêtée. Reconnectez-vous dans un autre onglet, puis revenez ici : vos mots sont toujours là.',
					unauthorized:
						'Votre session s’est arrêtée. Reconnectez-vous dans un autre onglet, puis revenez ici : vos mots sont toujours là.',
				},
				authentication: {
					userLocked: 'Trop d’essais. Attendez dix minutes, puis réessayez.',
					beginCreateFirstUser: 'Votre prénom, votre adresse et un mot de passe : c’est votre accès.',
					newPassword: 'Mot de passe (10 caractères au moins)',
				},
				fields: {
					passwordsDoNotMatch: 'Les deux mots de passe sont différents.',
					chooseFromExisting: 'Reprendre une image du site',
					collapseAll: 'Tout replier',
					newLabel: 'Ajouter : {{label}}',
					showAll: 'Tout déplier',
					toggleBlock: 'Ouvrir ou fermer',
					swapUpload: 'Changer d’image',
				},
				general: {
					aboutToDelete: '« <1>{{title}}</1> » sera supprimé.',
					aboutToRestore: '« <1>{{title}}</1> » sort de la corbeille, et retourne sur le site.',
					aboutToRestoreAsDraft:
						'« <1>{{title}}</1> » sort de la corbeille. Vous la relisez avant de la mettre en ligne.',
					aboutToRestoreAsDraftCount: '{{count}} {{label}} : sorties de la corbeille, pas encore sur le site.',
					aboutToRestoreCount: '{{count}} {{label}} : sorties de la corbeille, et de retour sur le site.',
					aboutToPermanentlyDelete: '<1>{{title}}</1> sera supprimé pour de bon, sans retour possible.',
					aboutToTrash: '<1>{{title}}</1> part à la corbeille. Vous pourrez l’en ressortir.',
					aboutToTrashCount: '{{count}} {{label}} : à la corbeille. Vous pourrez les en ressortir.',
					all: 'Toutes les',
					cancel: 'Non, revenir',
					deletePermanently: 'Supprimer pour de bon, sans passer par la corbeille',
					documentIsTrashed: 'À la corbeille. Sortez-la de là pour la modifier.',
					documentModified: 'Quelqu’un vient de changer cette fiche',
					documentOutOfDate:
						'Elle a été enregistrée ailleurs : sur un autre appareil, ou dans une autre fenêtre. Rechargez-la pour repartir de la dernière version. Ce que vous n’avez pas enregistré ici sera perdu : copiez-le d’abord si besoin.',
					noTrashResults: 'La corbeille est vide.',
					titleTrashed: '« {{title}} » est à la corbeille.',
					confirm: 'Oui, continuer',
					confirmDeletion: 'Supprimer ?',
					confirmRestoration: 'Sortir de la corbeille ?',
					copyField: 'Copier',
					copyRow: 'Copier cette ligne',
					createNew: 'Ajouter',
					creatingNewLabel: 'Pas encore enregistré',
					createNewLabel: 'Ajouter : {{label}}',
					duplicate: 'Faire une copie',
					exitLivePreview: 'Masquer l’aperçu',
					livePreview: 'Montrer l’aperçu',
					noResultsDescription: 'Rien n’a encore été ajouté, ou rien ne correspond à la recherche.',
					noResultsFound: 'Rien ici pour l’instant.',
					save: 'Enregistrer',
					pasteField: 'Coller',
					pasteRow: 'Coller cette ligne',
					reloadDocument: 'Recharger la fiche',
					restore: 'Sortir de la corbeille',
					restoreAsPublished: 'La remettre aussi sur le site, tout de suite',
					restoredCountSuccessfully: '{{count}} {{label}} : c’est revenu.',
					titleDeleted: '« {{title}} » est supprimé.',
					titleRestored: '« {{title}} » est revenu.',
					payloadSettings: 'Réglages de l’écran',
					successfullyCreated: '{{label}} : c’est enregistré.',
					untitled: 'Sans nom',
					updatedSuccessfully: 'C’est enregistré. Le site est à jour.',
				},
				upload: {
					bulkUpload: 'En ajouter plusieurs',
					dragAndDropHere: 'ou glissez-la ici',
					selectFile: 'Choisir sur mon appareil',
				},
				validation: {
					greaterThanMax: 'C’est trop : {{max}} au plus.',
					lessThanMin: 'C’est trop peu : {{min}} au moins.',
				},
				version: {
					aboutToRevertToPublished: 'La fiche redevient ce que les clients voient en ce moment.',
					aboutToUnpublish: 'Les clients ne la verront plus. Vous pourrez la remettre quand vous voudrez.',
					changed: 'En ligne, changements à publier',
					confirmRevertToSaved: 'Annuler vos changements ?',
					confirmUnpublish: 'Retirer du site ?',
					draft: 'Pas sur le site',
					draftHasPublishedVersion: 'En ligne, changements à publier',
					previouslyDraft: 'À la corbeille',
					previouslyPublished: 'À la corbeille',
					publish: 'Mettre en ligne',
					publishChanges: 'Mettre en ligne',
					published: 'En ligne',
					revertToPublished: 'Annuler mes changements',
					reverting: 'Un instant…',
					status: 'État',
					unpublish: 'Retirer du site',
					unpublishedSuccessfully: 'C’est retiré du site.',
					unpublishing: 'Un instant…',
					versions: 'Historique',
				},
			},
		},
	},
	plugins: [
		s3Storage({
			// la table des images est la même avec ou sans bucket : une seule suite de migrations
			alwaysInsertFields: true,
			bucket: r2.bucket ?? '',
			collections: { medias: { prefix: 'medias' } },
			config: {
				credentials: { accessKeyId: r2.accessKeyId ?? '', secretAccessKey: r2.secretAccessKey ?? '' },
				endpoint: r2.endpoint,
				region: 'auto',
			},
			enabled: r2Pret,
		}),
	],
	secret,
	sharp,
	upload: {
		limits: { fileSize: POIDS_MAX },
		responseOnLimit: 'Cette photo pèse plus de 25 Mo. Choisissez-en une plus légère.',
	},
	typescript: { outputFile: path.resolve(dossier, 'payload-types.ts') },
})
