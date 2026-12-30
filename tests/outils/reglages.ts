/** Partagé par Playwright (Node) et le serveur des tests (bun). Rien ici ne sert hors de cette machine. */
export const PORT_FERME = Number(process.env.E2E_PORT ?? 13300)
export const PORT_OUVERT = PORT_FERME + 1
// « localhost », pas 127.0.0.1 : le cookie de la porte est `Secure`, et le navigateur ne l'accepte sans https qu'ici
export const FERME = `http://localhost:${PORT_FERME}`
export const OUVERT = `http://localhost:${PORT_OUVERT}`
export const MOT_DE_PASSE = 'sesame-des-tests'
export const COMPTE = { email: 'essai@taverne.test', password: 'taverne-essai', prenom: 'Samuel' }
/** Le navigateur déjà entré, et déjà connecté à l'admin : écrit par entree.setup.ts. */
export const CLE = 'test-results/cle.json'
