import NextImage from 'next/image'
import Link from 'next/link'
import { dateLongue, direDate, sansDate } from '@/lib/agenda'
import type { Image, Soiree } from '@/lib/cms'
import { jourDe } from '@/lib/horaires'
import { lier, lierHeures } from '@/lib/lettres'
import { auTrait, encrer } from '@/lib/riche'
import { direHeure } from '@/utils/heure'
import Bouton from './Bouton'
import Titre, { Phrase } from './Titre'

export function DateSoiree({ annee, soiree: { autreDate, date, fin, heure } }: { annee?: boolean; soiree: Soiree }) {
	return (
		<time className="date" dateTime={jourDe(date)}>
			<span>{direDate(date, { weekday: 'long' })} </span>
			<b>{direDate(date, { day: 'numeric' })} </b>
			<span>{direDate(date, { month: 'long', ...(annee ? { year: 'numeric' } : {}) })} </span>
			{autreDate && <span>et {direDate(autreDate, { day: 'numeric', month: 'long', weekday: 'long' })} </span>}
			{heure && <span>{lierHeures(fin ? `de ${direHeure(heure)} à ${direHeure(fin)}` : `à ${direHeure(heure)}`)}</span>}
		</time>
	)
}

/** Un texte court de l'admin, ses lignes et ses émojis. */
export const Resume = ({ texte }: { texte: string }) =>
	texte
		.split(/\n\s*\n/)
		.filter(p => p.trim())
		.map(p => (
			<p
				key={p}
				// texte brut, échappé juste avant
				dangerouslySetInnerHTML={{
					__html: encrer(p.replace(/&/g, '&amp;').replace(/</g, '&lt;')).replace(/\n/g, '<br>'),
				}}
			/>
		))

/** Une soirée à venir. `breve` : resserrée, pour celles qui suivent la prochaine. `seule` : elle a la pièce pour elle. */
export function Quete({
	breve,
	mot,
	premiere,
	seule,
	soiree,
	titre: Nom = 'h3',
}: {
	breve?: boolean
	mot?: string | null
	/** son affiche est l'image principale de la page */
	premiere?: boolean
	seule?: boolean
	soiree: Soiree
	/** `h2` quand elle suit directement le titre de la page */
	titre?: 'h2' | 'h3'
}) {
	const lien = `/evenements/${soiree.adresse}`
	return (
		<article id={soiree.adresse} className={`quete ${breve ? 'quete-breve' : seule ? 'quete-seule' : ''}`}>
			{soiree.affiche && (
				// Doublé par le bouton, donc hors tabulation et muet pour les lecteurs d'écran.
				<Link href={lien} tabIndex={-1} aria-hidden="true" className="affiche">
					<NextImage
						{...soiree.affiche}
						alt=""
						preload={premiere}
						fetchPriority={premiere ? 'high' : undefined}
						sizes={breve ? '10rem' : '(max-width: 899px) 44vw, 18rem'}
					/>
				</Link>
			)}
			<DateSoiree soiree={soiree} />
			<div className="quete-corps">
				<Nom>
					<Phrase texte={sansDate(soiree.titre)} />
				</Nom>
				<div className="quete-resume">
					<Resume texte={soiree.resume} />
				</div>
				<Bouton lien={lien} plein={!breve} texte={mot || 'Voir la soirée'} suite={soiree.titre.replaceAll('*', '')} />
			</div>
		</article>
	)
}

/** Une affiche debout remplit son cadre ; un programme couché ou une affiche carrée s'y posent en entier. */
export const Photo = ({ image, sizes }: { image: Image; sizes: string }) => (
	<NextImage {...image} alt="" sizes={sizes} data-couchee={image.width > image.height * 0.85 || undefined} />
)

/** Une affiche et sa date, dans une rangée d'affiches. */
export function Affiche({ sizes = '(max-width: 599px) 44vw, 14rem', soiree }: { sizes?: string; soiree: Soiree }) {
	return (
		<Link href={`/evenements/${soiree.adresse}`} className="carton">
			<span className="affiche">{soiree.affiche && <Photo image={soiree.affiche} sizes={sizes} />}</span>
			<time dateTime={jourDe(soiree.date)} title={dateLongue(soiree.date)}>
				{direDate(soiree.date, { day: 'numeric', month: 'long', year: 'numeric' })}
			</time>
			<Titre as="span" className="carton-titre" texte={sansDate(soiree.titre)} />
		</Link>
	)
}

/**
 * Le programme du mois : une grande affiche couchée dans une salle, son texte dans l'autre. `vide` : plus rien n'est
 * annoncé après lui, et la page le dit.
 */
export function Programme({
	mot,
	premiere,
	soiree,
	vide,
}: {
	mot?: string | null
	premiere?: boolean
	soiree: Soiree
	vide?: string | null
}) {
	const lien = `/evenements/${soiree.adresse}`
	return (
		<>
			<div className="salle">
				<Link href={lien} tabIndex={-1} aria-hidden="true" className="affiche programme">
					{soiree.affiche && (
						<NextImage
							{...soiree.affiche}
							alt=""
							preload={premiere}
							fetchPriority={premiere ? 'high' : undefined}
							sizes="(max-width: 899px) 90vw, 50rem"
						/>
					)}
				</Link>
				{vide && <p className="accroche programme-suite">{lier(vide)}</p>}
			</div>
			<div className="salle">
				<Titre as="h3" className="titre-salle" texte={sansDate(soiree.titre)} />
				<div className="quete-resume">
					<Resume texte={soiree.resume} />
				</div>
				<div className="boutons">
					<Bouton plein lien={lien} texte={mot || 'Voir la soirée'} suite={soiree.titre.replaceAll('*', '')} />
				</div>
			</div>
		</>
	)
}

/** Un titre de l'admin où des émojis se glissent : ils sont dessinés à l'encre, les étoiles donnent les lettres rouges. */
export const Encre = ({ texte }: { texte?: string | null }) => {
	const [titre, ...emojis] = (texte ?? '').split(/(?=\p{Extended_Pictographic})/u)
	return (
		<>
			<Phrase texte={titre} />
			{emojis.length > 0 && (
				<span className="emoji" aria-hidden="true">
					{auTrait(emojis.join(''))}
				</span>
			)}
		</>
	)
}
