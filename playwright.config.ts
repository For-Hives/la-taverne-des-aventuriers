import { defineConfig, devices } from '@playwright/test'
import { CLE, FERME, OUVERT } from './tests/outils/reglages'

/**
 * Les tests dans un vrai navigateur, sur le site construit et une base neuve (tests/outils/serveur.ts) :
 *
 * - porte    : le mot de passe, tant que le site est fermé
 * - site     : chaque page, en grand et sur téléphone, sur le site ouvert à tous
 * - admin    : les gestes de tous les jours, l'un après l'autre, sur le site fermé
 *
 *   bun run build:app && bun run test:e2e
 */
export default defineConfig({
	expect: { timeout: 8000 },
	forbidOnly: Boolean(process.env.CI),
	fullyParallel: true,
	projects: [
		{ name: 'entree', testMatch: 'entree.setup.ts', use: { baseURL: FERME } },
		{ name: 'porte', testMatch: 'porte.spec.ts', use: { baseURL: FERME } },
		{ name: 'site-bureau', testMatch: 'site/*.spec.ts', use: { viewport: { height: 900, width: 1440 } } },
		{
			name: 'site-telephone',
			testMatch: 'site/*.spec.ts',
			// isMobile éteint : allumé, Chromium élargit la fenêtre à la page et un débordement ne se verrait plus
			use: { hasTouch: true, isMobile: false, viewport: { height: 844, width: 390 } },
		},
		{
			dependencies: ['entree'],
			name: 'admin',
			testMatch: 'admin/*.spec.ts',
			use: { ...devices['Desktop Chrome'], baseURL: FERME, storageState: CLE, viewport: { height: 900, width: 1440 } },
		},
	],
	reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : [['list']],
	retries: 0,
	testDir: 'tests/e2e',
	timeout: 30_000,
	use: {
		actionTimeout: 8000,
		baseURL: OUVERT,
		locale: 'fr-FR',
		serviceWorkers: 'block',
		timezoneId: 'Europe/Paris',
		trace: 'retain-on-failure',
	},
	webServer: {
		command: 'bun tests/outils/serveur.ts',
		gracefulShutdown: { signal: 'SIGTERM', timeout: 5000 },
		reuseExistingServer: false,
		stdout: process.env.SERVEUR ? 'pipe' : 'ignore',
		timeout: 120_000,
		url: `${FERME}/api/health`,
	},
	workers: Number(process.env.E2E_WORKERS ?? 4),
})
