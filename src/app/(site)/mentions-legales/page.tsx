import Entete from '@/components/site/Entete'
import Piece from '@/components/site/Piece'
import Prose from '@/components/site/Prose'
import { page } from '@/lib/cms'
import { fiche } from '@/lib/seo'

export const generateMetadata = async () => {
	const doc = await page('mentions-legales')
	return fiche('/mentions-legales', doc, { titre: doc.titre })
}

export default async function Mentions() {
	const doc = await page('mentions-legales')
	return (
		<main id="contenu" className="page" data-lieu="montagne">
			<Entete titre={doc.titre} />
			<section className="bande">
				<Piece className="piece-etroite" decor="ecrire">
					<div className="salle">
						<Prose texte={doc.texte} className="mentions" />
					</div>
				</Piece>
			</section>
		</main>
	)
}
