/*
 * Le décor du héros, écrit en lettres (Clément, 26/12/2026, 20 h 52 : « le fond, on le garde, mais on le transforme en ASCII », comme les vagues de Try).
 * Chaque case du décor devient une lettre, de la couleur du dessin à cet endroit : pleine là où la matière est dense, fine là où elle s'éparpille.
 *   const lettres = CabLettres(toile, devant, former)     devant : l'ordinateur, sa boîte et son image, que le décor ne touche jamais ; former(lettres) reçoit celles qui feront la bulle
 *   lettres.peindre(k, foyer, rayon)                      k : de 0, le décor, à 1, la bulle ; foyer : { x, y }, son milieu dans l'écran, en px du héros
 * Au repos, la même houle traverse tout le décor. Puis il tourne, entre dans l'écran de l'ordinateur, et ses plus belles lettres y dessinent une sphère : bulle.js la prend là, exactement.
 * Tout le chemin d'une lettre se calcule sur la carte graphique. Rien ne bat que visible, à trente images par seconde. Mouvement réduit : une image, posée. Sans WebGL : null, le décor peint reste.
 */
window.CabLettres = (toile, devant, former) => {
	const SPHERE = 1900;
	const l = CabGlyphes(toile, `
		attribute vec2 place; attribute vec3 encre; attribute vec2 sort; attribute vec4 boule;
		uniform vec2 taille, foyer; uniform float t, s, rayon, naissance, ppp, corps, lettre;
		void main() {
			float hasard = sort.y, plein = sort.x;
			/* La houle : deux vagues lentes qui se croisent ; elle soulève les lettres et les remplit. */
			float houle = sin(place.x * .011 + place.y * .006 - t * .9) * .6 + sin(place.y * .014 - place.x * .005 + t * .62) * .4;
			vec2 p = place + vec2(cos(place.y * .012 + t * .5) * 3., houle * 5.);
			/* Où elle va : sa place sur la sphère, au milieu de l'écran. */
			vec2 but = foyer + vec2(boule.x, -boule.y) * rayon, v = p - but;
			/* Le tourbillon : les plus proches partent d'abord, chacune à son heure. */
			float depart = clamp(length(v) / length(taille), 0., 1.) * .34 + hasard * .14;
			float k = clamp((max(s, 1. - naissance) - depart) / .52, 0., 1.);
			float chute = k * k * (3. - 2. * k), vol = sin(chute * 3.1416), angle = chute * 6.2832, c = cos(angle), n = sin(angle), r = 1. - chute;
			/* Il est couché : il reste autour de l'ordinateur et laisse le titre libre. En tournant, une lettre passe devant ou derrière : plus grande, ou plus petite. */
			p = but + mat2(c, n, -n, c) * v * vec2(r, r * mix(1., .26, vol));
			gl_Position = vec4(p.x / taille.x * 2. - 1., 1. - p.y / taille.y * 2., 0., 1.);
			float fin = smoothstep(.55, 1., chute), cote = length(boule.xy);
			gl_PointSize = ppp * mix(corps * (1. + sin(angle + hasard * 6.28) * vol * .9), lettre * (.72 + .4 * boule.z), fin);
			float saut = step(.93, fract(hasard * 71. + floor(t * .9 + hasard * 5.) * .381));
			rang = min(floor(clamp(plein * mix(.86 + .2 * houle, 1., fin), 0., .999) * RAMPE) + saut, RAMPE - 1.);
			teinte = encre;
			/* Celles de la sphère restent, à l'éclat qu'aura la bulle ; les autres se fondent en elle. */
			voile = mix(1., boule.w * mix(.22, 1., smoothstep(.4, .85, cote)) * (boule.z < 0. ? .45 : 1.), smoothstep(.7, 1., chute));
			penche = vol * angle * .35;
		}`, ['taille', 'foyer', 't', 's', 'rayon', 'naissance', 'ppp', 'corps', 'lettre'], [['place', 2], ['encre', 3], ['sort', 2], ['boule', 4]]);
	if (!l) return null;
	const { g, u } = l, calme = matchMedia('(prefers-reduced-motion: reduce)').matches, etroit = matchMedia('(max-width: 860px)'), images = {};
	let pret = false, large = 0, haut = 0, s = 0, foyer = { x: 0, y: 0 }, rayon = 0, vue = false, boucle = 0, avant = 0, debut = 0;

	const ouvrir = (nom) => images[nom] ??= (async () => { const i = new Image(); i.src = toile.dataset[nom]; await i.decode(); return i; })();
	/* Le décor réduit à une case par lettre, puis relu : la distance au blanc dit combien de matière. */
	async function lire() {
		[large, haut] = [toile.clientWidth, toile.clientHeight];
		const petit = etroit.matches, dessins = await Promise.all((petit ? ['haut'] : ['gauche', 'droite']).map(ouvrir)), ordinateur = devant.querySelector('img');
		await ordinateur.decode();
		const ppp = Math.min(devicePixelRatio, 2), cl = petit ? 3.6 : 4.4, ch = petit ? 5.2 : 6.4, colonnes = Math.ceil(large / cl), lignes = Math.ceil(haut / ch);
		const masque = Object.assign(document.createElement('canvas'), { width: colonnes, height: lignes }), m = masque.getContext('2d', { willReadFrequently: true });
		const prendre = () => m.getImageData(0, 0, colonnes, lignes).data;
		m.imageSmoothingQuality = 'high';
		/* L'ordinateur et son air : aucune lettre là. */
		const AIR = 20, [x0, y0] = [devant.offsetLeft - devant.offsetWidth / 2, devant.offsetTop - devant.offsetHeight / 2];
		m.setTransform(colonnes / large, 0, 0, lignes / haut, 0, 0);
		for (let a = 0; a < 16; a += 1) m.drawImage(ordinateur, x0 + Math.cos(a * Math.PI / 8) * AIR, y0 + Math.sin(a * Math.PI / 8) * AIR, devant.offsetWidth, devant.offsetHeight);
		const cache = prendre();
		m.fillStyle = '#ffffff';
		m.fillRect(0, 0, large, haut);
		if (petit) m.drawImage(dessins[0], 0, 0, large, large * dessins[0].naturalHeight / dessins[0].naturalWidth);
		else dessins.forEach((d, n) => { const y = haut * .84, x = y * d.naturalWidth / d.naturalHeight; m.drawImage(d, n ? large - x : 0, 0, x, y); });
		const px = prendre();
		/* La clarté autour de chaque case (le même dessin, flou) : une case plus sombre que ses voisines prend une lettre plus pleine, et les cubes gardent leurs faces, les bulles leur bord. */
		const flou = Object.assign(document.createElement('canvas'), { width: Math.ceil(colonnes / 12), height: Math.ceil(lignes / 9) }), f = flou.getContext('2d');
		f.imageSmoothingQuality = 'high';
		f.drawImage(masque, 0, 0, flou.width, flou.height);
		m.setTransform(1, 0, 0, 1, 0, 0);
		m.drawImage(flou, 0, 0, colonnes, lignes);
		const autour = prendre(), clarte = (d, k) => (d[k] * .3 + d[k + 1] * .59 + d[k + 2] * .11) / 255, lettres = [];
		for (let k = 0; k < colonnes * lignes; k++) {
			const c = [px[k * 4], px[k * 4 + 1], px[k * 4 + 2]], matiere = (255 - Math.min(...c)) / 255;
			if (matiere < .07 || cache[k * 4 + 3] > 20) continue;
			const hasard = (Math.imul(k ^ 0x9e3779b9, 0x85ebca6b) >>> 0) / 4294967296;
			/* La couleur est celle du dessin ; une poussière claire perd le blanc du papier et devient une petite lettre franche. */
			const vif = Math.min(2, Math.max(1.34, .74 / matiere)), dense = Math.min(1, matiere / .6), relief = clarte(autour, k * 4) - clarte(px, k * 4);
			lettres.push({ place: [(k % colonnes + .5) * cl, (Math.floor(k / colonnes) + .5) * ch], encre: c.map((v) => Math.max(0, 255 - (255 - v) * vif) / 255), plein: Math.min(1, Math.max(.04, dense * (.9 + relief * 2))), hasard });
		}
		/* La sphère : des lettres pleines, prises partout. Le haut du décor fait le haut de la bulle, sa gauche la gauche : les coulées de couleur restent des coulées. */
		const pleines = lettres.filter((e) => e.plein > .5).sort((a, b) => a.hasard - b.hasard).slice(0, SPHERE), BANDE = 48;
		const points = pleines.map((_, n) => { const y = 1 - 2 * (n + .5) / pleines.length, r = Math.sqrt(1 - y * y), a = n * 2.399963; return [Math.cos(a) * r, y, Math.sin(a) * r]; });
		const bandes = Array.from({ length: Math.ceil(points.length / BANDE) }, (_, n) => points.slice(n * BANDE, (n + 1) * BANDE).sort((a, b) => a[0] - b[0]));
		const placer = (qui, reste) => {
			const rangs = [...qui].sort((a, b) => a.place[1] - b.place[1]), part = rangs.length / points.length;
			bandes.forEach((b, n) => { const la = rangs.slice(Math.round(n * BANDE * part), Math.round((n * BANDE + b.length) * part)).sort((u, v) => u.place[0] - v.place[0]); la.forEach((e, k) => { e.boule = [...b[Math.min(b.length - 1, Math.floor(k / la.length * b.length))], reste]; }); });
		};
		placer(lettres, 0);
		placer(pleines, 1);
		former(pleines.flatMap((e) => [...e.boule.slice(0, 3), ...e.encre, Math.min(.999, e.plein), e.hasard]));
		toile.width = Math.round(large * ppp); toile.height = Math.round(haut * ppp);
		l.charger(lettres.flatMap((e) => [...e.place, ...e.encre, e.plein, e.hasard, ...e.boule]));
		g.uniform2f(u.taille, large, haut);
		g.uniform1f(u.ppp, ppp);
		g.uniform1f(u.corps, ch * 1.36);
		g.uniform1f(u.lettre, CabBulle.LETTRE);
		pret = true;
		debut ||= performance.now();
		dessiner(performance.now());
		reveiller();
	}
	function dessiner(maintenant) {
		if (!pret) return;
		const age = (maintenant - debut) / 1000;
		g.uniform2f(u.foyer, foyer.x, foyer.y);
		g.uniform1f(u.rayon, rayon);
		g.uniform1f(u.t, calme ? 2.4 : age);
		g.uniform1f(u.s, s);
		/* À l'arrivée, le décor sort de l'écran et prend sa place. */
		g.uniform1f(u.naissance, calme ? 1 : 1 - (1 - Math.min(1, age / 2.6)) ** 3);
		l.dessiner();
	}
	function battre(maintenant) {
		boucle = 0;
		if (maintenant - avant > 31) { avant = maintenant; dessiner(maintenant); }
		reveiller();
	}
	/* Devenu la bulle, le décor n'a plus rien à dessiner. */
	function reveiller() { if (!boucle && vue && !calme && !document.hidden && s < 1) boucle = requestAnimationFrame(battre); }
	new ResizeObserver(() => { if (toile.clientWidth !== large || toile.clientHeight !== haut) lire().catch(() => {}); }).observe(toile);
	new IntersectionObserver(([e]) => { vue = e.isIntersecting; reveiller(); }).observe(toile);
	document.addEventListener('visibilitychange', reveiller);
	return { peindre(k, ou, r) { s = k; foyer = ou; rayon = r; toile.style.visibility = k < 1 ? '' : 'hidden'; if (k < 1) dessiner(performance.now()); reveiller(); } };
};
