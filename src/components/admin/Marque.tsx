import { Alegreya_Sans } from 'next/font/google'
import localFont from 'next/font/local'
import type { ReactNode } from 'react'
import { Calendriers } from './dates'

/** L'admin porte les habits du site : son papier, son encre, sa lettre de titre. Les textes sont dans une lettre plus sobre. */

const titres = localFont({ display: 'swap', src: '../../app/fonts/kc-obra-letra-bold.woff2' })
const textes = Alegreya_Sans({ display: 'swap', subsets: ['latin', 'latin-ext'], weight: ['400', '500', '700'] })

export function Polices({ children }: { children: ReactNode }) {
	return (
		<>
			<style>{`:root{--f-titre:${titres.style.fontFamily};--f-texte:${textes.style.fontFamily}}`}</style>
			<Calendriers />
			{children}
		</>
	)
}

/** La page de connexion. */
export const Logo = () => (
	<span className="lt-logo">
		{/* biome-ignore lint/performance/noImgElement: un seul logo, déjà à sa taille */}
		<img src="/assets/images/LTDALogo.webp" alt="" width={240} height={170} />
		<span>
			<i>L</i>a <i>T</i>averne
		</span>
		<small>Tout le site, dans vos mots.</small>
	</span>
)

/** En haut à gauche, devant le chemin de la page : le retour à l'accueil. */
export const Icone = () => (
	<span className="lt-icone">
		{/* biome-ignore lint/performance/noImgElement: un seul logo, déjà à sa taille */}
		<img src="/assets/images/LTDALogo.webp" alt="" width={40} height={28} />
		Ma taverne
	</span>
)
