/** Les moteurs qui dessinent la 3D avec le seul processeur : Chrome, Linux, puis Windows sans pilote. */
export const auProcesseur = (gl: WebGL2RenderingContext) => {
	const infos = gl.getExtension('WEBGL_debug_renderer_info')
	const nom = gl.getParameter(infos ? infos.UNMASKED_RENDERER_WEBGL : gl.RENDERER)
	return /swiftshader|llvmpipe|softpipe|basic render/i.test(String(nom))
}
