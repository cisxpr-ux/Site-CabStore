/*
 * La bulle de savon, en vrai volume : un petit calcul par point (WebGL), sans moteur 3D. const bulle = CabBulle(toile) ; bulle.peindre(l, h, m, tour)
 *   l, h   sa taille à l'écran, en px, marge comprise ; m : de 0, une sphère, à 1, un cadre arrondi de la taille d'une carte ; tour : comment son film a tourné
 * Le film est mince : sa couleur vient de son épaisseur et de l'angle où on le regarde, comme sur une vraie bulle ; le milieu reste transparent, le bord s'irise.
 * Sans WebGL : rend null, et heros.js s'en passe.
 */
window.CabBulle = (toile) => {
	const g = toile.getContext('webgl', { premultipliedAlpha: true, antialias: false });
	if (!g) return null;
	const SOMMET = 'attribute vec2 a; varying vec2 v; void main() { v = a; gl_Position = vec4(a, 0., 1.); }';
	const POINT = `precision highp float;
		varying vec2 v;
		uniform vec2 taille;
		uniform float m, tour;
		const float MARGE = 10.;
		/* L'arc-en-ciel d'un film mince, d'après son épaisseur. */
		vec3 film(float e) { return .66 + .34 * cos(6.2832 * (e * vec3(1., 1.18, 1.42) + vec3(.08, .5, .72))); }
		/* Le reflet d'une fenêtre : un carreau courbé sur la sphère. */
		float carreau(vec2 q, vec2 c, vec2 t, float flou) { vec2 d = abs(q - c) - t; return 1. - smoothstep(-flou, flou, max(d.x, d.y)); }
		void main() {
			vec2 p = v * taille * .5, b = taille * .5 - MARGE;
			float r = mix(min(b.x, b.y), 5., m);
			vec2 k = abs(p) - b + r;
			float d = length(max(k, 0.)) + min(max(k.x, k.y), 0.) - r;
			float dedans = 1. - smoothstep(-.7, .7, d);
			if (dedans <= 0.) { gl_FragColor = vec4(0.); return; }
			vec2 q = p / b;
			float z = sqrt(max(0., 1. - min(1., dot(q, q))));
			/* La peau coule et tourne : son épaisseur ondule sur la sphère. */
			vec3 n = vec3(q, z);
			float c = cos(tour), s = sin(tour);
			n.xz = mat2(c, -s, s, c) * n.xz;
			float e = .9 + .34 * n.y + .16 * sin(n.x * 4.2 + 2.6 * sin(n.y * 3.1 + tour)) + .1 * sin(n.z * 6. - n.y * 5.);
			float bord = pow(1. - z, 2.2);
			vec3 teinte = mix(film(e + .5 * z), vec3(1.), .12);
			float a = .05 + .1 * (1. - z) + .66 * bord;
			vec3 lumiere = teinte * a;
			/* Deux fenêtres : devant en haut à gauche, et la même, renversée, au fond de la bulle. */
			vec2 f = q / (.62 + .5 * z);
			float devant = carreau(f, vec2(-.52, .56), vec2(.17, .2), .05) * (1. - carreau(f, vec2(-.52, .56), vec2(.012, 1.), .012)) * (1. - carreau(f, vec2(-.52, .56), vec2(1., .012), .012));
			float fond = carreau(f, vec2(.6, -.6), vec2(.13, .1), .09) * .4;
			lumiere += vec3(1.) * (devant * .85 + fond);
			a = max(a, devant * .85 + fond);
			/* Devenue cadre : il ne reste que le film, en un trait qui suit le bord. */
			float trait = smoothstep(-3.6, -2.2, d);
			vec3 cadre = film(.6 + (q.x * .7 + q.y * .5) + tour * .3);
			lumiere = mix(lumiere, cadre * trait, m);
			a = mix(a, trait, m);
			gl_FragColor = vec4(lumiere, a) * dedans;
		}`;
	const poser = (genre, texte) => { const o = g.createShader(genre); g.shaderSource(o, texte); g.compileShader(o); return o; };
	const programme = g.createProgram();
	g.attachShader(programme, poser(g.VERTEX_SHADER, SOMMET));
	g.attachShader(programme, poser(g.FRAGMENT_SHADER, POINT));
	g.linkProgram(programme);
	if (!g.getProgramParameter(programme, g.LINK_STATUS)) return null;
	g.useProgram(programme);
	g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
	g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
	g.enableVertexAttribArray(0);
	g.bindAttribLocation(programme, 0, 'a');
	g.vertexAttribPointer(g.getAttribLocation(programme, 'a'), 2, g.FLOAT, false, 0, 0);
	const lieu = (nom) => g.getUniformLocation(programme, nom), taille = lieu('taille'), forme = lieu('m'), film = lieu('tour');
	return {
		peindre(l, h, m, tour) {
			g.viewport(0, 0, toile.width, toile.height);
			g.clearColor(0, 0, 0, 0);
			g.clear(g.COLOR_BUFFER_BIT);
			g.uniform2f(taille, l, h);
			g.uniform1f(forme, m);
			g.uniform1f(film, tour);
			g.drawArrays(g.TRIANGLES, 0, 3);
		},
	};
};
