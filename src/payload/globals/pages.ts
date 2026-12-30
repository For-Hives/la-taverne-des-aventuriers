import type { Field } from 'payload'
import { bouton, etiquette, groupe, image, lien, page, partie, texteRiche, titre } from '../champs'
import { partage } from '../ensemble'
import { GENRES, RAYONS } from '../rayons'

/** Une fiche par page du site, dans l'ordre où la page se lit. */

export const Accueil = page('accueil', 'Accueil', 'La première page, de haut en bas.', [
	partie(
		'Haut de la page',
		'Le grand titre sur la carte',
		[
			groupe('hero', [
				titre('titre', 'Grand titre', true),
				{ label: 'Phrase sous le titre', name: 'accroche', type: 'text' },
				bouton('boutonPlein', 'Premier bouton'),
				bouton('boutonSimple', 'Second bouton'),
			]),
		],
		true
	),
	partie('Les prochaines soirées', 'Elles viennent toutes seules de l’agenda', [
		groupe('soirees', [
			titre(),
			{
				defaultValue: 'Nos prochains événements seront bientôt disponibles.',
				label: 'Quand l’agenda est vide',
				name: 'vide',
				type: 'text',
			},
			bouton('bouton', 'Bouton vers l’agenda'),
		]),
	]),
	partie('L’histoire', 'Le texte de présentation et son dessin', [
		groupe('histoire', [titre(), texteRiche('texte', 'Texte'), image(), bouton('bouton')]),
	]),
	partie('Préparer sa venue', 'Les conseils de réservation', [
		groupe('venue', [
			titre(),
			texteRiche('texte', 'Texte'),
			image(),
			bouton('boutonPlein', 'Premier bouton'),
			bouton('boutonSimple', 'Second bouton'),
		]),
	]),
])

export const Agenda = page('agenda', 'Événements', 'La page de l’agenda. Les soirées s’ajoutent dans « Événements ».', [
	partie('Haut de la page', 'Titre et présentation', [titre(), texteRiche('intro', 'Présentation')], true),
	partie('Les petits titres', 'Au-dessus de chaque liste', [
		{
			fields: [
				{ defaultValue: 'À la une', label: 'À la une', name: 'titreUne', type: 'text' },
				{ defaultValue: 'Les prochaines quêtes', label: 'À venir', name: 'titreAvenir', type: 'text' },
				{ defaultValue: 'Les chroniques', label: 'Déjà passées', name: 'titrePassees', type: 'text' },
			],
			type: 'row',
		},
		{
			defaultValue: 'Le prochain programme arrive bientôt. Suivez-nous sur Instagram pour ne rien manquer.',
			label: 'Quand rien n’est prévu',
			name: 'vide',
			type: 'text',
		},
	]),
	partie('Les rendez-vous', 'Une page pour chacun : quiz, loup-garou, jeu de rôle…', [
		groupe(
			'rendezVous',
			GENRES.flatMap((g): Field[] =>
				'page' in g
					? [
							{
								admin: { hideGutter: true },
								fields: [
									{ ...titre(), defaultValue: g.page } as Field,
									texteRiche('texte', 'Ce que c’est'),
									{
										admin: { description: 'Environ 150 caractères.' },
										label: 'Dans Google',
										name: 'seoDescription',
										type: 'textarea',
									},
								],
								label: g.label,
								name: g.value,
								type: 'group',
							},
						]
					: []
			)
		),
	]),
])

export const LaCarte = page(
	'la-carte',
	'La carte',
	'Les titres de la carte. Les boissons, les plats et les prix sont dans « La carte et les prix ».',
	[
		partie(
			'Haut de la page',
			'Titre et présentation',
			[titre(), { label: 'Présentation', name: 'intro', type: 'textarea' }],
			true
		),
		partie('Les rayons', 'Le titre de chacun, et une phrase si vous voulez', [
			groupe(
				'rayons',
				RAYONS.map(
					({ label, value }): Field => ({
						admin: { hideGutter: true },
						fields: [
							{
								fields: [
									{ admin: { width: '40%' }, defaultValue: label, label: 'Titre', name: 'titre', type: 'text' },
									{ admin: { width: '60%' }, label: 'Phrase', name: 'phrase', type: 'text' },
								],
								type: 'row',
							},
						],
						label,
						name: value.replaceAll('-', '_'),
						type: 'group',
					})
				)
			),
		]),
		partie('L’invitation aux battles', 'Le passage vers le duel du mois', [
			groupe('battle', [
				titre(),
				{ label: 'Phrase', name: 'phrase', type: 'text' },
				{
					fields: [
						{ defaultValue: 'Battle des cocktails', label: 'Bouton cocktails', name: 'boutonCocktails', type: 'text' },
						{ defaultValue: 'Battle des mocktails', label: 'Bouton mocktails', name: 'boutonMocktails', type: 'text' },
					],
					type: 'row',
				},
			]),
		]),
		partie('Bas de la carte', 'La mention légale sur l’alcool', [
			{
				defaultValue: 'L’abus d’alcool est dangereux pour la santé, à consommer avec modération.',
				label: 'Mention',
				name: 'mention',
				type: 'text',
			},
		]),
	]
)

export const Ludotheque = page('ludotheque', 'Ludothèque', 'La page des jeux.', [
	partie('Haut de la page', 'Titre et présentation', [titre(), texteRiche('intro', 'Présentation')], true),
	partie('Coups de cœur', 'Les jeux mis en avant', [
		titre('titreJeux', 'Titre'),
		{
			admin: { components: etiquette('Jeu', ['nom'], ['lien'], 'image'), initCollapsed: true },
			fields: [
				{ label: 'Nom du jeu', name: 'nom', required: true, type: 'text' },
				{ admin: { rows: 6 }, label: 'Pourquoi on l’aime', name: 'texte', type: 'textarea' },
				image('image', 'Photo de la boîte'),
				{
					fields: [
						{
							admin: { width: '40%' },
							defaultValue: 'Découvrir',
							label: 'Mots sur le bouton',
							name: 'bouton',
							type: 'text',
						},
						lien('Page du jeu', 'lien', '60%'),
					],
					type: 'row',
				},
			],
			label: false,
			labels: { plural: 'Jeux', singular: 'un jeu' },
			name: 'jeux',
			type: 'array',
		},
	]),
	partie('Toute la collection', 'Le passage vers MyLudo', [
		groupe('myludo', [titre(), { label: 'Phrase', name: 'texte', type: 'textarea' }, image(), bouton('bouton')]),
	]),
])

export const Reservation = page('reservation', 'Réservation', 'Comment réserver une table.', [
	partie('La page', 'Titre et texte', [titre(), texteRiche('texte', 'Texte'), image()], true),
	partie('Les façons de réserver', 'Les trois boutons', [
		{
			defaultValue: 'Réserver sur Instagram',
			label: 'Bouton Instagram',
			name: 'boutonInstagram',
			type: 'text',
		},
		{ defaultValue: 'Réserver sur Facebook', label: 'Bouton Facebook', name: 'boutonFacebook', type: 'text' },
		{ defaultValue: 'Appeler la taverne', label: 'Bouton téléphone', name: 'boutonTelephone', type: 'text' },
	]),
])

export const Contact = page('contact', 'Contact', 'Les horaires et l’adresse viennent de « Horaires et contact ».', [
	partie('Haut de la page', 'Titre et texte', [titre(), texteRiche('texte', 'Texte'), image()], true),
	partie('Venir à la taverne', 'Le texte sous l’adresse', [
		texteRiche('acces', 'Comment venir'),
		image('plan', 'Plan ou dessin'),
	]),
	partie('Les petits titres', 'Au-dessus de chaque encadré', [
		{
			fields: [
				{ defaultValue: 'Horaires', label: 'Horaires', name: 'titreHoraires', type: 'text' },
				{ defaultValue: 'Adresse', label: 'Adresse', name: 'titreAdresse', type: 'text' },
				{ defaultValue: 'Nous écrire', label: 'Contact', name: 'titreEcrire', type: 'text' },
				{ defaultValue: 'Google Maps', label: 'Bouton du plan', name: 'boutonMaps', type: 'text' },
			],
			type: 'row',
		},
	]),
])

export const QuiSommesNous = page(
	'qui-sommes-nous',
	'Qui sommes-nous ?',
	'L’histoire de la taverne, chapitre par chapitre.',
	[
		partie('Haut de la page', 'Le grand titre', [titre(), image()], true),
		partie(
			'Les chapitres',
			'Dans l’ordre de la page',
			[
				{
					admin: { components: etiquette('Chapitre', ['titre'], [], 'image'), initCollapsed: true },
					fields: [
						titre(),
						texteRiche('texte', 'Texte'),
						image(),
						{
							admin: { description: 'Ils viennent de « Horaires et contact », toujours à jour.' },
							defaultValue: false,
							label: 'Montrer l’adresse et les horaires ici',
							name: 'infos',
							type: 'checkbox',
						},
					],
					label: false,
					labels: { plural: 'Chapitres', singular: 'un chapitre' },
					name: 'chapitres',
					type: 'array',
				},
			],
			true
		),
	]
)

export const Mentions = page(
	'mentions-legales',
	'Mentions légales',
	'Les informations que la loi demande.',
	[titre(), texteRiche('texte', 'Texte')],
	{ group: 'Réglages' }
)

export const Site = page(
	'site',
	'Menu, pied de page et petits mots',
	'Ce que toutes les pages partagent.',
	[
		partie('Le menu', 'En haut de chaque page', [
			{
				admin: { description: 'En haut à droite sur un ordinateur, et sur plusieurs pages.' },
				defaultValue: 'Réserver',
				label: 'Le bouton rouge',
				name: 'reserver',
				type: 'text',
			},
			{
				admin: {
					components: etiquette('Entrée', ['texte'], ['lien']),
					description: 'L’entrée « Réservation » ne se voit que sur téléphone : ailleurs, c’est le bouton rouge.',
					initCollapsed: true,
				},
				fields: [
					{
						fields: [
							{ admin: { width: '40%' }, label: 'Mot', name: 'texte', required: true, type: 'text' },
							lien('Où il mène', 'lien', '60%'),
						],
						type: 'row',
					},
				],
				label: 'Les entrées',
				labels: { plural: 'Entrées', singular: 'une entrée' },
				maxRows: 8,
				name: 'menu',
				type: 'array',
			},
		]),
		partie('Le pied de page', 'Les colonnes tout en bas', [
			{
				admin: { components: etiquette('Colonne', ['titre']), initCollapsed: true },
				fields: [
					{ label: 'Titre', name: 'titre', required: true, type: 'text' },
					{
						admin: { components: etiquette('Lien', ['texte'], ['lien']), initCollapsed: true },
						fields: [
							{
								fields: [
									{ admin: { width: '40%' }, label: 'Mot', name: 'texte', required: true, type: 'text' },
									lien('Où il mène', 'lien', '60%'),
								],
								type: 'row',
							},
						],
						label: 'Liens',
						labels: { plural: 'Liens', singular: 'un lien' },
						name: 'liens',
						type: 'array',
					},
				],
				label: false,
				labels: { plural: 'Colonnes', singular: 'une colonne' },
				maxRows: 3,
				name: 'pied',
				type: 'array',
			},
			{ defaultValue: 'Réseaux sociaux', label: 'Titre des réseaux', name: 'titreReseaux', type: 'text' },
			{ label: 'Petite phrase', name: 'phrasePied', type: 'text' },
		]),
		partie('Page introuvable', 'Quand une adresse n’existe pas', [
			groupe('introuvable', [
				{ ...titre(), defaultValue: '*C*ette pièce n’existe pas' } as Field,
				{
					defaultValue: 'La porte donne sur un mur. Le plan, lui, connaît le chemin du retour.',
					label: 'Phrase',
					name: 'texte',
					type: 'textarea',
				},
				{ defaultValue: 'Revenir à la taverne', label: 'Bouton', name: 'bouton', type: 'text' },
			]),
		]),
		partie('Petits mots', 'Ouvert, fermé, épuisé…', [
			groupe('mots', [
				{
					fields: [
						{ defaultValue: 'Ouvert maintenant', label: 'Ouvert', name: 'ouvert', type: 'text' },
						{ defaultValue: 'Fermé pour l’instant', label: 'Fermé', name: 'ferme', type: 'text' },
						{ defaultValue: 'Épuisé ce soir', label: 'Épuisé', name: 'epuise', type: 'text' },
					],
					type: 'row',
				},
				{
					fields: [
						{ defaultValue: 'Voir la soirée', label: 'Voir une soirée', name: 'voirSoiree', type: 'text' },
						{ defaultValue: 'Tout l’agenda', label: 'Retour à l’agenda', name: 'toutAgenda', type: 'text' },
					],
					type: 'row',
				},
			]),
		]),
	],
	{ group: 'Réglages' }
)

export const PAGES = [Accueil, Agenda, LaCarte, Ludotheque, Reservation, Contact, QuiSommesNous, Mentions, Site].map(
	partage
)
