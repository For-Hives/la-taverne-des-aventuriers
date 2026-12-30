import type { Field, GlobalConfig } from 'payload'
import { lireHeure } from '../../utils/heure'
import { equipe } from '../acces'
import { DIRECT, etiquette, groupe, heure, lien, partie, jour as unJour } from '../champs'
import { partage } from '../ensemble'
import { JOURS } from '../rayons'

const direDuree = (minutes: number) => `${Math.floor(minutes / 60)} h${minutes % 60 ? ` ${minutes % 60}` : ''}`

const siOuvert = { condition: (_: unknown, voisins: { ouvert?: boolean }) => Boolean(voisins?.ouvert), width: '30%' }
type Voisins = { siblingData: { de?: string; ouvert?: boolean } }
/** « Ouvert » sans heures s'enregistrait sans un mot, et le site continuait d'écrire « Fermé ». */
const ouverture = {
	...heure('de', 'Ouvre à', siOuvert),
	validate: (v: string | null | undefined, { siblingData }: Voisins) =>
		v
			? lireHeure(v) !== null || 'Écrivez une heure comme 19h30.'
			: !siblingData?.ouvert || 'À quelle heure ouvrez-vous ?',
} as Field

/** « 12h » tapé pour minuit, ou deux heures inversées : la taverne ouvrirait presque toute la journée. */
const fermeture = {
	...heure('a', 'Ferme à', siOuvert),
	validate: (v: string | null | undefined, { siblingData }: Voisins) => {
		if (!v) return !siblingData?.ouvert || 'À quelle heure fermez-vous ?'
		const [de, a] = [lireHeure(siblingData?.de), lireHeure(v)]
		if (!a) return 'Écrivez une heure comme 19h30.'
		if (!de || !siblingData?.ouvert) return true
		const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3))
		const duree = (minutes(a) - minutes(de) + 1440) % 1440 || 1440
		return duree < 16 * 60 || `Ouvert ${direDuree(duree)} d’affilée ? Vérifiez les deux heures.`
	},
} as Field

const jour = (nom: string): Field => ({
	admin: { hideGutter: true },
	fields: [
		{
			fields: [
				{
					admin: { style: { alignSelf: 'center' }, width: '30%' },
					defaultValue: true,
					label: `Ouvert le ${nom}`,
					name: 'ouvert',
					type: 'checkbox',
				},
				ouverture,
				fermeture,
			],
			type: 'row',
		},
	],
	label: false,
	name: nom,
	type: 'group',
})

/** Ce que tout le monde cherche en premier. Une seule fiche : la page Contact, le pied de page et Google la lisent. */
export const Pratique: GlobalConfig = partage({
	access: { read: equipe, readVersions: equipe, update: equipe },
	admin: {
		components: DIRECT,
		description:
			'Changés ici, ils changent partout : page Contact, pied de page, et ce que Google affiche. L’aperçu suit quand vous enregistrez.',
		group: 'Tous les jours',
		hideAPIURL: true,
	},
	fields: [
		partie(
			'Annonce en haut du site',
			'Une fermeture, une soirée complète, une bonne nouvelle',
			[
				groupe('annonce', [
					{ defaultValue: false, label: 'Afficher l’annonce', name: 'active', type: 'checkbox' },
					{ label: 'Ce qu’elle dit', maxLength: 140, name: 'texte', type: 'text' },
					{
						fields: [
							lien('Où elle mène (facultatif)', 'lien', '60%'),
							unJour('jusquau', 'Jusqu’au', { description: 'Elle s’enlève toute seule le lendemain.', width: '40%' }),
						],
						type: 'row',
					},
				]),
			],
			true
		),
		partie('Horaires de la semaine', 'Jour par jour', [groupe('horaires', JOURS.map(jour))], true),
		partie('Fermetures et horaires exceptionnels', 'Vacances, jours fériés, privatisation', [
			{
				admin: {
					components: etiquette('Exception', ['motif'], ['du', 'au']),
					description: 'Ces jours-là, ils remplacent les horaires habituels.',
					initCollapsed: true,
				},
				fields: [
					{ label: 'Pourquoi', name: 'motif', required: true, type: 'text' },
					{
						fields: [
							unJour('du', 'Du', { required: true, width: '50%' }),
							unJour('au', 'Au (compris)', { description: 'Vide : un seul jour.', width: '50%' }),
						],
						type: 'row',
					},
					{
						fields: [
							{
								admin: { style: { alignSelf: 'center' }, width: '30%' },
								defaultValue: false,
								label: 'Ouvert quand même',
								name: 'ouvert',
								type: 'checkbox',
							},
							ouverture,
							fermeture,
						],
						type: 'row',
					},
				],
				label: false,
				labels: { plural: 'Exceptions', singular: 'un jour exceptionnel' },
				name: 'exceptions',
				type: 'array',
			},
		]),
		partie('Adresse et contact', 'Rue, téléphone, e-mail', [
			{
				fields: [
					{ admin: { width: '50%' }, label: 'Rue', name: 'rue', required: true, type: 'text' },
					{ admin: { width: '20%' }, label: 'Code postal', name: 'codePostal', required: true, type: 'text' },
					{ admin: { width: '30%' }, label: 'Ville', name: 'ville', required: true, type: 'text' },
				],
				type: 'row',
			},
			{ label: 'Lien Google Maps', name: 'maps', type: 'text' },
			{
				fields: [
					{ admin: { width: '40%' }, label: 'Téléphone', name: 'telephone', type: 'text' },
					{ admin: { width: '60%' }, label: 'E-mail', name: 'email', type: 'email' },
				],
				type: 'row',
			},
		]),
		partie('Réseaux', 'Instagram, Facebook, MyLudo', [
			{ label: 'Instagram', name: 'instagram', type: 'text' },
			{ label: 'Facebook', name: 'facebook', type: 'text' },
			{ label: 'MyLudo', name: 'myludo', type: 'text' },
		]),
	],
	label: 'Horaires et contact',
	slug: 'pratique',
	versions: { max: 30 },
})
