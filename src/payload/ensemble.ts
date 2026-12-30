import { createHash } from 'node:crypto'
import { type PostgresAdapter, sql } from '@payloadcms/db-postgres'
import {
	APIError,
	type CollectionAfterReadHook,
	type CollectionBeforeOperationHook,
	type CollectionConfig,
	commitTransaction,
	type Field,
	type GlobalAfterReadHook,
	type GlobalBeforeChangeHook,
	type GlobalConfig,
	type GlobalSlug,
	initTransaction,
	killTransaction,
	type PayloadRequest,
} from 'payload'
import { TEMOIN } from './champs'
import { type Champion, differences, fusionner, fusionnerChampion, neuve, pareil, type Trace } from './fusion'
import { nommer } from './nommer'

/** Les fiches qu'on ouvre à plusieurs, ou qu'on change aussi d'un geste : le prix d'un verre, « épuisé ». */
type Fiche = 'evenements' | 'produits'

const table = (slug: string) => slug.replaceAll('-', '_')
/** La base, dans la transaction en cours s'il y en a une. */
async function dansLaTransaction(req: PayloadRequest): Promise<PostgresAdapter['drizzle']> {
	const base = req.payload.db as unknown as PostgresAdapter
	const session = req.transactionID ? base.sessions?.[String(await req.transactionID)] : undefined
	return ((session ?? { db: base.drizzle }) as { db: PostgresAdapter['drizzle'] }).db
}

/** Réserve la fiche jusqu'à la fin de la transaction : qui veut l'écrire attend son tour, et relit après nous. */
async function reserver(slug: Fiche | GlobalSlug, req: PayloadRequest, id?: number) {
	const db = await dansLaTransaction(req)
	const laquelle = id === undefined ? sql`` : sql`WHERE id = ${id}`
	await db.execute(sql`SELECT id FROM ${sql.raw(`"${table(slug)}"`)} ${laquelle} FOR UPDATE`)
}

type Contenu = Record<string, unknown>
/**
 * Le dernier écran à avoir écrit chaque fiche (voir sauvegarde.tsx), ce qu'il avait sous les yeux et ce qu'il a envoyé, et de
 * qui vient chaque champ. Oublié au redémarrage : seuls les vrais conflits se gardent alors dans l'historique.
 */
type Dernier = { auteurs: Record<string, string>; ecran: string; envoi: Contenu; vu: unknown }
const derniers = new Map<string, Dernier>()
const cleDe = (slug: string, id?: number) => `${slug}:${id ?? ''}`
const ecranDe = (req: PayloadRequest) => req.headers?.get('x-ecran') ?? ''
/** Le dernier envoi de cet écran, si personne n'a écrit après lui. */
function sien(slug: string, req: PayloadRequest, id?: number): Dernier | undefined {
	const dernier = derniers.get(cleDe(slug, id))
	return dernier?.ecran && dernier.ecran === ecranDe(req) ? dernier : undefined
}
/**
 * Une fois écrit seulement : une mise en ligne refusée ne change pas de main. Un geste sans formulaire (le prix depuis
 * l'accueil, « Remettre ») ne dit pas ce qu'il a changé : après lui, plus aucun champ n'a de main connue.
 */
function retenir(slug: string, req: PayloadRequest, id?: number) {
	const cle = cleDe(slug, id)
	const { ecrits, envoi, vu } = req.context as { ecrits?: string[]; envoi?: Contenu; vu?: unknown }
	const ecran = vu ? ecranDe(req) : ''
	const miens = Object.fromEntries((ecrits ?? []).map(c => [c, ecran]))
	const auteurs = vu ? { ...derniers.get(cle)?.auteurs, ...miens } : {}
	derniers.delete(cle)
	derniers.set(cle, { auteurs, ecran, envoi: envoi ?? {}, vu })
	if (derniers.size > 200) derniers.delete([...derniers.keys()][0])
}

/**
 * La sauvegarde automatique réécrit toujours la même ligne de l'historique. Quand elle va remplacer les mots de quelqu'un
 * d'autre, on arrête cette ligne là : ils s'y retrouvent.
 */
async function garderSesMots(slug: Fiche | GlobalSlug, req: PayloadRequest, id?: number) {
	const db = await dansLaTransaction(req)
	const laquelle = id === undefined ? sql`` : sql`AND parent_id = ${id}`
	await db.execute(
		sql`UPDATE ${sql.raw(`"_${table(slug)}_v"`)} SET autosave = false WHERE latest AND autosave ${laquelle}`
	)
}

/** Lire puis écrire une fiche sans que personne ne passe entre les deux. */
export async function seul<T>(slug: GlobalSlug, req: PayloadRequest, faire: () => Promise<T>): Promise<T> {
	const ouverte = await initTransaction(req)
	try {
		await reserver(slug, req)
		const fait = await faire()
		if (ouverte) await commitTransaction(req)
		return fait
	} catch (e) {
		if (ouverte) await killTransaction(req)
		throw e
	}
}

/** Ce que Payload tient lui-même : ni montré, ni réuni. « En ligne ou brouillon » est la demande, pas du contenu. */
const HORS = new Set([
	'_status',
	'ailleurs',
	'conflits',
	'createdAt',
	'deletedAt',
	'globalType',
	'id',
	'marque',
	'updatedAt',
	'vu',
])
const contenu = (doc: Contenu): Contenu => Object.fromEntries(Object.entries(doc).filter(([c]) => !HORS.has(c)))

/**
 * « Annuler mes changements » relit par l'API ce qui est en ligne, et le renvoie tel quel : c'est voulu, donc sans copie.
 * Avec elle, on croirait que rien n'a changé, et le brouillon à jeter partirait en ligne.
 */
const relecture = (req: PayloadRequest) => req.payloadAPI === 'REST' && req.method === 'GET'

/**
 * La copie que le formulaire renverra avec ses changements, et ce que quelqu'un d'autre écrivait au même moment. Après une
 * sauvegarde automatique, l'écran prend les mots changés ailleurs, mais pas une ligne ajoutée ailleurs : pour les listes, la
 * copie dit donc ce qu'il montre. Sinon la sauvegarde suivante croirait qu'on a enlevé la ligne.
 */
const copie = (doc: Record<string, unknown>, { ailleurs, conflits, ecran, marque }: PayloadRequest['context']) => ({
	...doc,
	...(marque ? { marque } : {}),
	...(ailleurs ? { ailleurs } : {}),
	...(conflits ? { conflits } : {}),
	vu: { ...contenu(doc), ...(ecran as object | undefined) },
})

/** Le formulaire reçoit une copie de la fiche telle qu'elle était ; il la renvoie avec ses changements. */
const montrer: GlobalAfterReadHook = ({ doc, req }) => (req.user && !relecture(req) ? copie(doc, req.context) : doc)

const VU: Field = { admin: { hidden: true }, name: 'vu', type: 'json', virtual: true }
const cote = (v: unknown) => (v ?? {}) as Champion

/** Les verres comptés au bar changent les points sans rien dire du reste du duel. */
const sansPoints = (c: string, v: unknown) =>
	(c === 'gauche' || c === 'droite') && v && typeof v === 'object' ? { ...v, points: null } : v
/**
 * Une réponse perdue en route, et le formulaire repart de plus loin que ce qu'on a déjà enregistré pour lui : on le reconnaît
 * à ce qu'il a toujours la même copie. Ce qu'il a envoyé lui-même, il l'a vu : effacer sa dernière phrase l'efface.
 */
const vuDe = (vu: Contenu, enBase: Contenu, dernier?: Dernier): Contenu =>
	dernier && pareil(vu, dernier.vu)
		? {
				...vu,
				...Object.fromEntries(
					Object.entries(dernier.envoi).filter(([c, v]) => pareil(sansPoints(c, v), sansPoints(c, enBase[c])))
				),
			}
		: vu

/**
 * Le même champ changé des deux côtés : les derniers mots l'emportent, on le dit, et les autres sont dans l'historique.
 * Mais on ne met pas en ligne un texte qu'on n'a pas sous les yeux, et on ne jette rien sans le dire.
 */
async function prevenir(
	{ ailleurs, conflits, perdus }: Trace,
	envoye: Contenu,
	{
		brouillons,
		enBase,
		fields,
		id,
		req,
		reuni,
		slug,
		vu,
	}: {
		brouillons: boolean
		enBase: Contenu
		fields: Field[]
		id?: number
		reuni: Contenu
		req: PayloadRequest
		slug: Fiche | GlobalSlug
		vu: unknown
	}
) {
	const noms = (chemins: Iterable<string>) => [...new Set([...chemins].map(c => nommer(fields, c)))]
	const refuser = (quoi: string[]) => {
		throw new APIError(
			`Quelqu’un a changé cette fiche entre-temps : ${quoi.join(', ')}. Relisez-la avant de la mettre en ligne.`,
			409,
			{ relire: quoi },
			true
		)
	}
	if (perdus.size) refuser(noms(perdus))
	const ecran = ecranDe(req)
	const auteurs = derniers.get(cleDe(slug, id))?.auteurs ?? {}
	const seul = sien(slug, req, id) !== undefined
	// un champ dont on ne connaît pas la main, chez quelqu'un de seul depuis sa dernière sauvegarde : c'est nous qui l'avons calculé
	const dAutrui = (c: string) => (auteurs[c] ? auteurs[c] !== ecran : !seul)
	const listes = [...ailleurs].map(c => c.split('.')[0]).filter(c => Array.isArray(envoye[c]))
	// les lignes ajoutées ailleurs, son écran ne les montrera pas : on les dit toujours
	const nouveau = [...ailleurs].filter(c => dAutrui(c) || listes.includes(c.split('.')[0]))
	if (brouillons && nouveau.length) {
		if (envoye._status === 'published') refuser(noms(nouveau))
		req.context.ailleurs = noms(nouveau)
		if (listes.length) req.context.ecran = Object.fromEntries(listes.map(c => [c, envoye[c]]))
	}
	const remplaces = [...conflits].filter(dAutrui)
	if (remplaces.length) req.context.conflits = noms(remplaces)
	// les mêmes cases avec d'autres mots, c'est une autre nouvelle : l'écran la redit
	const dits = [...nouveau, ...remplaces].map(c => enBase[c.split('.')[0]])
	if (dits.length) req.context.marque = createHash('sha1').update(JSON.stringify(dits)).digest('hex').slice(0, 12)
	const ecrits = differences(contenu(reuni), enBase)
	if (brouillons && (remplaces.length || ecrits.some(c => auteurs[c] && dAutrui(c)))) await garderSesMots(slug, req, id)
	req.context.ecrits = ecrits
	req.context.vu = vu
}

/** Avant d'écrire : ce que le formulaire n'a pas changé garde ce qui est en base. */
const reunir =
	(slug: GlobalSlug, fields: Field[], brouillons: boolean): GlobalBeforeChangeHook =>
	async ({ data, req }) => {
		const { ailleurs: _a, conflits: _c, marque: _m, vu, ...envoye } = data
		if (!vu || typeof vu !== 'object') return envoye
		await reserver(slug, req)
		const enBase = contenu(
			(await req.payload.findGlobal({ depth: 0, draft: true, req, slug })) as unknown as Record<string, unknown>
		)
		const { droite, gauche, ...reste } = envoye
		req.context.envoi = contenu(envoye)
		const avant = vuDe(vu, enBase, sien(slug, req))
		const trace = neuve()
		const reuni = {
			...reste,
			...(fusionner({ ...avant, droite: null, gauche: null }, contenu(reste), enBase, trace) as Record<
				string,
				unknown
			>),
			...(!slug.startsWith('battle-')
				? {}
				: {
						droite: fusionnerChampion(cote(avant.droite), cote(droite), cote(enBase.droite), trace, 'droite'),
						gauche: fusionnerChampion(cote(avant.gauche), cote(gauche), cote(enBase.gauche), trace, 'gauche'),
					}),
		}
		await prevenir(trace, envoye, { brouillons, enBase, fields, req, reuni, slug, vu })
		return reuni
	}

/** Rend un réglage sûr à plusieurs : personne n'efface ce qu'un autre vient d'écrire. */
export const partage = (config: GlobalConfig): GlobalConfig => {
	const { components } = config.admin ?? {}
	return {
		...config,
		admin: {
			...config.admin,
			components: {
				...components,
				elements: {
					...components?.elements,
					beforeDocumentControls: [...(components?.elements?.beforeDocumentControls ?? []), TEMOIN],
				},
			},
		},
		fields: [...config.fields, VU],
		hooks: {
			afterChange: [({ req }) => retenir(config.slug, req)],
			afterRead: [montrer],
			beforeChange: [
				reunir(
					config.slug as GlobalSlug,
					config.fields,
					typeof config.versions === 'object' && Boolean(config.versions.drafts)
				),
			],
		},
		// le verrou de Payload tombait à chaque sauvegarde, et « prendre en charge » effaçait ce qu'on venait d'écrire
		lockDocuments: false,
	}
}

/** Une fiche seule repart avec sa copie ; une liste n'en a pas besoin. */
const montrerFiche: CollectionAfterReadHook = ({ doc, findMany, req }) =>
	req.user && !findMany && !relecture(req) ? copie(doc, req.context) : doc

/**
 * Payload relit la fiche, puis la réécrit en entier, même pour un seul champ. On la réserve donc avant qu'il la lise : un
 * prix et « épuisé » touchés coup sur coup passent l'un après l'autre. Puis on réunit, comme pour les réglages.
 */
const reunirFiche =
	(slug: Fiche, fields: Field[], brouillons: boolean): CollectionBeforeOperationHook =>
	async ({ args, operation, req }) => {
		if (!('data' in args) || !args.data || typeof args.data !== 'object') return args
		const { ailleurs: _a, conflits: _c, marque: _m, vu, ...envoye } = args.data as Record<string, unknown>
		const id = 'id' in args ? Number(args.id) : Number.NaN
		if (operation !== 'update' || !req.user || !Number.isInteger(id)) return { ...args, data: envoye }
		await reserver(slug, req, id)
		if (!vu || typeof vu !== 'object') return { ...args, data: envoye }
		const fiche = await req.payload.findByID({
			collection: slug,
			depth: 0,
			disableErrors: true,
			draft: true,
			id,
			req,
			trash: true,
		})
		if (!fiche) return { ...args, data: envoye }
		const enBase = contenu(fiche as unknown as Contenu)
		req.context.envoi = contenu(envoye)
		const trace = neuve()
		const reuni = fusionner(vuDe(vu as Contenu, enBase, sien(slug, req, id)), contenu(envoye), enBase, trace) as Contenu
		await prevenir(trace, envoye, { brouillons, enBase, fields, id, req, reuni, slug, vu })
		return { ...args, data: { ...envoye, ...reuni } }
	}

/** Rend une fiche sûre à plusieurs. */
export const ensemble = (config: CollectionConfig & { slug: Fiche }): CollectionConfig => {
	const { components } = config.admin ?? {}
	return {
		...config,
		admin: {
			...config.admin,
			components: {
				...components,
				edit: {
					...components?.edit,
					beforeDocumentControls: [...(components?.edit?.beforeDocumentControls ?? []), TEMOIN],
				},
			},
		},
		fields: [...config.fields, VU],
		hooks: {
			...config.hooks,
			afterChange: [...(config.hooks?.afterChange ?? []), ({ doc, req }) => retenir(config.slug, req, Number(doc.id))],
			afterRead: [...(config.hooks?.afterRead ?? []), montrerFiche],
			beforeOperation: [
				reunirFiche(config.slug, config.fields, typeof config.versions === 'object' && Boolean(config.versions.drafts)),
				...(config.hooks?.beforeOperation ?? []),
			],
		},
		lockDocuments: false,
	}
}
