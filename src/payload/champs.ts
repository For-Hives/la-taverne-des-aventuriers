import {
	BoldFeature,
	FixedToolbarFeature,
	HeadingFeature,
	HorizontalRuleFeature,
	ItalicFeature,
	LinkFeature,
	lexicalEditor,
	OrderedListFeature,
	ParagraphFeature,
	UnorderedListFeature,
	UploadFeature,
} from '@payloadcms/richtext-lexical'
import type { Condition, Field, GlobalConfig, RowField, Tab } from 'payload'
import { lireHeure } from '../utils/heure'
import { equipe } from './acces'

/**
 * Champs partagés. Libellés, aides et ordre peuvent changer ; le `name` d'un champ, jamais : c'est là que le contenu est
 * rangé en base.
 */

const ETIQUETTES = '/components/admin/Etiquettes'

/** L'onglet « Historique » : nos mots, à la place du comparateur de Payload. */
export const HISTORIQUE = { edit: { versions: { Component: '/components/admin/Historique#Historique' } } }

/** Pour les réglages sans brouillon : enregistrés, ils sont en ligne, et le bouton le dit. */
export const APERCU = '/components/admin/Apercu#VoirApercu'
/** Veille sur la fiche ouverte : ce qui n'est pas encore parti, et une fenêtre de Payload dont on n'a plus besoin. */
export const TEMOIN = '/components/admin/Temoin#Temoin'
export const RIEN = '/components/admin/Apercu#Rien'
export const DIRECT = {
	elements: { beforeDocumentControls: [APERCU], SaveButton: '/components/admin/Boutons#MettreEnLigne' },
	views: HISTORIQUE,
}

/** Une ligne de liste, reconnaissable sans l'ouvrir : son nom, ce qui mérite d'être lu à côté, son image. */
export const etiquette = (quoi: string, titre: string[] = [], suite: string[] = [], image?: string) => ({
	RowLabel: { clientProps: { image, quoi, suite, titre }, path: `${ETIQUETTES}#Ligne` },
})

/** Une partie de page, dans l'ordre de la page : fermée, toute la page tient sur un écran. */
export const partie = (titre: string, aide: string, fields: Field[], ouverte = false): Field => ({
	admin: {
		components: { Label: { clientProps: { aide, titre }, path: `${ETIQUETTES}#Partie` } },
		initCollapsed: !ouverte,
	},
	fields,
	label: titre,
	type: 'collapsible',
})

/** Des champs rangés ensemble ; la partie qui les contient dit déjà ce qu'ils sont. */
export const groupe = (name: string, fields: Field[]): Field => ({
	admin: { hideGutter: true },
	fields,
	label: false,
	name,
	type: 'group',
})

export const LETTRE_ROUGE = 'Entourez une lettre d’étoiles pour la mettre en rouge : *L*a *T*averne.'

export const titre = (name = 'titre', label = 'Titre', required = false): Field => ({
	admin: { description: LETTRE_ROUGE },
	label,
	name,
	required,
	type: 'text',
})

/** Où mène un bouton : une page du site choisie dans une liste, ou une adresse (Instagram, Google Maps…). */
export const lien = (label = 'Où il mène', name = 'lien', width?: string): Field => ({
	admin: { components: { Field: '/components/admin/ChampLien#ChampLien' }, width },
	label,
	name,
	type: 'text',
})

/** Un bouton : ses mots, et où il mène. */
export const bouton = (name: string, label: string | false = 'Bouton'): Field => ({
	admin: { hideGutter: true },
	fields: [
		{
			fields: [
				{ admin: { width: '40%' }, label: 'Mots sur le bouton', name: 'texte', type: 'text' },
				lien('Où il mène', 'lien', '60%'),
			],
			type: 'row',
		} satisfies RowField,
	],
	label,
	name,
	type: 'group',
})

/** L'éditeur de texte : ce qu'il faut pour écrire une annonce, rien de plus. */
export const editeur = lexicalEditor({
	admin: { placeholder: 'Écrivez ici' },
	features: () => [
		FixedToolbarFeature(),
		ParagraphFeature(),
		HeadingFeature({ enabledHeadingSizes: ['h2', 'h3'] }),
		BoldFeature(),
		ItalicFeature(),
		UnorderedListFeature(),
		OrderedListFeature(),
		LinkFeature({ enabledCollections: [] }),
		HorizontalRuleFeature(),
		UploadFeature({ collections: { medias: { fields: [] } } }),
	],
})

export const texteRiche = (name: string, label: string | false, description?: string): Field => ({
	admin: { description },
	editor: editeur,
	label,
	name,
	type: 'richText',
})

export const image = (name = 'image', label = 'Image', description?: string): Field => ({
	admin: { description },
	label,
	name,
	relationTo: 'medias',
	type: 'upload',
})

/**
 * Un jour, choisi dans le calendrier ou tapé comme on l'écrit en France. Sans cette liste, le calendrier de Payload lit
 * « 12/01/2027 » à l'américaine : le 1er décembre. La première écriture est celle qu'il affiche.
 */
export const jour = (
	name: string,
	label: string,
	{ index, required, ...admin }: { description?: string; index?: boolean; required?: boolean; width?: string } = {}
): Field => ({
	admin: {
		components: { afterInput: ['/components/admin/JourTape#JourTape'] },
		date: {
			displayFormat: 'EEE d MMM yyyy',
			overrides: {
				dateFormat: [
					'EEE d MMM yyyy',
					'EEEE d MMMM yyyy',
					'd MMMM yyyy',
					'd MMM yyyy',
					'd/M/yy',
					'd/M/yyyy',
					'd-M-yyyy',
				],
			},
			pickerAppearance: 'dayOnly',
		},
		placeholder: '22/01/2027',
		...admin,
	},
	index,
	label,
	name,
	required,
	type: 'date',
})

/** Une heure, tapée comme on la dit : « 20h », « 19h30 », « minuit ». Elle est rangée en « 19:30 ». */
export const heure = (
	name: string,
	label: string,
	admin: { condition?: Condition; placeholder?: string; width?: string } = {}
): Field => ({
	admin: { placeholder: '19h30', ...admin },
	hooks: { beforeValidate: [({ value }) => (value ? (lireHeure(value) ?? value) : value)] },
	label,
	name,
	type: 'text',
	validate: (v: string | null | undefined) => !v || lireHeure(v) !== null || 'Écrivez une heure comme 19h30.',
})

/** Identifiant de l'ancienne base (PocketBase) : l'import s'en sert pour ne jamais créer deux fois la même fiche. */
export const ancienId: Field = {
	admin: { hidden: true },
	index: true,
	name: 'ancienId',
	type: 'text',
}

const seo: Tab = {
	description: 'Ce qui s’affiche dans Google et quand quelqu’un partage la page.',
	fields: [
		{
			admin: { description: 'Une soixantaine de caractères.' },
			label: 'Titre dans Google',
			name: 'seoTitre',
			type: 'text',
		},
		{
			admin: { description: 'Environ 150 caractères.' },
			label: 'Les deux lignes sous le titre',
			name: 'seoDescription',
			type: 'textarea',
		},
		image('seoImage', 'Image de partage', 'Large, 1200 × 630. Sans elle, l’image générale du site est utilisée.'),
	],
	label: 'Dans Google',
}

/**
 * Une page du site. On écrit à gauche, la page change à droite, et rien n'est en ligne tant qu'on n'a pas appuyé sur
 * « Mettre en ligne ». Les 30 dernières versions restent dans l'historique.
 */
export const page = (
	slug: string,
	label: string,
	description: string,
	fields: Field[],
	{ group = 'Les pages', onglets = [] }: { group?: string; onglets?: Tab[] } = {}
): GlobalConfig => ({
	access: { read: equipe, readVersions: equipe, update: equipe },
	admin: {
		components: {
			elements: { beforeDocumentControls: [APERCU], UnpublishButton: RIEN },
			views: HISTORIQUE,
		},
		description,
		group,
		hideAPIURL: true,
	},
	fields: [{ tabs: [{ fields, label: 'La page' }, ...onglets, seo], type: 'tabs' }],
	label,
	slug,
	versions: { drafts: { autosave: { interval: 700 } }, max: 100 },
})
