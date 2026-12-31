// Jeton fixe de PocketBase (src/app/actions/AuthService.ts) : depuis pocketbase 0.30, le client renouvelle seul un
// jeton qui a une date de fin. Celui du site se change à la main, aucun renouvellement ne doit être prévu.
import assert from 'node:assert/strict'
import { afterEach, mock, test } from 'node:test'
import PocketBase from 'pocketbase'

const encoder = valeur => Buffer.from(JSON.stringify(valeur)).toString('base64url')
const exp = Math.floor(Date.now() / 1000) + 3600
const jeton = `${encoder({ alg: 'HS256' })}.${encoder({ collectionId: 'users', exp, type: 'auth' })}.factice`

process.env.PB_SERVER_URL = 'http://pocketbase.test'
process.env.PB_USER_TOKEN = jeton

const { authWithPocketBase } = await import('../../src/app/actions/AuthService.ts')

afterEach(() => mock.restoreAll())

test('le client du site ne prévoit aucun renouvellement de son jeton', async () => {
	const minuteur = mock.method(globalThis, 'setTimeout', () => 0)
	const pb = await authWithPocketBase()
	assert.equal(pb?.authStore.token, jeton)
	assert.equal(pb.authStore.isValid, true)
	assert.equal(minuteur.mock.callCount(), 0)
})

test('témoin : par défaut, pocketbase prévoit ce renouvellement', () => {
	const minuteur = mock.method(globalThis, 'setTimeout', () => 0)
	new PocketBase('http://pocketbase.test').authStore.save(jeton, null)
	assert.equal(minuteur.mock.callCount(), 1)
})
