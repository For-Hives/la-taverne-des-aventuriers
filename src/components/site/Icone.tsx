/** Petites icônes tracées à la plume, dans l'encre du texte. */
const TRAITS = {
	agenda: 'M4 6.5h16v13H4zM4 10.4h16M8.2 3.8v4M15.8 3.8v4M8 13.8h2.6M13.4 13.8H16M8 16.6h2.6',
	courrier: 'M3.4 6h17.2v12.4H3.4zM3.6 6.4l8.4 6.9 8.4-6.9',
	facebook:
		'M13.6 20.6v-7.9h2.9l.5-3.2h-3.4V7.7c0-1 .4-1.8 1.9-1.8h1.6V3.2c-.7-.1-1.5-.2-2.4-.2-2.7 0-4.3 1.6-4.3 4.4v2.1H7.5v3.2h2.9v7.9',
	fermer: 'M5.2 5.4 18.7 18.8M18.6 5.2 5.4 18.9',
	fleche: 'M8.6 4.8c2.6 2.3 4.7 4.7 6.8 7.3-2 2.4-4.2 4.8-6.7 7.2',
	instagram:
		'M7.6 3.6h8.8c2.4 0 4 1.7 4 4.1v8.6c0 2.4-1.6 4.1-4 4.1H7.6c-2.4 0-4-1.7-4-4.1V7.7c0-2.4 1.6-4.1 4-4.1ZM12 8a4 4 0 1 0 .1 8.1A4 4 0 0 0 12 8ZM16.8 6.9v.4',
	jeux: 'm12 3.2 7.8 4.3v8.9L12 20.8l-7.8-4.4V7.5zM4.4 7.7 12 12l7.6-4.3M12 12v8.6M8 14.9v.4M16 14.4v.4M12 7.4v.3',
	lieu: 'M12 21c-3.8-4.6-6.2-7.9-6.2-11.3A6.2 6.2 0 0 1 12 3.4a6.2 6.2 0 0 1 6.2 6.3C18.2 13.1 15.8 16.4 12 21ZM12 7.5a2.3 2.3 0 1 0 0 4.6 2.3 2.3 0 0 0 0-4.6Z',
	menu: 'M3.6 6.8c5.6-.5 11.2.3 16.8-.1M3.8 12.2c5.4-.4 11 .3 16.5-.2M3.6 17.5c5.7-.3 11.1.4 16.7-.1',
	telephone: 'M7.2 3.8 4.6 5.2c-.6 6.8 7 14.9 14.2 14.4l1.5-2.8-4.2-2.9-2 1.6c-2.1-1-3.9-2.9-4.9-5l1.5-2z',
} as const

export type NomIcone = keyof typeof TRAITS

export default function Icone({ nom, taille = 20 }: { nom: NomIcone; taille?: number }) {
	return (
		<svg className="icone" viewBox="0 0 24 24" width={taille} height={taille} aria-hidden="true" focusable="false">
			<path d={TRAITS[nom]} />
		</svg>
	)
}
