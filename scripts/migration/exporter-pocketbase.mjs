// Copie complète du contenu de PocketBase, en lecture seule (requêtes GET seulement), pour l'import dans Payload.
// Usage : PB_SERVER_URL=… PB_USER_TOKEN=… node scripts/migration/exporter-pocketbase.mjs <sortie.json>
// Le jeton vient de l'environnement et n'est jamais écrit. Les comptes (collections « auth ») ne sont pas copiés.
import { writeFileSync } from 'node:fs'

const [, , sortie] = process.argv
const { PB_SERVER_URL: base, PB_USER_TOKEN: jeton } = process.env
if (!sortie || !base || !jeton) throw new Error('Il manque la sortie, PB_SERVER_URL ou PB_USER_TOKEN')

const lire = async chemin => {
	const r = await fetch(new URL(chemin, base), { headers: { Authorization: jeton } })
	if (!r.ok) throw new Error(`${r.status} sur ${chemin.split('?')[0]}`)
	return r.json()
}

const { items: schema } = await lire('/api/collections?perPage=200')
const collections = {}
const ecartees = []
for (const c of schema) {
	if (c.system || c.type !== 'base') {
		ecartees.push(`${c.name} (${c.type})`)
		continue
	}
	const liste = []
	for (let page = 1; ; page++) {
		const r = await lire(`/api/collections/${c.name}/records?perPage=200&page=${page}&sort=id`)
		liste.push(...r.items)
		if (page >= r.totalPages) {
			if (liste.length !== r.totalItems) throw new Error(`${c.name} : ${liste.length} lus sur ${r.totalItems}`)
			break
		}
	}
	collections[c.name] = liste
}
const champs = Object.fromEntries(
	schema
		.filter(c => c.name in collections)
		.map(c => [c.name, c.fields.map(f => ({ nom: f.name, options: f.values, type: f.type }))])
)
writeFileSync(sortie, JSON.stringify({ capture: { base, date: new Date().toISOString() }, champs, collections }))
for (const [nom, liste] of Object.entries(collections)) console.log(`${nom} : ${liste.length}`)
console.log(`Non copiées : ${ecartees.join(', ')}`)
