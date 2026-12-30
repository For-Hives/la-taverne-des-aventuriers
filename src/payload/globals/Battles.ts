import type { Field, GlobalConfig } from 'payload'
import { DIRECT, groupe, image, page, partie, texteRiche, titre } from '../champs'
import { partage } from '../ensemble'

const champion = (name: string): Field =>
	groupe(name, [
		{
			fields: [
				{ admin: { width: '60%' }, label: 'Nom', name: 'nom', required: true, type: 'text' },
				{
					admin: { description: 'Une commande = un point.', width: '20%' },
					defaultValue: 0,
					label: 'Points',
					min: 0,
					name: 'points',
					type: 'number',
				},
				{
					admin: { description: 'Duels gagnés d’affilée.', width: '20%' },
					defaultValue: 0,
					label: 'Étoiles',
					min: 0,
					name: 'etoiles',
					type: 'number',
				},
			],
			type: 'row',
		},
		{ admin: { description: 'Un par ligne.', rows: 5 }, label: 'Ingrédients', name: 'ingredients', type: 'textarea' },
		image('image', 'Dessin'),
	])

const battle = (slug: 'battle-cocktails' | 'battle-mocktails', label: string): GlobalConfig => {
	const base = page(
		slug,
		label,
		'Les points se changent plus vite depuis l’accueil de l’admin, avec + et −. L’aperçu, lui, suit quand vous enregistrez.',
		[
			partie('À gauche', 'Le premier du duel', [champion('gauche')], true),
			partie('À droite', 'Le second du duel', [champion('droite')], true),
			partie('Titre et règles du jeu', 'Le haut de la page', [
				titre(),
				texteRiche('regles', 'Règles'),
				{
					admin: { description: 'S’affiche après le nom du champion et son nombre d’étoiles.' },
					defaultValue: 'victoires d’affilée',
					label: 'Mots de la série',
					name: 'motsSerie',
					type: 'text',
				},
			]),
		],
		{ group: 'Tous les jours' }
	)
	// Les points montent toute la soirée depuis l'accueil de l'admin : enregistrés, ils sont en ligne, sans brouillon.
	return partage({ ...base, admin: { ...base.admin, components: DIRECT }, slug, versions: { max: 30 } })
}

export const BattleCocktails = battle('battle-cocktails', 'Duel de cocktails')
export const BattleMocktails = battle('battle-mocktails', 'Duel de mocktails')
