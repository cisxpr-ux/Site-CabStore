/*
 * Le fond de Cabine : de larges rubans de satin qui se tordent lentement, dans la couleur du rayon et la lumière de l'heure. Une seule petite image, calculée par la carte graphique.
 *   const v = CabVagues();          v.toile à poser ; null sans WebGL
 *   v.teindre(couleur, net)         elle glisse vers la nouvelle couleur ; net : tout de suite
 *   v.lever(k)                      de 0 à 1 : au démarrage, les rubans s'ouvrent d'un seul fil de lumière
 *   v.vivre(dt, pas)                avance de dt et dessine ; pas : la vitesse des rubans, de 0 (posés) à 1. Rend vrai tant qu'une couleur glisse
 *   CabVagues.heure(couleur, h)     la même couleur à cette heure : plus chaude au matin, rose au soir, profonde la nuit
 */
window.CabVagues = () => {
	const toile = Object.assign(document.createElement('canvas'), { className: 'cabine__vagues' }), gl = toile.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
	if (!gl) return null;
	const piece = (type, texte) => { const s = gl.createShader(type); gl.shaderSource(s, texte); gl.compileShader(s); return s; }, p = gl.createProgram();
	gl.attachShader(p, piece(gl.VERTEX_SHADER, 'attribute vec2 a; varying vec2 u; void main() { u = a * .5 + .5; gl_Position = vec4(a, 0., 1.); }'));
	gl.attachShader(p, piece(gl.FRAGMENT_SHADER, `precision highp float; varying vec2 u; uniform float t, r, k, px; uniform vec3 c;
		void main() {
			/* Le ciel du menu : sombre à gauche, où l'on lit ; la lumière vient du haut à droite. */
			float jour = smoothstep(-.15, 1.2, u.y * .5 + u.x * .62);
			vec3 o = mix(c * .2, c * .95, jour) * (.04 + .96 * k);
			float x = u.x * mix(1.1, 1.78, smoothstep(.5, 1.8, r));
			for (int i = 0; i < 4; i++) {
				float n = float(i), s = t * (.11 + n * .017);
				float y = .43 + k * (.085 * n - .13 + .12 * sin(x * (1.5 + n * .23) + s * 1.9 + n * 2.1) + .05 * sin(x * 3.3 - s * 2.3 + n * 4.));
				/* Le ruban tourne sur lui-même : a est son angle ; de tranche, il n'est plus qu'un fil. */
				float a = x * (1.25 + n * .31) - s * 2.1 + n * 1.7, f = cos(a), large = (.012 + (.085 + .02 * n) * sqrt(f * f + .012)) * k + .0008;
				float d = (u.y - y) / large, bord = px / large, dans = 1. - smoothstep(1. - bord, 1. + bord, abs(d));
				/* Le satin : l'endroit prend la lumière, l'envers reste dans l'ombre du pli, et un reflet court dans sa largeur. */
				float face = smoothstep(-.25, .25, f), pli = .5 + .5 * sin(a * 1.35 + d * 1.15 + .6);
				vec3 satin = mix(c * .42, c * 1.25 + .07, pli) * mix(.62, 1., face) + .16 * pow(pli, 9.) * face;
				o = mix(o, satin, k * dans * (.26 + .4 * face) * (.35 + .65 * jour));
				/* Sa lisière, fine comme un cheveu. */
				o += (.035 + .22 * face) * (.4 + .6 * jour) * k * dans * smoothstep(1. - 3. * bord, 1. - bord, abs(d));
			}
			/* Au départ, un fil de lumière traverse l'écran noir. */
			o += (1. - k) * smoothstep(px * 1.6, 0., abs(u.y - .43)) * smoothstep(0., .25, k * 3. + .02 - abs(u.x - .5) * .6) * .8;
			/* Un grain d'un demi-ton : aucun dégradé ne fait d'escalier. */
			o += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 160.;
			gl_FragColor = vec4(o, 1.);
		}`));
	gl.linkProgram(p); gl.useProgram(p);
	gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
	gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
	gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(p, 'a'), 2, gl.FLOAT, false, 0, 0);
	const u = Object.fromEntries(['t', 'r', 'k', 'px', 'c'].map((n) => [n, gl.getUniformLocation(p, n)]));
	let ici = [.1, .1, .2], vers = ici, temps = 40, leve = 1;
	return {
		toile,
		teindre(couleur, net = false) { vers = CabVagues.lire(couleur); if (net) ici = vers; },
		lever(k) { leve = k; },
		vivre(dt, pas = 1) {
			const k = 1 - Math.exp(-dt * 4.5), fin = Math.min(devicePixelRatio, 1.5), l = Math.round(toile.clientWidth * fin), h = Math.round(toile.clientHeight * fin);
			temps += dt * pas;
			ici = ici.map((v, i) => (Math.abs(vers[i] - v) < .002 ? vers[i] : v + (vers[i] - v) * k));
			if (!l) return false;
			if (toile.width !== l || toile.height !== h) { toile.width = l; toile.height = h; gl.viewport(0, 0, l, h); }
			gl.uniform1f(u.t, temps); gl.uniform1f(u.r, l / h); gl.uniform1f(u.k, leve); gl.uniform1f(u.px, 1.5 / h); gl.uniform3fv(u.c, ici);
			gl.drawArrays(gl.TRIANGLES, 0, 3);
			return ici.some((v, i) => v !== vers[i]);
		},
	};
};
CabVagues.lire = (c) => (Array.isArray(c) ? c : [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255));
CabVagues.heure = (couleur, h) => {
	/* L'heure, la lumière qui s'y mêle, sa part, et ce qui reste de clarté ; entre deux heures, on glisse. */
	const TON = [[0, '#1a2670', .26, .84], [5, '#22347e', .2, .86], [8, '#ff9a62', .16, 1], [12, '#8fd0ff', .08, 1.06], [17, '#ffb45e', .1, 1], [20, '#e0407f', .16, .9], [24, '#1a2670', .26, .84]];
	const n = TON.findIndex(([de]) => de > h), [a, b] = [TON[n - 1] ?? TON.at(-2), TON[n] ?? TON.at(-1)], k = (h - a[0]) / (b[0] - a[0]), entre = (x, y) => x + (y - x) * k, la = CabVagues.lire(a[1]), lb = CabVagues.lire(b[1]), part = entre(a[2], b[2]), clair = entre(a[3], b[3]);
	return CabVagues.lire(couleur).map((v, i) => Math.min(1, (v + (entre(la[i], lb[i]) - v) * part) * clair));
};
