import { calendrier } from '@/lib/agenda'
import { evenement, page } from '@/lib/cms'
import { sansEtoiles } from '@/lib/lettres'
import { absolue, NOM } from '@/lib/reglages'

/** La soirée, prête à entrer dans le calendrier du téléphone. */
export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
	const [soiree, p] = await Promise.all([evenement((await params).slug), page('pratique')])
	if (!soiree) return new Response(null, { status: 404 })
	return new Response(
		calendrier({
			autreDate: soiree.autreDate,
			date: soiree.date,
			fin: soiree.fin,
			heure: soiree.heure,
			id: soiree.id,
			lien: absolue(`/evenements/${soiree.adresse}`),
			lieu: `${NOM}, ${p.rue}, ${p.codePostal} ${p.ville}`,
			resume: soiree.resume,
			titre: sansEtoiles(soiree.titre),
		}),
		{
			headers: {
				'Content-Disposition': `attachment; filename="${soiree.adresse}.ics"`,
				'Content-Type': 'text/calendar; charset=utf-8',
			},
		}
	)
}
