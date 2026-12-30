import type { FieldHook, PayloadRequest } from 'payload'
import { slugifier } from '../../utils/slug'
import { equipe } from '../acces'
import { APERCU, ancienId, HISTORIQUE, heure, jour, lien, partie, RIEN, texteRiche } from '../champs'
import { ensemble } from '../ensemble'
import { GENRES } from '../rayons'

type Nommee = { date?: string | null; titre?: string | null }
const automatique = ({ date, titre }: Nommee): string => {
	const mois = date
		? new Date(date).toLocaleDateString('fr-FR', { month: 'long', timeZone: 'Europe/Paris', year: 'numeric' })
		: ''
	return titre ? slugifier(`${titre} ${mois}`) : ''
}

/** Des gens ont-ils pu partager l'adresse de cette soirée ? Oui si elle est en ligne, ou l'a été. */
async function dejaPubliee(id: number, req: PayloadRequest): Promise<boolean> {
	const publiee = { equals: 'published' }
	const [fiche, versions] = await Promise.all([
		req.payload.count({ collection: 'evenements', req, where: { _status: publiee, id: { equals: id } } }),
		req.payload.countVersions({
			collection: 'evenements',
			req,
			where: { parent: { equals: id }, 'version._status': publiee },
		}),
	])
	return fiche.totalDocs + versions.totalDocs > 0
}

/**
 * L'adresse d'une page se fabrique avec le titre et la date. La fiche s'enregistre pendant qu'on tape : tant que la soirée
 * n'a jamais été en ligne, l'adresse suit donc le titre ; ensuite, elle ne bouge plus toute seule.
 */
const adresse: FieldHook = async ({ data, originalDoc, req, value }) => {
	const tape = String(value || '')
	let voulu = /^[a-z0-9_-]+$/.test(tape) ? tape : slugifier(tape)
	const nouvelle = automatique({ ...originalDoc, ...data })
	if (voulu && voulu === originalDoc?.adresse) {
		const ancienne = automatique(originalDoc)
		const suitLeTitre = ancienne && voulu.replace(/-\d+$/, '') === ancienne.replace(/-\d+$/, '')
		if (!suitLeTitre || nouvelle === ancienne || (await dejaPubliee(originalDoc.id, req))) return voulu
		voulu = ''
	}
	const base = voulu || nouvelle
	if (!base) return value
	for (let n = 1; ; n++) {
		const essai = n === 1 ? base : `${base}-${n}`
		const prise = {
			collection: 'evenements',
			depth: 0,
			limit: 1,
			req,
			// une soirée à la corbeille garde son adresse : elle peut en revenir
			trash: true,
			where: { adresse: { equals: essai }, ...(originalDoc?.id ? { id: { not_equals: originalDoc.id } } : {}) },
		} as const
		// les brouillons enregistrés tout seuls ne sont que dans les versions
		const [enLigne, brouillons] = await Promise.all([
			req.payload.find(prise),
			req.payload.find({ ...prise, draft: true }),
		])
		if (!enLigne.totalDocs && !brouillons.totalDocs) return essai
	}
}

/** Un seul de ces champs rempli, et quelqu'un a commencé à écrire. */
const ECRIT = ['titre', 'date', 'affiche', 'resume', 'description'] as const

/**
 * Une fiche ouverte puis quittée sans un mot s'efface au bout d'un jour. On la cherche parmi les brouillons (« draft ») :
 * ce qu'on tape n'est d'abord enregistré que là, et la fiche elle-même a l'air vide jusqu'à la mise en ligne.
 */
async function balayer(req: PayloadRequest) {
	const { docs } = await req.payload.find({
		collection: 'evenements',
		depth: 0,
		draft: true,
		pagination: false,
		req,
		where: {
			...Object.fromEntries(ECRIT.map(champ => [champ, { exists: false }])),
			updatedAt: { less_than: new Date(Date.now() - 864e5).toISOString() },
		},
	})
	for (const { id } of docs) await req.payload.delete({ collection: 'evenements', id, req })
}

export const Evenements = ensemble({
	access: { create: equipe, delete: equipe, read: equipe, readVersions: equipe, update: equipe },
	admin: {
		components: {
			edit: {
				beforeDocumentControls: ['/components/admin/Soiree#AideEvenement', APERCU],
				PublishButton: '/components/admin/Soiree#PublierSoiree',
				UnpublishButton: RIEN,
			},
			views: HISTORIQUE,
		},
		// une page ouverte puis quittée sans un mot laisse un brouillon vide : on ne le montre pas
		baseFilter: () => ({ or: ECRIT.map(champ => ({ [champ]: { exists: true } })) }),
		defaultColumns: ['titre', 'date', 'genre', '_status'],
		description: 'L’agenda de la taverne. Les soirées passées restent dans les archives du site.',
		group: 'Tous les jours',
		hideAPIURL: true,
		listSearchableFields: ['titre', 'resume', 'adresse'],
		pagination: { defaultLimit: 25 },
		useAsTitle: 'titre',
	},
	defaultSort: '-date',
	fields: [
		{
			label: 'Nom de la soirée',
			name: 'titre',
			required: true,
			type: 'text',
		},
		{
			fields: [
				jour('date', 'Quel jour ?', { index: true, required: true, width: '45%' }),
				heure('heure', 'À quelle heure ?', { width: '20%' }),
				{
					admin: { isClearable: false, width: '35%' },
					defaultValue: 'autre',
					label: 'Genre',
					name: 'genre',
					options: GENRES.map(({ label, value }) => ({ label, value })),
					type: 'select',
				},
			],
			type: 'row',
		},
		{
			admin: { components: { Field: '/components/admin/Desaccord#Desaccord' } },
			name: 'desaccord',
			type: 'ui',
		},
		{
			admin: {
				className: 'lt-champ-affiche',
				components: { beforeInput: ['/components/admin/Affiche#AfficheDirecte'] },
				description: 'Verticale de préférence, comme celles d’Instagram.',
			},
			label: 'Affiche',
			name: 'affiche',
			relationTo: 'medias',
			type: 'upload',
		},
		{
			admin: { components: { Field: '/components/admin/Desaccord#VieilleAffiche' } },
			name: 'vieilleAffiche',
			type: 'ui',
		},
		{
			admin: { description: 'Deux ou trois phrases, sur l’accueil et dans l’agenda.', rows: 4 },
			label: 'En bref',
			name: 'resume',
			type: 'textarea',
		},
		texteRiche('description', 'Tout ce qu’il faut savoir', 'Le programme, l’heure, comment participer.'),
		partie('Si besoin', 'Un second jour, l’heure de fin, le bouton, la une', [
			{
				fields: [
					jour('autreDate', 'Et aussi le…', {
						description: 'Quand la même soirée se joue deux fois.',
						width: '50%',
					}),
					heure('fin', 'Jusqu’à quelle heure ?', { placeholder: '22h30', width: '50%' }),
				],
				type: 'row',
			},
			{
				admin: { hideGutter: true },
				fields: [
					{
						fields: [
							{
								admin: { width: '40%' },
								defaultValue: 'Réserver ma place',
								label: 'Mots sur le bouton',
								name: 'texte',
								type: 'text',
							},
							{ ...lien('Où il mène', 'lien', '60%'), defaultValue: '/reservation' } as ReturnType<typeof lien>,
						],
						type: 'row',
					},
				],
				label: 'Bouton',
				name: 'bouton',
				type: 'group',
			},
			{
				admin: {
					description: 'Montrée en grand en haut de l’agenda, avant les autres.',
				},
				defaultValue: false,
				label: 'Mettre à la une',
				name: 'aLaUne',
				type: 'checkbox',
			},
			{
				admin: {
					description: 'Se remplit toute seule. La changer casse les liens déjà partagés.',
				},
				hooks: { beforeValidate: [adresse] },
				index: true,
				label: 'Adresse de la page',
				name: 'adresse',
				type: 'text',
				unique: true,
			},
		]),
		ancienId,
		// Payload fournit ce champ ; on ne change que ce qu'en dit la liste.
		{
			admin: { components: { Cell: '/components/admin/EtatCellule#EtatCellule' } },
			label: 'État',
			name: '_status',
			options: [],
			type: 'select',
		},
	],
	hooks: {
		afterOperation: [
			async ({ operation, req, result }) => {
				if (operation === 'create') await balayer(req)
				return result
			},
		],
	},
	labels: { plural: 'Soirées', singular: 'Soirée' },
	slug: 'evenements',
	trash: true,
	versions: { drafts: { autosave: { interval: 900 } }, maxPerDoc: 100 },
})
