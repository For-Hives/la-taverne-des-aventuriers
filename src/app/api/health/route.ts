import { reglagesManquants } from '@/lib/reglages'

// Contrôle de santé pour Coolify et le HEALTHCHECK du Dockerfile : 200 dès que le serveur Next.js tourne avec toutes ses
// variables. Ne lit pas la base : une panne de la base ne se répare pas en redémarrant le site, qui dit alors lui-même de
// réessayer. Une variable oubliée, elle, empêche la nouvelle version de remplacer celle qui marche.
export const dynamic = 'force-dynamic'

export function GET() {
	// en local, la base et le secret ont une valeur par défaut
	const manque = process.env.NODE_ENV === 'production' ? reglagesManquants() : []
	if (manque.length) console.error(`Variables manquantes : ${manque.join(', ')}`)
	return Response.json(
		{ status: manque.length ? 'reglages' : 'ok' },
		{ headers: { 'Cache-Control': 'no-store' }, status: manque.length ? 503 : 200 }
	)
}
