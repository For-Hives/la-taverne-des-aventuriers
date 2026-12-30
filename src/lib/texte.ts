export type Noeud = { children?: Noeud[]; text?: string; type: string; version: number }

/** Les mots d'un morceau de l'éditeur, sans mise en forme. À part de riche.ts, qui embarque l'éditeur entier. */
export const texteDe = (n: Noeud): string =>
	n.type === 'linebreak'
		? '\n'
		: (n.text ?? '') + (n.children ?? []).map(texteDe).join(n.type === 'root' || n.type === 'list' ? '\n' : '')
