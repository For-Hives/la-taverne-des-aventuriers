import { describe, expect, test } from 'bun:test'
import { changements, contenu, imagesPerdues } from './changement'

const changement = (la: string[], avant: string[]) => changements(la, avant)[0] ?? null
const phrase = (mot: string) =>
	`Plus qu’un simple bar à jeux, notre équipe ${mot} est là pour vous guider à travers notre univers de jeux.`

describe('ce qui a changé entre deux versions', () => {
	test('une faute au milieu d’un long texte se voit, avec les mots autour', () =>
		expect(changement(['Titre', phrase('pasionée')], ['Titre', phrase('passionnée')])).toEqual({
			apres: ' est là pour vous guider à…',
			avant: '…bar à jeux, notre équipe ',
			mots: 'pasionée',
		}))
	test('un mot enlevé est dit comme tel', () =>
		expect(changement(['Ouvert le lundi'], ['Ouvert aussi le lundi'])).toMatchObject({ enleve: true, mots: 'aussi' }))
	test('des mots ajoutés à la fin', () =>
		expect(changement(['Vous êtes combien ? et dragons'], ['Vous êtes combien ?'])).toMatchObject({
			avant: 'Vous êtes combien ?',
			mots: 'et dragons',
		}))
	test('un texte nouveau, un texte parti', () => {
		expect(changement(['a b', 'Noël au bar'], ['a b'])).toMatchObject({ avant: '', mots: 'Noël au bar' })
		expect(changement(['a b'], ['a b', 'Noël au bar'])).toMatchObject({ enleve: true, mots: 'Noël au bar' })
	})
	test('une image ou une date : rien à citer ; rien du tout : rien', () => {
		expect(changement(['12', 'Nom'], ['14', 'Nom'])).toMatchObject({ mots: '' })
		expect(changement(['Nom'], ['Nom'])).toBeNull()
		expect(changement(['b b', 'a a'], ['a a', 'b b'])).toMatchObject({ mots: '' })
	})
	test('plusieurs textes changés d’un coup : on les cite tous, trois au plus', () => {
		expect(changements(['Le titre', '20:45', 'Venez masqués'], ['Un nom', '20:30', 'Rien']).map(c => c.mots)).toEqual([
			'Le titre',
			'20:45',
			'Venez masqués',
		])
		const quatre = changements(['aaaaa', 'bb', 'cccc', 'ddd'], ['Nom'])
		expect(quatre.map(c => c.mots)).toEqual(['aaaaa', 'cccc', 'ddd'])
		expect(quatre[2].autres).toBe(1)
	})
	test('deux versions qui disent la même chose ont le même contenu', () => {
		const v = { _status: 'draft', aLaUne: false, id: 4, titre: 'Quiz', updatedAt: 'x', vide: '' }
		expect(contenu(v)).toEqual(contenu({ _status: 'published', id: 9, titre: 'Quiz', vide: null }))
		expect(contenu({ ...v, aLaUne: true })).not.toEqual(contenu(v))
	})
	test('une image changée se dit, et on sait qu’elle s’en ira', () => {
		const [avec, sans] = [contenu({ image: 12, titre: 'Quiz' }), contenu({ image: 9, titre: 'Quiz' })]
		expect(changement(avec, sans)).toMatchObject({ image: true, mots: '' })
		expect(imagesPerdues(avec, sans)).toBe(1)
		expect(imagesPerdues(avec, avec)).toBe(0)
	})
	test('un prix se lit en euros ; la place dans le rayon et « épuisé » ne comptent pas', () => {
		expect(changement(contenu({ prix: 8.5 }), contenu({ prix: 9 }))?.mots).toContain('8,50')
		expect(contenu({ epuise: true, nom: 'Cidre', ordre: 4 })).toEqual(['Cidre'])
	})
})
