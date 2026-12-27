/*
 * Les lettres dont le code est fait : la même planche pour SEA dans le héros (lettres.js) et pour son compagnon (modules/compagnon/bulle.js), une seule et même matière.
 *   const l = CabGlyphes(toile, sommet, uniformes, attributs)      null sans WebGL ; l.g : le contexte ; l.u : les uniformes par nom ; l.charger(données) : un point par lettre ; l.dessiner()
 *   sommet : le GLSL qui place une lettre. Il écrit teinte (sa couleur), rang (sa place dans RAMPE), voile (son opacité), penche (son angle), et peut appeler tourne(point, angle).
 */
/*
 * Le curseur, pour une matière qui s'en écarte : x, y, dans la boîte rendue par « ou », et k, sa force, de 0 à 1. Il se suit avec un peu de retard, comme dans l'eau. À appeler à chaque image : suivre().
 */
window.CabDoigt = (ou) => {
	const d = { x: -999, y: -999, k: 0, suivre() { if (!vise) return; const r = ou(), x = vise.x - r.left, y = vise.y - r.top; if (d.k < .02) { d.x = x; d.y = y; } d.x += (x - d.x) * .35; d.y += (y - d.y) * .35; d.k += ((vise.la ? 1 : 0) - d.k) * .16; } };
	let vise = null;
	if (matchMedia('(hover: hover)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
		addEventListener('pointermove', (e) => { vise = { x: e.clientX, y: e.clientY, la: true }; }, { passive: true });
		document.documentElement.addEventListener('pointerleave', () => { if (vise) vise.la = false; });
	}
	return d;
};

window.CabGlyphes = (toile, sommet, uniformes, attributs) => {
	const g = toile.getContext('webgl', { premultipliedAlpha: true, antialias: false });
	if (!g) return null;
	/* De la plus légère à la plus pleine. */
	const RAMPE = [...'-:~+=cvsoxaCS3ABE8#%@M'], PAR_LIGNE = 8, GRAIN = 64;
	const SOMMET = `
		varying vec3 teinte; varying float rang, voile, penche;
		const float RAMPE = ${RAMPE.length}.;
		/* Autour de l'axe debout. */
		vec3 tourne(vec3 b, float a) { float c = cos(a), n = sin(a); return vec3(c * b.x + n * b.z, b.y, c * b.z - n * b.x); }
		${sommet}`;
	const POINT = `
		precision mediump float;
		uniform sampler2D atlas; varying vec3 teinte; varying float rang, voile, penche;
		void main() {
			vec2 q = gl_PointCoord - .5; float c = cos(penche), n = sin(penche); q = mat2(c, -n, n, c) * q + .5;
			if (q.x < 0. || q.y < 0. || q.x > 1. || q.y > 1.) discard;
			float r = floor(rang + .5), a = texture2D(atlas, (vec2(mod(r, ${PAR_LIGNE}.), floor(r / ${PAR_LIGNE}.)) + q) / ${PAR_LIGNE}.).a * voile;
			gl_FragColor = vec4(teinte * a, a);
		}`;
	const poser = (genre, texte) => { const o = g.createShader(genre); g.shaderSource(o, texte); g.compileShader(o); return o; };
	const programme = g.createProgram();
	g.attachShader(programme, poser(g.VERTEX_SHADER, SOMMET));
	g.attachShader(programme, poser(g.FRAGMENT_SHADER, POINT));
	g.linkProgram(programme);
	if (!g.getProgramParameter(programme, g.LINK_STATUS)) return null;
	g.useProgram(programme);
	g.enable(g.BLEND);
	g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);

	/* La planche, dessinée une fois. Un trait épais : le blanc du papier passe moins, les couleurs restent celles du dessin. */
	const atlas = Object.assign(document.createElement('canvas'), { width: GRAIN * PAR_LIGNE, height: GRAIN * PAR_LIGNE }), a = atlas.getContext('2d');
	a.font = `800 ${GRAIN * .92}px ui-monospace, "SF Mono", Menlo, "DejaVu Sans Mono", monospace`;
	a.textAlign = 'center';
	a.textBaseline = 'middle';
	a.lineWidth = GRAIN * .07;
	RAMPE.forEach((lettre, n) => { const ou = [(n % PAR_LIGNE + .5) * GRAIN, (Math.floor(n / PAR_LIGNE) + .53) * GRAIN]; a.fillText(lettre, ...ou); a.strokeText(lettre, ...ou); });
	g.bindTexture(g.TEXTURE_2D, g.createTexture());
	g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, atlas);
	g.generateMipmap(g.TEXTURE_2D);
	g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);

	const tampon = g.createBuffer(), pas = attributs.reduce((t, [, n]) => t + n, 0);
	let nombre = 0;
	return {
		g,
		u: Object.fromEntries(uniformes.map((nom) => [nom, g.getUniformLocation(programme, nom)])),
		charger(donnees) {
			nombre = donnees.length / pas;
			g.viewport(0, 0, toile.width, toile.height);
			g.bindBuffer(g.ARRAY_BUFFER, tampon);
			g.bufferData(g.ARRAY_BUFFER, new Float32Array(donnees), g.STATIC_DRAW);
			let ou = 0;
			for (const [nom, n] of attributs) { const lieu = g.getAttribLocation(programme, nom); g.enableVertexAttribArray(lieu); g.vertexAttribPointer(lieu, n, g.FLOAT, false, pas * 4, ou * 4); ou += n; }
		},
		dessiner() { g.clear(g.COLOR_BUFFER_BIT); g.drawArrays(g.POINTS, 0, nombre); },
	};
};
