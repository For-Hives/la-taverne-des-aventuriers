import 'server-only'
import { authWithPocketBase } from '@/app/actions/AuthService'

/**
 * Collections de boissons lisibles par getDrinkList (sections de /carte). Le jeton PocketBase du site a des droits
 * étendus : un nom de collection reçu en paramètre ne doit jamais ouvrir une autre collection que celles-ci.
 */
export const DRINK_COLLECTIONS = ['Cocktails', 'Mocktails', 'Shooters', 'Short_long_drinks', 'Planches'] as const
export type DrinkCollection = (typeof DRINK_COLLECTIONS)[number]

/**
 * Fetches specific drink data from PocketBase based on the provided collection.
 *
 * Pas de 'use server' ici : appelée seulement par un composant serveur (DrinkElement), elle n'a pas à être une action
 * serveur, c'est-à-dire un point d'entrée POST public qui prendrait le nom de collection en paramètre.
 *
 * @param {DrinkCollection} collection - The name of the collection to fetch drink data from.
 * @returns {Promise<unknown>} Promise resolving to the drink data from the specified collection.
 * @throws {Error} If the collection is not a drink collection, if PocketBase connection fails or data fetch fails.
 */
export async function getDrinkList(collection: DrinkCollection): Promise<unknown> {
	if (!(DRINK_COLLECTIONS as readonly string[]).includes(collection)) {
		throw new Error(`Collection de boissons inconnue : ${collection}`)
	}

	// Initialize PocketBase connection
	const pb = await authWithPocketBase()

	// Validate PocketBase connection
	if (!pb) {
		console.error('PocketBase connection failed')
		throw new Error(`Failed to connect to PocketBase [Drink Service for ${collection}]`)
	}

	try {
		// Fetch the first 20 items from the specified collection
		const data = await pb.collection(collection).getList(1, 20)
		data.items.forEach(item => {
			if (item.image) {
				item.image = pb.files.getURL(item, item.image)
			}
		})
		return data
	} catch (error) {
		// Log and throw any errors that occur during the fetch
		console.error('Error while fetching drink data from PocketBase:', error)
		throw error
	}
}
