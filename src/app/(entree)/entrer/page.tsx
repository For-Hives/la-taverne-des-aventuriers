import Image from 'next/image'
import Titre from '@/components/site/Titre'
import { suiteSure } from '@/lib/portier'
import Formulaire from './Formulaire'

export default async function Entrer({ searchParams }: { searchParams: Promise<{ suite?: string }> }) {
	const suite = suiteSure((await searchParams).suite)
	return (
		<main className="porte-close">
			<div className="porte-feuille">
				<Image
					src="/assets/images/LTDALogo.webp"
					alt="La Taverne des Aventuriers"
					width={170}
					height={120}
					unoptimized
				/>
				<Titre as="h1" texte="*L*a porte est close" />
				<p>Le nouveau site se prépare. Entrez le mot de passe qu’on vous a donné.</p>
				<Formulaire suite={suite} />
			</div>
		</main>
	)
}
