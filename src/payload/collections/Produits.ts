import type { Condition } from 'payload'
import { equipe } from '../acces'
import { ancienId, HISTORIQUE, image } from '../champs'
import { ensemble } from '../ensemble'
import { deuxPrix, RAYONS } from '../rayons'

const aDeuxPrix: Condition = data => Boolean(deuxPrix(data?.rayon))

/** Tout ce qui se boit et se mange. Une seule liste : le rayon dit où la fiche se range sur la carte. */
export const Produits = ensemble({
	access: { create: equipe, delete: equipe, read: equipe, readVersions: equipe, update: equipe },
	admin: {
		components: { edit: { SaveButton: '/components/admin/Soiree#PublierBoisson' }, views: HISTORIQUE },
		defaultColumns: ['nom', 'rayon', 'prix', 'epuise'],
		description: 'Pour changer un prix vite fait, passez plutôt par « La carte et les prix ».',
		group: 'Tous les jours',
		hideAPIURL: true,
		listSearchableFields: ['nom', 'description'],
		pagination: { defaultLimit: 100 },
		useAsTitle: 'nom',
	},
	defaultSort: 'ordre',
	fields: [
		{
			fields: [
				{ admin: { width: '60%' }, label: 'Nom', name: 'nom', required: true, type: 'text' },
				{
					admin: { width: '40%' },
					index: true,
					label: 'Rayon de la carte',
					name: 'rayon',
					options: RAYONS.map(({ label, value }) => ({ label, value })),
					required: true,
					type: 'select',
				},
			],
			type: 'row',
		},
		{
			fields: [
				{
					admin: {
						components: { Cell: '/components/admin/EtatCellule#PrixCellule' },
						description: 'En euros. Pression : le 25 cl. Vin : le verre.',
						step: 0.1,
						width: '33%',
					},
					label: 'Prix',
					min: 0,
					name: 'prix',
					required: true,
					type: 'number',
				},
				{
					admin: {
						condition: aDeuxPrix,
						description: 'Pression : le 50 cl. Vin : la bouteille.',
						step: 0.1,
						width: '33%',
					},
					label: 'Grand prix',
					min: 0,
					name: 'prixGrand',
					type: 'number',
				},
				{
					admin: { condition: data => !deuxPrix(data?.rayon), width: '33%' },
					label: 'Contenance (cl)',
					min: 0,
					name: 'volume',
					type: 'number',
				},
			],
			type: 'row',
		},
		{ admin: { rows: 4 }, label: 'Description', name: 'description', type: 'textarea' },
		image('image', 'Dessin ou photo'),
		{
			admin: {
				components: { Cell: '/components/admin/EtatCellule#EpuiseCellule' },
				description: 'Reste sur la carte, barré, avec « épuisé ce soir ».',
				position: 'sidebar',
			},
			defaultValue: false,
			label: 'Épuisé en ce moment',
			name: 'epuise',
			type: 'checkbox',
		},
		{
			admin: { description: 'Disparaît de la carte sans être supprimé : pratique hors saison.', position: 'sidebar' },
			defaultValue: false,
			label: 'Retirer de la carte',
			name: 'cache',
			type: 'checkbox',
		},
		{ admin: { hidden: true }, defaultValue: 999, index: true, name: 'ordre', type: 'number' },
		ancienId,
	],
	labels: { plural: 'Boissons et plats', singular: 'Boisson ou plat' },
	slug: 'produits',
	trash: true,
	versions: { drafts: false, maxPerDoc: 30 },
})
