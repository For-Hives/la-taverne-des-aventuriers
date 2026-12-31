import { mouler, type Titre } from './coulee'

self.onmessage = ({ data }: MessageEvent<Titre>) => {
	const relief = mouler(data)
	self.postMessage(relief, { transfer: [relief.donnees.buffer] })
}
