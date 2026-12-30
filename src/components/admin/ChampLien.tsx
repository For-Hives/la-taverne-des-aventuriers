'use client'
import { FieldDescription, FieldError, FieldLabel, useField } from '@payloadcms/ui'
import type { TextFieldClientProps } from 'payload'
import { useId, useState } from 'react'

/**
 * Où mène un bouton. Les pages du site se choisissent dans une liste ; on ne tape qu'une adresse extérieure, un e-mail ou
 * un numéro, et ce qui manque devant (https://, mailto:, tel:) est ajouté tout seul.
 */
const PAGES = [
	['/', 'Accueil'],
	['/evenements', 'Événements'],
	['/carte', 'La carte'],
	['/battle/cocktails', 'Battle de cocktails'],
	['/battle/mocktails', 'Battle de mocktails'],
	['/bibliotheque-de-jeux', 'Ludothèque'],
	['/reservation', 'Réservation'],
	['/contact', 'Contact'],
	['/qui-sommes-nous', 'Qui sommes-nous ?'],
	['/mentions-legales', 'Mentions légales'],
	['/plan-du-site', 'Plan du site'],
] as const
const AUTRES = {
	mail: ['Un e-mail', 'mailto:', 'nom@exemple.fr'],
	page: ['Une autre page du site', '', '/evenements/…'],
	tel: ['Un numéro de téléphone', 'tel:', '09 79 25 50 73'],
	web: ['Un autre site (Instagram, Maps…)', '', 'https://…'],
} as const
type Autre = keyof typeof AUTRES

const genreDe = (url: string): string => {
	if (!url) return ''
	if (PAGES.some(([p]) => p === url)) return url
	if (url.startsWith('mailto:')) return 'mail'
	if (url.startsWith('tel:')) return 'tel'
	return url.startsWith('/') || url.startsWith('#') ? 'page' : 'web'
}
const ranger = (genre: Autre, tape: string) => {
	const v = tape.trim()
	if (!v) return null
	if (genre === 'web') return /^[a-z][a-z\d+.-]*:/i.test(v) ? v : `https://${v}`
	if (genre === 'tel') return `tel:${v.replace(/^tel:/, '').replace(/[^\d+]/g, '')}`
	return genre === 'mail' ? `mailto:${v.replace(/^mailto:/, '')}` : v
}

export function ChampLien({ field, path, readOnly }: TextFieldClientProps) {
	const { setValue, showError, value } = useField<string | null>({ path })
	const id = useId()
	const url = value ?? ''
	// ce qui vient d'être choisi, avant même d'avoir tapé quelque chose à côté
	const [choisi, setChoisi] = useState('')
	const genre = url ? genreDe(url) : choisi
	const autre = genre in AUTRES ? AUTRES[genre as Autre] : null

	return (
		<div
			className={`field-type text lt-lien ${showError ? 'error' : ''}`}
			style={{ flex: field.admin?.width ? `0 1 ${field.admin.width}` : '1 1 auto' }}
		>
			<FieldLabel htmlFor={id} label={field.label} required={field.required} />
			<div className="field-type__wrap">
				<FieldError path={path} showError={showError} />
				<div className="lt-lien-ligne">
					<select
						id={id}
						value={genre}
						disabled={readOnly}
						onChange={e => {
							setChoisi(e.target.value)
							setValue(e.target.value.startsWith('/') ? e.target.value : null)
						}}
					>
						<option value="">Nulle part (pas de bouton)</option>
						<optgroup label="Une page du site">
							{PAGES.map(([p, nom]) => (
								<option key={p} value={p}>
									{nom}
								</option>
							))}
							<option value="page">{AUTRES.page[0]}</option>
						</optgroup>
						<optgroup label="Ailleurs">
							{(['web', 'mail', 'tel'] as const).map(g => (
								<option key={g} value={g}>
									{AUTRES[g][0]}
								</option>
							))}
						</optgroup>
					</select>
					{autre ? (
						<input
							type="text"
							aria-label={`${autre[0]} : l’adresse`}
							value={url.replace(/^(?:mailto|tel):/, '')}
							placeholder={autre[2]}
							disabled={readOnly}
							onChange={e => setValue(e.target.value ? autre[1] + e.target.value : null)}
							onBlur={e => setValue(ranger(genre as Autre, e.target.value))}
						/>
					) : null}
					{/^https?:\/\/\S+\.\S+/.test(url) ? (
						<a href={url} target="_blank" rel="noreferrer">
							Essayer ↗
						</a>
					) : null}
				</div>
			</div>
			<FieldDescription description={field.admin?.description} path={path} />
		</div>
	)
}
