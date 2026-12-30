/** Pont entre la carte et les pièces : celles-ci préviennent qu'elles sont bâties sans avoir à charger three.js. */
export const calque: { ouvrir: () => void } = { ouvrir: () => {} }
