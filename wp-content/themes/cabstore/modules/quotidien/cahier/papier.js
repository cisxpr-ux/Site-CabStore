/*
 * Les matières des Études : le papier, l'hologramme, leur ombre, la table. Toutes prennent le jour de la fenêtre au même endroit que la photo : on ne voit pas où elle finit et où la 3D commence.
 *   const m = CabPapier(jour)           jour : la texture du soleil sur la table (jour-etudes.webp) ; le monde : l'unité de l'ordinateur, y vers le haut, la photo est le sol, de 9,45 sur 6,3, son milieu à l'origine
 *   m.commun                            ce qui vaut pour tout : soir (0 : plein jour, 1 : la pièce s'assombrit, l'écran éclaire), ecran (d'où vient sa lumière), temps
 *   m.objet(pliage, reglages)           une feuille à plier, prête à poser dans une scène ; reglages : { recto, verso, feuille, encre, place, tourne } ; .suivre() après chaque p.plier()
 *   m.fantome(pliage)                   la même, en lumière ; .u : trace (les plis), plein (les faces), balai, dessus (en dessous, elle n'est plus là), force
 *   m.faisceau() ; m.rond(rayon)        ce qui la projette
 *                                       fantome, faisceau et rond prennent aussi { encre, haut, fin } : encre : 1 sur un fond clair, la lumière porte alors sa nuit avec elle ; haut : où est le ciel ; fin : combien l'objet est plus petit qu'un origami (la planète des Jeux s'en sert)
 *   m.table(photo)                      la table entière, plus sombre au-delà de la photo
 * Les couleurs passent telles quelles, comme dans la page : à plat, la feuille est exactement celle de la photo.
 */
window.CabPapier = (jour) => {
	const L = 9.45, H = 6.3, commun = { jour: { value: jour }, soir: { value: 0 }, ecran: { value: new THREE.Vector3(1.95, 1.2, -1) }, lueur: { value: 0 }, temps: { value: 0 } };
	/* trois.js n'exporte pas ces classes : on les prend à ce qui en hérite. */
	const Geometrie = Object.getPrototypeOf(THREE.BoxGeometry), Nombres = Object.getPrototypeOf(new THREE.PlaneGeometry().attributes.position.constructor);
	/* Le soleil vient d'en haut à droite : ce qui vole prend le jour d'un peu plus loin, et son ombre part de l'autre côté. */
	const JOUR = `uniform sampler2D jour; uniform float soir, lueur, temps; uniform vec3 ecran; const vec3 SOLEIL = vec3(.42, 1., -.72);
		vec2 sol(vec3 m) { return vec2(m.x, -m.z) - SOLEIL.xy * vec2(m.y) * vec2(1., 0.) - vec2(0., .72) * m.y; }
		float clarte(vec2 t) { vec2 u = t / vec2(${L}, ${H}) + .5; float dehors = max(abs(u.x - .5), abs(u.y - .5)); return texture2D(jour, u).r * (1. - smoothstep(.485, .5, dehors)); }
		float hasard(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
		vec3 nuit(vec3 c) { return mix(c, c * vec3(.4, .43, .56), soir); }`;
	const faire = (cle, sommet, point, propres, options) => {
		const m = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false, ...options }), u = { ...commun, ...propres };
		m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = JOUR + sommet; s.fragmentShader = JOUR + point; };
		m.customProgramCacheKey = () => `etudes-${cle}`;
		m.u = propres;
		return m;
	};
	const SOMMET = `attribute vec2 papier; attribute vec4 bords, bords2; varying vec2 vPapier; varying vec4 vBords, vBords2; varying vec3 vMonde, vSens;
		void main() { vPapier = papier; vBords = bords; vBords2 = bords2; vMonde = (modelMatrix * vec4(position, 1.)).xyz; vSens = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * vec4(vMonde, 1.); }`;
	const BORD = 'float bord() { vec4 m = min(vBords, vBords2); vec2 n = min(m.xy, m.zw); return min(n.x, n.y); }';

	const PAPIER = `varying vec2 vPapier; varying vec4 vBords, vBords2; varying vec3 vMonde, vSens; uniform sampler2D feuille, encre; uniform vec3 recto, verso; uniform vec4 place; uniform vec2 centre; uniform float imprime, use, seuil; ${BORD}
		void main() {
			vec2 uv = vec2(dot(vPapier, place.xy), dot(vPapier, place.zw)) + centre;
			vec3 sens = normalize(vSens), teinte = recto; vec4 trait = vec4(0.);
			if (imprime > .5) { vec4 f = texture2D(feuille, uv); if (f.a < .5) discard; teinte = f.rgb; trait = texture2D(encre, uv); }
			/* Le dos : le quadrillage en transparence, l'encre à peine ; ou l'autre couleur du papier. */
			if (!gl_FrontFacing) { teinte = imprime > .5 ? mix(teinte, vec3(.93, .915, .875), .6) * .96 : verso; trait.a *= .13; sens = -sens; }
			teinte *= mix(vec3(1.), trait.rgb, trait.a);
			/* Le grain des fibres, et l'usure des plis : une ligne nette, claire d'un côté. */
			float d = bord(), px = max(fwidth(d), 1e-5), pli = 1. - smoothstep(.004, .004 + px * 1.4, d), creux = 1. - smoothstep(0., .05, d);
			teinte *= 1. + use * ((hasard(floor(vPapier * 210.)) - .5) * .035 - creux * .05);
			teinte = mix(teinte, mix(teinte, vec3(1.), .3), pli * use * .38);
			float face = dot(sens, SOLEIL) / length(SOLEIL) , f = face * 1.31;
			/* Le ciel de la pièce éclaire aussi ce qui est debout, et plus ce qui nous regarde : chaque facette a son ton. */
			teinte *= .74 + .26 * min(max(f, 0.), 1.06) + .1 * sens.z * (1. - sens.y) - .07 * max(0., -sens.x) + .1 * min(f, 0.);
			teinte *= mix(1., mix(.8, 1., smoothstep(0., .22, vMonde.y)), use);
			vec3 c = mix(nuit(teinte), teinte, .5) * mix(vec3(.5, .53, .56), vec3(1., .985, .94), clarte(sol(vMonde)));
			vec3 vers = ecran - vMonde; float loin = dot(vers, vers);
			c += teinte * vec3(.42, .55, .9) * lueur * (.25 + .75 * max(0., dot(sens, normalize(vers)))) / (1. + loin * .55);
			/* La matière monte dans la lumière : au-dessus de cette ligne, ce n'est encore qu'un hologramme. */
			float reste = seuil - vMonde.y; if (reste < 0.) discard;
			gl_FragColor = vec4(c + vec3(.5, .8, 1.) * (1. - smoothstep(0., .035, reste)), 1.);
		}`;
	/* L'ombre : la même forme, aplatie sur la table, en quelques passes un peu décalées qui s'adoucissent avec la hauteur. Chaque passe est à une profondeur à elle : elle ne se noircit jamais deux fois. */
	const PASSES = 8, ombres = Array.from({ length: PASSES }, (_, i) => {
		const a = i * 2.4, r = Math.sqrt((i + .5) / PASSES);
		return faire(`ombre-${i}`, `varying vec2 vSol; void main() { vec3 m = (modelMatrix * vec4(position, 1.)).xyz; vSol = sol(m) + vec2(${(Math.cos(a) * r).toFixed(3)}, ${(Math.sin(a) * r).toFixed(3)}) * (.016 + max(0., m.y) * .075); gl_Position = projectionMatrix * viewMatrix * vec4(vSol.x, 0., -vSol.y, 1.); gl_Position.z = ${(.995 - i * .001).toFixed(4)} * gl_Position.w; }`,
			'varying vec2 vSol; void main() { gl_FragColor = vec4(.02, .05, .035, mix(.045, .125, clarte(vSol)) * (1. - .35 * soir)); }', {}, { transparent: true, depthFunc: 2 });
	});

	const HOLO = `varying vec2 vPapier; varying vec4 vBords, vBords2; varying vec3 vMonde, vSens; uniform sampler2D plis; uniform float trace, plein, balai, etendue, dessus, force, encre, fin, suit; uniform vec3 haut; uniform vec2 hauteurs; ${BORD}
		void main() {
			/* Trois temps : les plis se tracent d'un coin à l'autre, les faces se remplissent, un balayage passe. */
			float y = dot(vMonde, haut); if (y < dessus) discard;
			vec3 vue = normalize(cameraPosition - vMonde), sens = normalize(vSens); float front = (vPapier.x * .8 + vPapier.y) / (etendue * 1.8) * .5 + .5;
			/* suit : seulement les bords du papier tel qu'il est à cet instant, jamais les plis à venir. Un pli paraît quand il se fait (Clément, 28/12/2026, 3 h 42 : « qu'il suive vraiment tous les traits de la construction »). */
			float ligne = texture2D(plis, vPapier / etendue * .5 + .5).r * (1. - suit), d = bord(), px = fwidth(d), arete = 1. - smoothstep(px * mix(.35, .6, suit), px * mix(1.35, 1.75, suit), d);
			float vu = smoothstep(0., .02, trace * 1.04 - front), pointe = vu * (1. - smoothstep(0., .1, trace * 1.04 - front)) * step(trace, .999), rempli = smoothstep(0., .12, plein * 1.15 - front);
			float h = clamp((y - hauteurs.x) / (hauteurs.y - hauteurs.x), 0., 1.), onde = 1. - smoothstep(0., .07, abs(h - balai)), rayure = .82 + .18 * sin((y - hauteurs.x) * 150. * fin - temps * 5.);
			float rase = 1. - abs(dot(vue, sens)), jour2 = encre > .5 ? .45 + .55 * pow(abs(dot(sens, normalize(vue + haut * .5))), 2.) : .5 + .5 * dot(gl_FrontFacing ? sens : -sens, normalize(vec3(.5, .8, .5)));
			vec3 froid = mix(vec3(.22, .62, 1.), vec3(.66, .42, 1.), smoothstep(0., 1., h * .75 + jour2 * .35));
			vec3 c = froid * rempli * (.10 + .30 * jour2 * jour2 + .28 * rase * rase) * rayure;
			c += mix(froid, vec3(.8, .95, 1.), .55) * vu * (ligne * mix(.95, .2, plein) + arete * mix(.62 * plein, 1.15, suit)) + vec3(.9, 1., 1.) * pointe * (ligne * 1.2 + .12) + froid * onde * rempli * .55;
			float a = rempli * (.24 + .1 * rase) + .3 * vu * ligne + .55 * vu * arete * suit;
			/* Sur le papier clair : un corps de nuit derrière la lumière, et le trait, avant lui, à l'encre bleue. */
			if (encre > .5) { float t = vu * min(1., ligne * mix(1., .3, plein) + arete * .8 * plein); c = c * rempli * 1.9 + vec3(.05, .02, .2) * rempli + (1. - rempli) * (vec3(.2, .16, .86) * t + vec3(.1, .45, .95) * pointe * (ligne + .12)); a = clamp(rempli * .9 + (1. - rempli) * (t + pointe * .3), 0., 1.); }
			gl_FragColor = vec4(c, a) * force * (.965 + .035 * sin(temps * 43.) * sin(temps * 17.));
		}`;

	/* Les plis de tout l'objet, tracés à plat : les bords pleins, les plis fins. */
	function dessinerPlis(p) {
		const e = Math.max(...p.plis.flat().slice(0).filter((x) => typeof x === 'number').map(Math.abs)) * 1.02, t = Object.assign(document.createElement('canvas'), { width: 1024, height: 1024 }), c = t.getContext('2d'), v = (x) => (x / e * .5 + .5) * 1024;
		c.fillStyle = '#000'; c.fillRect(0, 0, 1024, 1024); c.lineCap = 'round'; c.strokeStyle = '#fff';
		for (const [a, b, x, y, bord] of p.plis) { c.lineWidth = bord ? 7 : 4; c.globalAlpha = bord ? 1 : .8; c.beginPath(); c.moveTo(v(a), 1024 - v(b)); c.lineTo(v(x), 1024 - v(y)); c.stroke(); }
		const image = new THREE.CanvasTexture(t); image.anisotropy = 4;
		return { image, etendue: e };
	}
	function forme(p) {
		const g = new Geometrie();
		for (const [nom, d, n] of [['position', p.points, 3], ['normal', p.normales, 3], ['papier', p.papier, 2], ['bords', p.bords, 4], ['bords2', p.bords2, 4]]) g.setAttribute(nom, new Nombres(d, n));
		g.suivre = () => { for (const nom in g.attributes) g.attributes[nom].needsUpdate = true; g.setDrawRange(0, p.nombre); };
		g.suivre();
		return g;
	}
	const groupe = (g, matieres, ordre) => { const o = new THREE.Group(); matieres.forEach((m, i) => { const x = new THREE.Mesh(g, m); x.frustumCulled = false; x.renderOrder = ordre + i; o.add(x); }); o.forme = g; o.suivre = g.suivre; return o; };
	const blanc = new THREE.Texture();
	return {
		commun, L, H, ombres,
		objet(p, { recto = '#fff', verso = '#fff', feuille, encre, place = [1, 0, 0, 1], centre = [0, 0], use = 1 } = {}) {
			const teinte = (c) => new THREE.Vector3(...[1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255)), v4 = { x: place[0], y: place[1], z: place[2], w: place[3] };
			const m = faire('papier', SOMMET, PAPIER, { recto: { value: teinte(recto) }, verso: { value: teinte(verso) }, feuille: { value: feuille ?? blanc }, encre: { value: encre ?? blanc }, imprime: { value: feuille ? 1 : 0 }, place: { value: v4 }, centre: { value: new THREE.Vector2(...centre) }, use: { value: use }, seuil: { value: 99 } });
			const o = groupe(forme(p), [...ombres, m], 1);
			o.matiere = m; return o;
		},
		fantome(p, { encre = 0, haut = new THREE.Vector3(0, 1, 0), fin = 1, suit = 0 } = {}) {
			const { image, etendue } = dessinerPlis(p), u = { encre: { value: encre }, haut: { value: haut }, fin: { value: fin }, suit: { value: suit }, plis: { value: image }, etendue: { value: etendue }, trace: { value: 0 }, plein: { value: 0 }, balai: { value: -1 }, dessus: { value: -99 }, force: { value: 1 }, hauteurs: { value: new THREE.Vector2(0, 1) } };
			const o = groupe(forme(p), [faire('holo', SOMMET, HOLO, u, { transparent: true, premultipliedAlpha: true, depthWrite: false })], 40);
			o.u = u; o.jeter = () => { image.dispose(); o.forme.dispose(); }; return o;
		},
		/* Le faisceau : une nappe très fine, de la source au trait qu'elle écrit ; et le rond qu'elle pose sur la table. */
		faisceau({ encre = 0 } = {}) {
			const g = new Geometrie(), points = new Float32Array(9), u = { force: { value: 0 }, encre: { value: encre } };
			g.setAttribute('position', new Nombres(points, 3)); g.setAttribute('papier', new Nombres(new Float32Array([0, .5, 1, 0, 1, 1]), 2));
			const o = new THREE.Mesh(g, faire('faisceau', 'attribute vec2 papier; varying vec2 vPapier; void main() { vPapier = papier; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }', `varying vec2 vPapier; uniform float force, encre;
				void main() { float v = (vPapier.y - .5) / max(vPapier.x, .001) + .5, rai = .45 + .55 * pow(.5 + .5 * sin(v * 60. + temps * 2.), 6.), bord = 1. - smoothstep(.0, .03, min(v, 1. - v)); float l = (rai * .13 + bord * .2) * mix(1., .35, vPapier.x) * force; gl_FragColor = mix(vec4(vec3(.36, .66, 1.) * l, 0.), vec4(vec3(.24, .2, .95), 1.) * min(1., l * 2.2), encre); }`, u, { transparent: true, premultipliedAlpha: true, depthWrite: false }));
			o.frustumCulled = false; o.renderOrder = 39; o.u = u;
			o.viser = (s, a, b) => { points.set([...s, ...a, ...b]); g.attributes.position.needsUpdate = true; };
			return o;
		},
		rond(rayon, { encre = 0 } = {}) {
			const g = new THREE.PlaneGeometry(2.4, 2.4), u = { force: { value: 0 }, encre: { value: encre } }; g.rotateX(-Math.PI / 2);
			const o = new THREE.Mesh(g, faire('rond', 'varying vec2 vPapier; void main() { vPapier = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', `varying vec2 vPapier; uniform float force, encre;
				void main() {
					float r = length(vPapier), a = atan(vPapier.y, vPapier.x), px = fwidth(r);
					float trait = 1. - smoothstep(px * .5, px * 1.6, abs(r - 1.)), cran = step(.86, r) * step(r, .95) * step(.93, cos(a * 48.)), arc = (1. - smoothstep(px, px * 2.2, abs(r - .78))) * step(0., sin(a * 1.5 + temps * .7));
					float halo = (1. - smoothstep(.2, 1., r)) * .16; float l = (trait * .75 + cran * .5 + arc * .55 + halo) * force * step(r, 1.03); gl_FragColor = mix(vec4(vec3(.36, .68, 1.) * l, 0.), vec4(vec3(.2, .24, .95), 1.) * min(1., l * 1.1), encre);
				}`, u, { transparent: true, premultipliedAlpha: true, depthWrite: false }));
			o.scale.setScalar(rayon); o.renderOrder = 38; o.u = u; return o;
		},
		table(photo) {
			const g = new THREE.PlaneGeometry(60, 40); g.rotateX(-Math.PI / 2);
			photo.wrapS = photo.wrapT = 1002;
			/* La photo entière est plus grande que ce que le panneau en montre : son cadre, dans le monde. */
			const m = faire('table', 'varying vec3 vMonde; void main() { vMonde = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vMonde, 1.); }', `varying vec3 vMonde; uniform sampler2D photo;
				void main() {
					vec2 t = vec2(vMonde.x, -vMonde.z) / vec2(${L}, ${H}) + .5, u = (vec2(205., 151.) + t * vec2(1160., 773.)) / vec2(1536., 1024.);
					vec2 loin = max(abs(u - .5) - .5, 0.) * vec2(1.5, 1.); float bord = max(abs(u.x - .5), abs(u.y - .5));
					vec3 c = texture2D(photo, u).rgb;
					c = mix(c, vec3(.035, .115, .06) * (.9 + .25 * c.g), smoothstep(.40, .5, bord));
					c *= 1. - .72 * smoothstep(0., 1.6, length(loin));
					c = nuit(c);
					vec3 vers = ecran - vMonde; float d2 = dot(vers, vers);
					c += (c + .02) * vec3(.5, .7, 1.2) * lueur * 1.5 / (1. + d2 * .7);
					gl_FragColor = vec4(c, 1.);
				}`, { photo: { value: photo } }, { depthWrite: false });
			const o = new THREE.Mesh(g, m); o.renderOrder = -10; o.frustumCulled = false; return o;
		},
	};
};
