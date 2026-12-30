/**
 * Envoie medias/ vers le bucket R2 du site (préfixe « medias/ », comme les images envoyées depuis l'admin). Une image déjà
 * là, à la même taille, n'est pas renvoyée : on peut relancer sans risque. À faire une fois, avant l'ouverture.
 *
 *   S3_BUCKET=… S3_ENDPOINT=… S3_ACCESS_KEY_ID=… S3_SECRET_ACCESS_KEY=… bun scripts/migration/images.ts
 */
import { readdir, readFile, stat } from 'node:fs/promises'
import path from 'node:path'
import { S3Client } from 'bun'

const dossier = path.join(import.meta.dirname, '../../medias')
const { S3_ACCESS_KEY_ID, S3_BUCKET, S3_ENDPOINT, S3_SECRET_ACCESS_KEY } = process.env
if (!S3_BUCKET || !S3_ENDPOINT || !S3_ACCESS_KEY_ID || !S3_SECRET_ACCESS_KEY)
	throw new Error('Il manque une variable S3_…')
const r2 = new S3Client({
	accessKeyId: S3_ACCESS_KEY_ID,
	bucket: S3_BUCKET,
	endpoint: S3_ENDPOINT,
	region: 'auto',
	secretAccessKey: S3_SECRET_ACCESS_KEY,
})

// Seulement les images que le contenu cite : le dossier local peut en garder d'autres, d'un essai.
const contenu = await readFile(path.join(import.meta.dirname, 'donnees.sql'), 'utf8')
const fichiers = (await readdir(dossier)).filter(nom => contenu.includes(`'${nom}'`))
let envoyees = 0
const file = [...fichiers]
await Promise.all(
	Array.from({ length: 8 }, async () => {
		for (let nom = file.pop(); nom; nom = file.pop()) {
			const [local, cle] = [path.join(dossier, nom), `medias/${nom}`]
			const { size } = await stat(local)
			const la = (await r2.exists(cle)) ? (await r2.stat(cle)).size : -1
			if (la === size) continue
			await r2.write(cle, Bun.file(local))
			envoyees++
		}
	})
)
const { contents = [] } = await r2.list({ maxKeys: 1000, prefix: 'medias/' })
console.log(`${envoyees} images envoyées, ${contents.length} dans le bucket, ${fichiers.length} attendues.`)
process.exit(contents.length >= fichiers.length ? 0 : 1)
