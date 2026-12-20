// Contrôle de santé pour Coolify : répond 200 dès que le serveur Next.js tourne. Ne lit ni PocketBase ni aucune
// variable d'environnement : une panne du CMS ne doit pas faire retirer un conteneur qui sert encore les pages en cache.
// Coolify lance le contrôle dans le conteneur (curl ou wget sur http://localhost:3000/api/health).
export const dynamic = 'force-dynamic'

export function GET() {
	return Response.json({ status: 'ok' }, { headers: { 'Cache-Control': 'no-store' } })
}
