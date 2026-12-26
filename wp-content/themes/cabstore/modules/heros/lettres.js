/*
 * Le décor du héros, écrit en lettres (Clément, 26/12/2026, 20 h 52 : « le fond, on le garde, mais on le transforme en ASCII », comme les vagues de Try).
 * Chaque case du décor devient une lettre, de la couleur du dessin à cet endroit : pleine là où la matière est dense, fine là où elle s'éparpille.
 *   const lettres = CabLettres(toile, devant) ;     devant : l'ordinateur, sa boîte et son image ; au repos, le décor passe derrière lui
 *   lettres.peindre(s, foyer)     s : l'avancée du défilement (0 à 1) ; foyer : { x, y }, le milieu de l'écran de l'ordinateur, en px du héros
 * Au repos, la même houle traverse tout le décor. Au défilement, il tourne autour de l'ordinateur et entre dans son écran ; en remontant, il en ressort.
 * Une lettre est un point : tout son chemin se calcule sur la carte graphique, la page ne donne que l'heure et s.
 * Elle ne bat que visible, à trente images par seconde. Mouvement réduit : une image, posée. Sans WebGL : rend null, et le décor peint reste (heros.css).
 */
window.CabLettres = (toile, devant) => {
	const g = toile.getContext('webgl', { premultipliedAlpha: true, antialias: false });
	if (!g) return null;
	/* De la plus légère à la plus pleine. */
	const RAMPE = [...'-:~+=cvsoxaCS3ABE8#%@M'], PAR_LIGNE = 8, GRAIN = 64;
	const SOMMET = `
		attribute vec2 place; attribute vec3 encre; attribute vec2 sort;
		uniform vec2 taille, foyer; uniform float t, s, naissance, ppp, corps;
		varying vec3 teinte; varying float rang, voile, penche;
		void main() {
			float hasard = sort.y, plein = sort.x;
			/* La houle : deux vagues lentes qui se croisent ; elle soulève les lettres et les remplit. */
			float houle = sin(place.x * .011 + place.y * .006 - t * .9) * .6 + sin(place.y * .014 - place.x * .005 + t * .62) * .4;
			vec2 p = place + vec2(cos(place.y * .012 + t * .5) * 3., houle * 5.);
			/* Le tourbillon : les plus proches partent d'abord, chacune à son heure. */
			vec2 v = p - foyer;
			float loin = length(v), depart = clamp(loin / length(taille), 0., 1.) * .34 + hasard * .14;
			float k = clamp((max(s * 3.4, 1. - naissance) - depart) / .5, 0., 1.);
			float chute = k * k * (3. - 2. * k), angle = chute * (2.6 + hasard * 1.3), c = cos(angle), n = sin(angle);
			float r = 1. - chute;
			p = foyer + mat2(c, n, -n, c) * v * vec2(r, r * mix(1., .42, sin(chute * 3.1416)));
			/* Le tourbillon est couché : il reste autour de l'ordinateur et laisse le titre libre. En tournant, une lettre passe devant ou derrière : plus grande, ou plus petite. */
			float relief = 1. + sin(angle + hasard * 6.28) * sin(chute * 3.1416) * .9;
			gl_Position = vec4(p.x / taille.x * 2. - 1., 1. - p.y / taille.y * 2., 0., 1.);
			gl_PointSize = corps * ppp * relief * mix(1., .35, smoothstep(.7, 1., chute));
			float saut = step(.93, fract(hasard * 71. + floor(t * .9 + hasard * 5.) * .381));
			rang = floor(clamp(plein * (.86 + .2 * houle), 0., .999) * ${RAMPE.length}.) + saut;
			rang = min(rang, ${RAMPE.length - 1}.);
			teinte = encre;
			voile = (1. - smoothstep(.86, 1., chute));
			penche = angle * .35 * step(.001, chute);
		}`;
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
	const u = Object.fromEntries(['taille', 'foyer', 't', 's', 'naissance', 'ppp', 'corps'].map((nom) => [nom, g.getUniformLocation(programme, nom)]));

	/* Les lettres, dessinées une fois. */
	const atlas = Object.assign(document.createElement('canvas'), { width: GRAIN * PAR_LIGNE, height: GRAIN * PAR_LIGNE }), a = atlas.getContext('2d');
	a.font = `800 ${GRAIN * .92}px ui-monospace, "SF Mono", Menlo, "DejaVu Sans Mono", monospace`;
	a.textAlign = 'center';
	a.textBaseline = 'middle';
	RAMPE.forEach((lettre, n) => a.fillText(lettre, (n % PAR_LIGNE + .5) * GRAIN, (Math.floor(n / PAR_LIGNE) + .53) * GRAIN));
	/* Un trait épais : le blanc du papier passe moins, les couleurs restent celles du dessin. */
	a.lineWidth = GRAIN * .07;
	RAMPE.forEach((lettre, n) => a.strokeText(lettre, (n % PAR_LIGNE + .5) * GRAIN, (Math.floor(n / PAR_LIGNE) + .53) * GRAIN));
	g.bindTexture(g.TEXTURE_2D, g.createTexture());
	g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, atlas);
	g.generateMipmap(g.TEXTURE_2D);
	g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);

	const calme = matchMedia('(prefers-reduced-motion: reduce)').matches, etroit = matchMedia('(max-width: 860px)');
	const tampon = g.createBuffer(), images = {};
	let nombre = 0, l = 0, h = 0, s = 0, foyer = { x: 0, y: 0 }, vue = false, boucle = 0, avant = 0, debut = 0;

	const ouvrir = (nom) => images[nom] ??= (async () => { const i = new Image(); i.src = toile.dataset[nom]; await i.decode(); return i; })();
	/* Le décor réduit à une case par lettre, puis relu : la distance au blanc dit combien de matière, la couleur reste celle du dessin, un peu plus franche. */
	async function lire() {
		const large = toile.clientWidth, haut = toile.clientHeight, petit = etroit.matches;
		const dessins = await Promise.all((petit ? ['haut'] : ['gauche', 'droite']).map(ouvrir));
		const ppp = Math.min(devicePixelRatio, 2), cl = petit ? 3.6 : 4.4, ch = petit ? 5.2 : 6.4;
		const colonnes = Math.ceil(large / cl), lignes = Math.ceil(haut / ch);
		const masque = Object.assign(document.createElement('canvas'), { width: colonnes, height: lignes }), m = masque.getContext('2d', { willReadFrequently: true });
		m.fillStyle = '#ffffff';
		m.fillRect(0, 0, colonnes, lignes);
		m.imageSmoothingQuality = 'high';
		m.scale(colonnes / large, lignes / haut);
		if (petit) m.drawImage(dessins[0], 0, 0, large, large * dessins[0].naturalHeight / dessins[0].naturalWidth);
		else dessins.forEach((d, n) => { const y = haut * .84, x = y * d.naturalWidth / d.naturalHeight; m.drawImage(d, n ? large - x : 0, 0, x, y); });
		/* La clarté autour de chaque case (le même dessin, flou) : une case plus sombre que ses voisines prend une lettre plus pleine, et les cubes gardent leurs faces, les bulles leur bord. */
		const flou = Object.assign(document.createElement('canvas'), { width: Math.ceil(colonnes / 12), height: Math.ceil(lignes / 9) }), f = flou.getContext('2d');
		f.imageSmoothingQuality = 'high';
		f.drawImage(masque, 0, 0, flou.width, flou.height);
		const lire = (c) => c.getImageData(0, 0, colonnes, lignes).data, px = lire(m), points = [];
		m.setTransform(1, 0, 0, 1, 0, 0);
		m.drawImage(flou, 0, 0, colonnes, lignes);
		const autour = lire(m), clarte = (d, k) => (d[k] * .3 + d[k + 1] * .59 + d[k + 2] * .11) / 255;
		const ordinateur = devant.querySelector('img');
		await ordinateur.decode();
		m.clearRect(0, 0, colonnes, lignes);
		m.scale(colonnes / large, lignes / haut);
		m.drawImage(ordinateur, devant.offsetLeft - devant.offsetWidth / 2, devant.offsetTop - devant.offsetHeight / 2, devant.offsetWidth, devant.offsetHeight);
		const cache = lire(m);
		for (let k = 0; k < colonnes * lignes; k++) {
			const c = [px[k * 4], px[k * 4 + 1], px[k * 4 + 2]], matiere = (255 - Math.min(...c)) / 255;
			if (matiere < .07 || cache[k * 4 + 3] > 60) continue;
			const hasard = (Math.imul(k ^ 0x9e3779b9, 0x85ebca6b) >>> 0) / 4294967296;
			/* La couleur est celle du dessin ; une poussière claire perd le blanc du papier et devient une petite lettre franche. */
			const vif = Math.min(2, Math.max(1.34, .74 / matiere));
			const dense = Math.min(1, matiere / .6), relief = clarte(autour, k * 4) - clarte(px, k * 4);
			points.push((k % colonnes + .5) * cl, (Math.floor(k / colonnes) + .5) * ch, ...c.map((v) => Math.max(0, 255 - (255 - v) * vif) / 255), Math.min(1, Math.max(.04, dense * (.9 + relief * 2))), hasard);
		}
		l = large; h = haut;
		toile.width = Math.round(l * ppp); toile.height = Math.round(h * ppp);
		g.viewport(0, 0, toile.width, toile.height);
		g.bindBuffer(g.ARRAY_BUFFER, tampon);
		g.bufferData(g.ARRAY_BUFFER, new Float32Array(points), g.STATIC_DRAW);
		[['place', 2, 0], ['encre', 3, 8], ['sort', 2, 20]].forEach(([nom, n, ou]) => { const lieu = g.getAttribLocation(programme, nom); g.enableVertexAttribArray(lieu); g.vertexAttribPointer(lieu, n, g.FLOAT, false, 28, ou); });
		nombre = points.length / 7;
		g.uniform2f(u.taille, l, h);
		g.uniform1f(u.ppp, ppp);
		g.uniform1f(u.corps, ch * 1.36);
		debut ||= performance.now();
		dessiner(performance.now());
		reveiller();
	}
	function dessiner(maintenant) {
		if (!nombre) return;
		const age = (maintenant - debut) / 1000;
		g.uniform2f(u.foyer, foyer.x, foyer.y);
		g.uniform1f(u.t, calme ? 2.4 : age);
		g.uniform1f(u.s, s);
		/* À l'arrivée, le décor sort de l'écran et prend sa place. */
		g.uniform1f(u.naissance, calme ? 1 : 1 - (1 - Math.min(1, age / 2.2)) ** 3);
		g.clear(g.COLOR_BUFFER_BIT);
		g.drawArrays(g.POINTS, 0, nombre);
	}
	function battre(maintenant) {
		boucle = 0;
		if (maintenant - avant > 31) { avant = maintenant; dessiner(maintenant); }
		reveiller();
	}
	/* Tout entré dans l'écran, il n'y a plus rien à dessiner. */
	function reveiller() { if (!boucle && vue && !calme && !document.hidden && s < .3) boucle = requestAnimationFrame(battre); }
	new ResizeObserver(() => { if (toile.clientWidth !== l || toile.clientHeight !== h) lire().catch(() => {}); }).observe(toile);
	new IntersectionObserver(([e]) => { vue = e.isIntersecting; reveiller(); }).observe(toile);
	document.addEventListener('visibilitychange', reveiller);
	return { peindre(avancee, ou) { s = avancee; foyer = ou; dessiner(performance.now()); reveiller(); } };
};
