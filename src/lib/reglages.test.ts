import { describe, expect, test } from 'bun:test'
import { reglagesManquants } from './reglages'

describe('les variables du serveur', () => {
	const base = { DATABASE_URI: 'postgres://', PAYLOAD_SECRET: 'x', SITE_OUVERT: '1' }
	test('les images sur ce disque, il faut le vouloir', () => {
		expect(reglagesManquants({ ...base, IMAGES_LOCALES: '1' })).toEqual([])
		expect(reglagesManquants(base)).toHaveLength(4)
	})
	test('une oubliée se dit par son nom', () =>
		expect(reglagesManquants({ ...base, IMAGES_LOCALES: '1', PAYLOAD_SECRET: '' })).toEqual(['PAYLOAD_SECRET']))
	test('celles de R2 vont ensemble', () =>
		expect(reglagesManquants({ ...base, S3_BUCKET: 'a', S3_ENDPOINT: 'b' })).toEqual([
			'S3_ACCESS_KEY_ID',
			'S3_SECRET_ACCESS_KEY',
		]))
	test('fermé, il lui faut son mot de passe et son adresse', () =>
		expect(reglagesManquants({ ...base, IMAGES_LOCALES: '1', SITE_OUVERT: undefined })).toEqual([
			'SITE_PASSWORD',
			'ADRESSE_PROVISOIRE',
		]))
})
