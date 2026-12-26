/*
 * Le fond du menu : de grands voiles de soie qui ondulent, dans la couleur du rayon. Une seule petite image calculée par la carte graphique, sous la toile de l'écran.
 *   const v = CabVagues(couleur);   v.toile à poser ; null sans WebGL
 *   v.teindre(couleur)              elle glisse vers la nouvelle couleur
 *   v.vivre(secondes)               dessine à cet instant ; la taille suit celle de la toile dans la page
 */
window.CabVagues = (couleur) => {
	const toile = Object.assign(document.createElement('canvas'), { className: 'etagere__vagues' }), gl = toile.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
	if (!gl) return null;
	const piece = (type, texte) => { const s = gl.createShader(type); gl.shaderSource(s, texte); gl.compileShader(s); return s; }, p = gl.createProgram();
	gl.attachShader(p, piece(gl.VERTEX_SHADER, 'attribute vec2 a; varying vec2 u; void main() { u = a * .5 + .5; gl_Position = vec4(a, 0., 1.); }'));
	gl.attachShader(p, piece(gl.FRAGMENT_SHADER, `precision highp float; varying vec2 u; uniform float t, r; uniform vec3 c;
		void main() {
			vec2 q = vec2(u.x * r, u.y);
			/* La lumière vient du haut à droite ; le bas reste profond, les tablettes s'y lisent. */
			vec3 k = mix(c * .42, c * 1.12 + .05, smoothstep(-.1, 1.25, u.y * .62 + u.x * .55));
			for (int i = 0; i < 5; i++) {
				float n = float(i), y = .47 + .035 * n + .13 * sin(q.x * (1.25 + n * .17) + t * (.23 + n * .035) + n * 1.9) + .045 * sin(q.x * 3.1 - t * .31 + n * 2.7);
				float d = u.y - y, large = .1 + .05 * sin(q.x * 1.7 + t * .2 + n);
				/* Un voile : clair à son bord, il s'éteint en descendant ; son fil accroche la lumière. */
				k += (c * .5 + .1) * .3 * smoothstep(-large * 2.6, 0., d) * step(d, 0.);
				k += .42 * exp(-abs(d) * 210.) * (.35 + .65 * sin(q.x * 2. + t * .4 + n * 1.3) * .5 + .3);
			}
			/* Un grain d'un demi-ton : aucun dégradé ne fait d'escalier. */
			k += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 160.;
			gl_FragColor = vec4(k, 1.);
		}`));
	gl.linkProgram(p); gl.useProgram(p);
	gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
	gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
	gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(p, 'a'), 2, gl.FLOAT, false, 0, 0);
	const [t, r, c] = ['t', 'r', 'c'].map((n) => gl.getUniformLocation(p, n)), lire = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
	let ici = lire(couleur), vers = ici, avant = 0;
	return {
		toile,
		teindre(hex) { vers = lire(hex); },
		vivre(s) {
			const k = 1 - Math.exp(-Math.min(.1, s - avant) * 5), fin = Math.min(devicePixelRatio, 1.5), l = Math.round(toile.clientWidth * fin), h = Math.round(toile.clientHeight * fin);
			avant = s;
			ici = ici.map((v, i) => v + (vers[i] - v) * k);
			if (!l) return;
			if (toile.width !== l || toile.height !== h) { toile.width = l; toile.height = h; gl.viewport(0, 0, l, h); }
			gl.uniform1f(t, s); gl.uniform1f(r, l / h); gl.uniform3fv(c, ici);
			gl.drawArrays(gl.TRIANGLES, 0, 3);
		},
	};
};
