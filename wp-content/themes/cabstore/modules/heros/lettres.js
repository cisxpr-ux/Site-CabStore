/*
 * SEA, la matière du héros : le décor écrit en lettres (Clément, 26/12/2026, 20 h 52 : « on le transforme en ASCII »), qui bouge, entre dans l'ordinateur et emporte tout.
 * Chaque case du décor devient une lettre, de la couleur du dessin à cet endroit : pleine là où la matière est dense, fine là où elle s'éparpille.
 *   const lettres = CabLettres(toile, devant, scene)     devant : l'ordinateur, sa boîte et son image, que le décor ne touche jamais ; scene() rend { vitre, cases } : les coins de son écran et le milieu de chaque carte, en px du héros
 *   lettres.peindre(entre, boules, cadres, fin)          entre : de 0, le décor dans les angles, à 1, tout le fond de l'écran ;
 *                                                        boules : quatre nombres par petite sphère, x, y, rayon, et l'aimant, de 0, à plat dans l'écran, à 1, une sphère ;
 *                                                        cadres : quatre encore, demi-largeur, demi-hauteur, la part où elle est devenue le bord de sa carte, et son éclat ; fin : tout est posé, plus rien à dessiner
 * Le chemin (Clément, 27/12/2026, 1 h 04) : elle naît dans les angles, jamais en bulle ; elle remplit l'écran, chaque carte se devine derrière ; puis une matière aimantée se resserre autour de chacune, et repart en petites sphères.
 * Elle n'arrive qu'une fois la page chargée, ses polices et ses images là, et sa place mesurée (Clément, 28/12/2026, 21 h 02 : elle bégayait au chargement) ; une seule lecture à la fois. « lettres.nee » : une promesse, tenue quand elle a fini de naître ; ce qui est lourd l'attend.
 * Tout se calcule sur la carte graphique. Rien ne bat que visible, à trente images par seconde. Mouvement réduit : une image, posée. Sans WebGL : null, le décor peint reste.
 */
window.CabLettres = (toile, devant, scene) => {
	const etroit = matchMedia('(max-width: 860px)'), BOULES = 8;
	const l = CabGlyphes(toile, `
		attribute vec2 place, ecran, sort; attribute vec3 encre; attribute vec4 boule; attribute float qui;
		uniform vec2 taille; uniform vec3 doigt; uniform float t, entre, naissance, ppp, corps, grain, portee; uniform vec4 boules[${BOULES}], cadres[${BOULES}];
		float doux(float k) { return k * k * (3. - 2. * k); }
		vec2 vire(vec2 v, float a) { float c = cos(a), n = sin(a); return vec2(c * v.x - n * v.y, n * v.x + c * v.y); }
		void main() {
			float hasard = sort.y, plein = sort.x;
			vec4 b = boules[int(qui)], cadre = cadres[int(qui)];

			/* 1. Dans les angles. La houle : deux vagues lentes qui se croisent ; elle soulève les lettres et les remplit. Elle naît là, lettre après lettre. */
			float houle = sin(place.x * .011 + place.y * .006 - t * .9) * .6 + sin(place.y * .014 - place.x * .005 + t * .62) * .4;
			float ne = doux(clamp(naissance * 1.5 - hasard * .5, 0., 1.));
			vec2 p = place + vec2(cos(place.y * .012 + t * .5) * 3., houle * 5. - (1. - ne) * 18.);

			/* 2. Dans l'écran : chacune y a sa place, et y arrive par une courbe, les plus proches d'abord. */
			vec2 but = ecran + vec2(cos(ecran.y * .05 + t * 1.1), sin(ecran.x * .04 - t * 1.3)) * grain * .12, v = p - but;
			float part = clamp((entre - clamp(length(v) / length(taille), 0., 1.) * .5 - hasard * .12) / .42, 0., 1.), chute = doux(part), vol = sin(chute * 3.1416);
			p = but + vire(v, chute * 1.5) * (1. - chute);
			float maree = sin(ecran.x * .021 + ecran.y * .013 - t * 1.7) * .5 + .5;

			/* 3. L'aimant : autour de chaque carte la matière se resserre, les plus proches d'abord, en filaments, et se referme en petite sphère. */
			vec3 s = tourne(boule.xyz, t * .9 + qui * 1.7);
			vec2 la = b.xy + vec2(s.x, -s.y) * b.z, w = p - la;
			float prise = doux(clamp((b.w - min(length(ecran - b.xy) / portee, 1.) * .42 * step(b.w, .999) - hasard * .08) / .5, 0., 1.)), tire = sin(prise * 3.1416);
			p = la + vire(w, prise * 1.4) * (1. - prise) * (1. + tire * .25 * sin(atan(w.y, w.x) * 5. + t * 2.));

			/* 4. Sur sa place : chaque lettre file droit vers le bord de la carte. */
			vec2 bord = s.xy / max(.02, max(abs(s.x), abs(s.y)));
			p = mix(p, b.xy + vec2(bord.x, -bord.y) * cadre.xy, cadre.z);

			/* 5. Le curseur passe : juste sous sa pointe, un tout petit point s'ouvre, et se referme (Clément, 27/12/2026, 14 h 56 : pas un gros trou). doigt : où il est, et sa force. */
			vec2 fuit = p - doigt.xy; float pres = clamp(1. - length(fuit) / 14., 0., 1.);
			p += fuit / max(length(fuit), 1.) * pres * pres * (3. - 2. * pres) * 5. * doigt.z * (1. - cadre.z);

			gl_Position = vec4(p.x / taille.x * 2. - 1., 1. - p.y / taille.y * 2., 0., 1.);
			float cote = length(s.xy), rond = smoothstep(.55, 1., prise);
			gl_PointSize = ppp * mix(mix(corps * (1. + vol * .7 * sin(hasard * 6.28)), grain * (.92 + .22 * maree), smoothstep(.4, 1., chute)), grain * mix(.74 + .3 * s.z, .7, cadre.z), rond);
			float saut = step(.93, fract(hasard * 71. + floor(t * (.9 + chute * 1.6) + hasard * 5.) * .381));
			rang = min(floor(clamp(plein * mix(mix(.86 + .2 * houle, .7 + .4 * maree, chute), 1., rond), 0., .999) * RAMPE) + saut, RAMPE - 1.);
			teinte = encre;
			/* boule.w : 1, elle finit sur la sphère ; un demi, elle y fond ; 0, elle avait déjà fondu dans l'écran. Le milieu d'une sphère reste clair, pour voir ce qu'elle porte. */
			voile = ne * mix(1., step(.25, boule.w), smoothstep(.75, 1., chute));
			voile *= mix(1., step(.75, boule.w) * mix(mix(.2, 1., smoothstep(.4, .85, cote)) * (s.z < 0. ? .45 : 1.), 1., cadre.z), rond) * cadre.w;
			penche = vol * chute * .9 + tire * 1.2;
		}`, ['taille', 'doigt', 't', 'entre', 'naissance', 'ppp', 'corps', 'grain', 'portee', 'boules', 'cadres'], [['place', 2], ['ecran', 2], ['sort', 2], ['encre', 3], ['boule', 4], ['qui', 1]]);
	if (!l) return null;
	const { g, u } = l, calme = matchMedia('(prefers-reduced-motion: reduce)').matches, images = {};
	let pret = false, large = 0, haut = 0, entre = 0, boules = new Float32Array(4 * BOULES), cadres = new Float32Array(4 * BOULES).fill(1), fini = false, vue = false, boucle = 0, avant = 0, debut = 0;
	for (let i = 0; i < BOULES; i += 1) cadres[4 * i + 2] = 0;
	/* Chargée, puis une image de plus au calme : la première lettre ne partage pas son temps avec le reste. */
	const page = new Promise((oui) => { if (document.readyState === 'complete') oui(); else addEventListener('load', oui, { once: true }); }).then(() => document.fonts.ready).then(() => new Promise((oui) => { (window.requestIdleCallback ?? setTimeout)(oui, { timeout: 500 }); }));
	const NAITRE = 1.4;
	let nait, lecture = null;
	const nee = new Promise((oui) => { nait = oui; });
	const doigt = CabDoigt(() => toile.getBoundingClientRect());

	const ouvrir = (nom) => images[nom] ??= (async () => { const i = new Image(); i.src = toile.dataset[nom]; await i.decode(); return i; })();
	/* Des lettres vers des places, sans que leurs couleurs se mêlent : le haut va en haut, la gauche à gauche, et les coulées restent des coulées. */
	function ranger(qui, rangs, poser) {
		const tri = [...qui].sort((a, b) => a.y - b.y), n = rangs.length;
		rangs.forEach((rang, r) => tri.slice(Math.round(r / n * tri.length), Math.round((r + 1) / n * tri.length)).sort((a, b) => a.x - b.x).forEach((e, k, la) => poser(e, rang[Math.min(rang.length - 1, Math.floor((k + .5) / la.length * rang.length))])));
	}
	/* Le décor réduit à une case par lettre, puis relu : la distance au blanc dit combien de matière. */
	async function lire() {
		await page;
		[large, haut] = [toile.clientWidth, toile.clientHeight];
		const hauteur = devant.parentNode.clientHeight, petit = etroit.matches, dessins = await Promise.all((petit ? ['haut'] : ['gauche', 'droite']).map(ouvrir)), ordinateur = devant.querySelector('img');
		await ordinateur.decode();
		const ppp = Math.min(devicePixelRatio, 2), cl = petit ? 3.6 : 4.4, ch = petit ? 5.2 : 6.4, colonnes = Math.ceil(large / cl), lignes = Math.ceil(hauteur / ch);
		const masque = Object.assign(document.createElement('canvas'), { width: colonnes, height: lignes }), m = masque.getContext('2d', { willReadFrequently: true });
		const prendre = () => m.getImageData(0, 0, colonnes, lignes).data;
		m.imageSmoothingQuality = 'high';
		/* L'ordinateur et son air : aucune lettre là. */
		const AIR = 20, [x0, y0] = [devant.offsetLeft - devant.offsetWidth / 2, devant.offsetTop - devant.offsetHeight / 2];
		m.setTransform(colonnes / large, 0, 0, lignes / hauteur, 0, 0);
		for (let a = 0; a < 16; a += 1) m.drawImage(ordinateur, x0 + Math.cos(a * Math.PI / 8) * AIR, y0 + Math.sin(a * Math.PI / 8) * AIR, devant.offsetWidth, devant.offsetHeight);
		const cache = prendre();
		m.fillStyle = '#ffffff';
		m.fillRect(0, 0, large, hauteur);
		if (petit) m.drawImage(dessins[0], 0, 0, large, large * dessins[0].naturalHeight / dessins[0].naturalWidth);
		else dessins.forEach((d, n) => { const y = hauteur * .84, x = y * d.naturalWidth / d.naturalHeight; m.drawImage(d, n ? large - x : 0, 0, x, y); });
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
			lettres.push({ x: (k % colonnes + .5) * cl, y: (Math.floor(k / colonnes) + .5) * ch, encre: c.map((v) => Math.max(0, 255 - (255 - v) * vif) / 255), plein: Math.min(1, Math.max(.04, dense * (.9 + relief * 2))), hasard });
		}
		/* L'écran entier, en cases : une lettre chacune ; celles qui arrivent en trop s'y fondent. */
		const { vitre: [a, b, c, d], cases } = scene(), cote = petit ? 4.4 : 6.4, nc = Math.round((b.x - a.x) * .976 / cote), nl = Math.round((d.y - a.y) * .976 / (cote * 1.4)), melange = (p, q, k) => ({ x: p.x + (q.x - p.x) * k, y: p.y + (q.y - p.y) * k });
		const grille = Array.from({ length: nl }, (_, r) => Array.from({ length: nc }, (_, k) => { const x = .012 + (k + .5) / nc * .976, y = .012 + (r + .5) / nl * .976; return { ...melange(melange(a, b, x), melange(d, c, x), y), pris: false }; }));
		const SPHERE = petit ? 300 : 420, BANDE = 24, familles = cases.map(() => []);
		ranger(lettres, grille, (e, ou) => {
			e.ecran = ou;
			e.qui = cases.reduce((mieux, p, i) => (Math.hypot(p.x - ou.x, p.y - ou.y) < Math.hypot(cases[mieux].x - ou.x, cases[mieux].y - ou.y) ? i : mieux), 0);
			e.reste = ou.pris ? 0 : .5;
			ou.pris = true;
			familles[e.qui].push(e);
		});
		/* Autour de chaque carte, une sphère : ses lettres les plus pleines restent, les autres fondent dedans. */
		familles.forEach((famille) => {
			const pleines = famille.filter((e) => e.reste).sort((p, q) => q.plein + q.hasard * .4 - p.plein - p.hasard * .4).slice(0, SPHERE), n = Math.max(1, pleines.length);
			const points = Array.from({ length: n }, (_, k) => { const y = 1 - 2 * (k + .5) / n, r = Math.sqrt(1 - y * y), t = k * 2.399963; return [Math.cos(t) * r, y, Math.sin(t) * r]; });
			const bandes = Array.from({ length: Math.ceil(n / BANDE) }, (_, k) => points.slice(k * BANDE, (k + 1) * BANDE).sort((p, q) => p[0] - q[0]));
			pleines.forEach((e) => { e.reste = 1; });
			const lieu = (e) => ({ x: e.ecran.x, y: e.ecran.y, e });
			ranger(famille.filter((e) => e.reste < 1).map(lieu), bandes, ({ e }, ou) => { e.boule = ou; });
			ranger(pleines.map(lieu), bandes, ({ e }, ou) => { e.boule = ou; });
		});
		toile.width = Math.round(large * ppp); toile.height = Math.round(haut * ppp);
		l.charger(lettres.flatMap((e) => [e.x, e.y, e.ecran.x, e.ecran.y, e.plein, e.hasard, ...e.encre, ...e.boule, e.reste, e.qui]));
		g.uniform2f(u.taille, large, haut);
		g.uniform1f(u.ppp, ppp);
		g.uniform1f(u.corps, ch * 1.36);
		g.uniform1f(u.grain, cote * 1.62);
		g.uniform1f(u.portee, (b.x - a.x) / 6);
		pret = true;
		debut ||= performance.now();
		dessiner(performance.now());
		reveiller();
	}
	function dessiner(maintenant) {
		if (!pret) return;
		const age = (maintenant - debut) / 1000;
		g.uniform1f(u.t, calme ? 2.4 : age);
		g.uniform1f(u.naissance, calme ? 1 : Math.min(1, age / NAITRE));
		if (calme || age > NAITRE) nait();
		doigt.suivre(); g.uniform3f(u.doigt, doigt.x, doigt.y, doigt.k);
		g.uniform1f(u.entre, entre);
		g.uniform4fv(u.boules, boules);
		g.uniform4fv(u.cadres, cadres);
		l.dessiner();
	}
	function battre(maintenant) {
		boucle = 0;
		if (maintenant - avant > 31) { avant = maintenant; dessiner(maintenant); }
		reveiller();
	}
	function reveiller() { if (!boucle && vue && !calme && !document.hidden && !fini) boucle = requestAnimationFrame(battre); }
	/* Une lecture à la fois : la page a bougé pendant qu'elle lisait, elle relit après. */
	const relire = () => { if (lecture || (toile.clientWidth === large && toile.clientHeight === haut)) return; lecture = lire().catch(() => { nait(); }).then(() => { lecture = null; relire(); }); };
	new ResizeObserver(relire).observe(toile);
	new IntersectionObserver(([e]) => { vue = e.isIntersecting; reveiller(); }).observe(toile);
	document.addEventListener('visibilitychange', reveiller);
	return { nee, peindre(...quoi) { [entre, boules, cadres, fini] = quoi; toile.style.visibility = fini ? 'hidden' : ''; if (!fini) { avant = performance.now(); dessiner(avant); } reveiller(); } };
};
