/*
 * La carte de la planète : une boule de rayon 1, ses chemins, sa rivière, son étang, ses montagnes, et où l'on peut rouler.
 * Une place s'écrit en degrés, [latitude, longitude] : 0, 0 est au milieu de la face qu'on voit en ouvrant les Jeux, 90 est en haut, 180 est derrière. LIEUX les nomme toutes ; CHEMINS les relie. Là où un chemin croise l'eau, un pont se lève seul.
 *   vers(lat, lon)            la direction d'une place
 *   chemin(p)                 le chemin le plus proche : { i, n, s, d, k } ; d : l'écart à son milieu ; k : de 0 à 1, sur un pont
 *   eau(p)                    l'écart à la rive, négatif dans l'eau
 *   hauteur(p) · appui(p, centre)   le sol nu ; ce qui porte le cube, tel qu'on le voit : le sol, une planche, le pont, une pierre ; centre : où est son milieu
 *   porter({ p, r, haut })    une pierre ronde sur laquelle on monte ; haut : au-dessus du pays
 *   libre(p, air)             le cube peut-il s'y poser ; air : à cette hauteur, il passe au-dessus de ce qui est plus bas
 *   gener({ p, r, haut })     une chose en travers du passage
 */
window.CabRelief = (() => {
	const { fbm, crete, maille } = CabEncre, V = THREE.Vector3, PI = Math.PI, D = PI / 180;
	const borner = (x) => Math.min(1, Math.max(0, x)), doux = (a, b, x) => { const k = borner((x - a) / (b - a)); return k * k * (3 - 2 * k); };
	const vers = (lat, lon) => new V(Math.cos(lat * D) * Math.sin(lon * D), Math.sin(lat * D), Math.cos(lat * D) * Math.cos(lon * D));
	/* Une direction, puis r radians plus loin, du côté a : 0 vers le nord, un quart de tour vers la droite. */
	const autour = (p, r, a) => { const est = new V(p.z, 0, -p.x).normalize(), nord = p.clone().cross(est); return p.clone().multiplyScalar(Math.cos(r)).addScaledVector(nord, Math.sin(r) * Math.cos(a)).addScaledVector(est, Math.sin(r) * Math.sin(a)); };

	const LARGE = .078, JARDIN = .27, NIVEAU = .012, RIVE = .03, ETANG = .175, ILET = .062;
	const LIEUX = {
		naissance: vers(31, 17), jardin: vers(-16, 8), etang: vers(-43, -27),
		tambour: vers(-24, 52), arcade: vers(12, 176), phare: vers(-40, 150), colline: vers(16, -66),
		portique: vers(14.5, 24.5),
	};
	/* La grande route : un tour complet, un peu penché, qui serpente. Elle passe au sommet, juste devant la crête. */
	const route = (t) => { const u = Math.atan(Math.tan(.17) * Math.sin(t * D + 1.1)) + .09 * Math.sin(3 * t * D + .6); return new V(Math.sin(t * D) * Math.cos(u), Math.cos(t * D) * Math.cos(u), Math.sin(u)); };
	/* Un chemin s'arrête au bord du sable. */
	const seuil = (a) => autour(LIEUX.jardin, JARDIN + .012, a * D);
	const suite = (n, f) => Array.from({ length: n }, (_, i) => f(i / n * 360));
	/* Les points par où chacun passe ; « ferme » : il revient à son départ. */
	const TRACES = [
		{ nom: 'route', ferme: true, par: suite(40, route) },
		{ nom: 'traverse', par: [route(-58), vers(27, -62), vers(20, -40), vers(15, -20), seuil(-28)] },
		{ nom: 'montee', par: [seuil(38), vers(14, 25), vers(24, 23), vers(33, 14), vers(48, 6), route(24)] },
		{ nom: 'levant', par: [seuil(95), vers(-20, 44), vers(-12, 62), route(98)] },
		{ nom: 'descente', par: [seuil(170), vers(-52, 26), vers(-64, 48), route(152)] },
		{ nom: 'rive', par: [seuil(248), vers(-32, -14), vers(-36, -13.5)] },
		{ nom: 'dos', par: [route(76), vers(14, 112), vers(-2, 140), vers(-4, 170), vers(6, -160), vers(10, -128), route(-84)] },
		{ nom: 'cap', par: [route(34), vers(46, 140), vers(24, 158), vers(-4, 170), vers(-26, 164), vers(-42, 166), vers(-60, 150), route(170)] },
	];
	const RIVIERE = { par: [vers(-24, -128), vers(-8, -134), vers(8, -142), vers(30, -146), vers(52, -138), vers(70, -110), route(-14), vers(56, -26), vers(42, -18), vers(27, -24), vers(12, -33), vers(-6, -34), vers(-24, -32), LIEUX.etang] };

	/* Une ligne souple par des points, puis des points à écart égal : p, sa place ; t, son cap ; s, l'arc depuis le départ. */
	const PAS = .028;
	function ligne({ par, ferme }) {
		const n = par.length, pt = (i) => par[ferme ? (i + n) % n : Math.max(0, Math.min(n - 1, i))], fin = [];
		for (let i = 0; i < (ferme ? n : n - 1); i += 1) for (let j = 0; j < 40; j += 1) {
			const k = j / 40, [a, b, c, d] = [pt(i - 1), pt(i), pt(i + 1), pt(i + 2)];
			fin.push(new V(...['x', 'y', 'z'].map((x) => .5 * (2 * b[x] + (c[x] - a[x]) * k + (2 * a[x] - 5 * b[x] + 4 * c[x] - d[x]) * k * k + (3 * b[x] - a[x] - 3 * c[x] + d[x]) * k ** 3))).normalize());
		}
		fin.push(pt(ferme ? 0 : n - 1).clone());
		const arcs = [0]; for (let i = 1; i < fin.length; i += 1) arcs.push(arcs[i - 1] + fin[i].distanceTo(fin[i - 1]));
		const longueur = arcs[arcs.length - 1], m = Math.round(longueur / PAS), pas = longueur / m, p = [];
		for (let i = 0, j = 1; i <= m; i += 1) { while (j < arcs.length - 1 && arcs[j] < i * pas) j += 1; p.push(fin[j - 1].clone().lerp(fin[j], (i * pas - arcs[j - 1]) / (arcs[j] - arcs[j - 1])).normalize()); }
		const t = p.map((q, i) => { const a = i ? p[i - 1] : ferme ? p[m - 1] : p[0], b = i < m ? p[i + 1] : ferme ? p[1] : p[m]; const v = b.clone().sub(a); return v.addScaledVector(q, -v.dot(q)).normalize(); });
		return { p, t, pas, longueur };
	}
	const fleuve = ligne(RIVIERE), CHEMINS = TRACES.map((c) => ({ ...c, ...ligne(c) }));
	/* La rivière s'élargit en gorge sous le grand pont du sommet. */
	const GORGE = route(-14), largeur = (p) => .04 + .05 * (1 - doux(.1, .34, p.distanceTo(GORGE)));
	/* Tout en une seule table de nombres : on la parcourt des milliers de fois en bâtissant la terre. */
	const ranger = (lignes) => { const a = []; lignes.forEach((l, i) => l.p.forEach((p, n) => a.push(p.x, p.y, p.z, i, n))); return Float64Array.from(a); };
	const COURS = ranger([fleuve]), VOIES = ranger(CHEMINS);
	function proche(table, lignes, p) {
		let m = -2, o = 0;
		for (let i = 0; i < table.length; i += 5) { const d = table[i] * p.x + table[i + 1] * p.y + table[i + 2] * p.z; if (d > m) { m = d; o = i; } }
		const i = table[o + 3], n = table[o + 4], l = lignes[i], q = l.p[n], t = l.t[n], x = p.x - q.x, y = p.y - q.y, z = p.z - q.z;
		/* Au bout d'une ligne, on ne la prolonge pas. */
		let a = x * t.x + y * t.y + z * t.z; if (!l.ferme && ((!n && a < 0) || (n === l.p.length - 1 && a > 0))) a = 0;
		return { i, n, a, s: n * l.pas + a, d: Math.sqrt(Math.max(0, x * x + y * y + z * z - a * a)) };
	}
	function eau(p) {
		const r = proche(COURS, [fleuve], p), e = p.distanceTo(LIEUX.etang);
		/* Dans l'étang, la rivière n'existe plus : son îlot reste au sec. */
		return e < ETANG ? Math.max(e - ETANG, ILET - e) : Math.min(r.d - largeur(p), e - ETANG);
	}
	/* Les ponts : partout où une ligne passe l'eau. Le grand est deux fois plus long, et plus haut. */
	const PONTS = [];
	CHEMINS.forEach((c, i) => {
		const dans = c.p.map(eau);
		for (let a = 0; a < dans.length; a += 1) if (dans[a] < 0) { let b = a; while (dans[b + 1] < 0) b += 1; const m = (a + b) / 2, long = (b - a + 1) * c.pas; PONTS.push({ i, s: m * c.pas, long: long / 2 + .13, haut: .035 + long * .28, p: c.p[Math.round(m)] }); a = b; }
		c.k = c.p.map((_, n) => { let k = 0, h = 0; for (const o of PONTS) if (o.i === i) { let e = Math.abs(n * c.pas - o.s); if (c.ferme) e = Math.min(e, c.longueur - e); if (e < o.long) { k = Math.cos(e / o.long * PI / 2) ** 2; h = o.haut * k; } } return [k, h]; });
	});
	function chemin(p) {
		const r = proche(VOIES, CHEMINS, p), { k, pas } = CHEMINS[r.i], v = Math.max(0, Math.min(k.length - 1, r.n + Math.sign(r.a))), e = Math.min(1, Math.abs(r.a) / pas);
		r.k = k[r.n][0] + (k[v][0] - k[r.n][0]) * e; r.arc = k[r.n][1] + (k[v][1] - k[r.n][1]) * e;
		return r;
	}

	const jardin = (p) => p.distanceTo(LIEUX.jardin), degage = [[LIEUX.colline, .16], [LIEUX.arcade, .24], [LIEUX.phare, .24], [LIEUX.tambour, .24], [LIEUX.etang, .3], [LIEUX.jardin, .42]];
	/* Le pays, doux : des collines basses, plates au bord de l'eau et dans le jardin. Une colline porte une lettre. */
	function pays(p, e = eau(p)) {
		let h = .02 + .06 * fbm(p.x * 1.6 + 4, p.y * 1.6, p.z * 1.6, 2);
		h += .085 * (1 - doux(.02, .27, p.distanceTo(LIEUX.colline)));
		h += (.036 - h) * (1 - doux(.05, .2, e));
		return h + (.034 - h) * (1 - doux(JARDIN - .01, JARDIN + .1, jardin(p)));
	}
	/* Les montagnes, de 0 à 1 : loin des chemins, de l'eau et des lieux. */
	function massif(p, c = chemin(p), e = eau(p)) {
		const m = doux(.49, .6, fbm(p.x * 1.9 + 3, p.y * 1.9 + 8, p.z * 1.9, 2)) * doux(LARGE + .05, LARGE + .15, c.d) * doux(.07, .17, e);
		return m && degage.reduce((k, [q, r]) => k * doux(r, r + .1, p.distanceTo(q)), m);
	}
	function hauteur(p) {
		const c = chemin(p), e = eau(p), m = massif(p, c, e);
		let h = pays(p, e) + .006 * (fbm(p.x * 14, p.y * 14, p.z * 14, 2) - .5) * doux(JARDIN, JARDIN + .05, jardin(p)) * doux(LARGE, LARGE + .06, c.d);
		/* Sous les planches, le sol se creuse un peu : elles sont droites, lui est rond. */
		h -= .007 * (1 - doux(LARGE - .015, LARGE + .012, c.d));
		if (m) { const w = fbm(p.x * 2 + 9, p.y * 2, p.z * 2, 2) * .5; h += m * (.03 + .2 * crete(p.x * 2.8 + w, p.y * 2.8 + w, p.z * 2.8 + w, 5) ** 1.4); }
		return h + (NIVEAU - .045 - h) * (1 - doux(-.03, .026, e));
	}
	/* Les planches : un rien au-dessus du sol, et l'arche du pont. */
	const PLANCHE = .011, planches = (p, c = chemin(p)) => pays(p) + PLANCHE + c.arc;
	const pierres = [], porter = (o) => pierres.push(o);
	/* Au bord exact de ce qu'on voit, jamais en pente douce entre les deux : il flottait au-dessus de l'herbe, le long des planches (Clément, 27/12/2026, 15 h 41). Une pierre haute ne porte que celui dont le milieu est dessus. */
	function appui(p, centre = p) {
		const c = chemin(p), h = c.d < (c.k > .02 ? LARGE + .03 : LARGE * .98) ? planches(p, c) : hauteur(p);
		for (const o of pierres) if (o.p.distanceToSquared(p) < o.r * o.r && (o.haut < .02 || o.p.distanceToSquared(centre) < o.r * o.r)) return Math.max(h, pays(o.p) + o.haut);
		return h;
	}

	/* Ce qui gêne le passage, rangé par cases : on ne regarde que les voisins. */
	const CASE = .2, cases = new Map(), cle = (x, y, z) => (Math.floor(x / CASE) + 20) * 1600 + (Math.floor(y / CASE) + 20) * 40 + Math.floor(z / CASE) + 20, CUBE = .05;
	function gener(o) { const r = o.r + CUBE + .01, vues = new Set(); for (const x of [-r, 0, r]) for (const y of [-r, 0, r]) for (const z of [-r, 0, r]) vues.add(cle(o.p.x + x, o.p.y + y, o.p.z + z)); vues.forEach((k) => { if (!cases.has(k)) cases.set(k, []); cases.get(k).push(o); }); }
	const heurte = (p, air = 0, marge = CUBE) => (cases.get(cle(p.x, p.y, p.z)) ?? []).find((o) => o.haut > air && o.p.distanceToSquared(p) < (o.r + marge) ** 2);
	function libre(p, air = 0) {
		const c = chemin(p);
		if (c.k > .1 && c.d < LARGE + .05) return c.d < LARGE - .028 && !heurte(p, air);
		const e = eau(p);
		return e > RIVE && massif(p, c, e) < .16 && !heurte(p, air);
	}

	/* Une boule aux triangles égaux : l'icosaèdre, coupé n fois. */
	function boule(n) {
		const q = (1 + Math.sqrt(5)) / 2, p = [[-1, q, 0], [1, q, 0], [-1, -q, 0], [1, -q, 0], [0, -1, q], [0, 1, q], [0, -1, -q], [0, 1, -q], [q, 0, -1], [q, 0, 1], [-q, 0, -1], [-q, 0, 1]].map((a) => new V(...a).normalize());
		let f = [0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1];
		for (let i = 0; i < n; i += 1) {
			const vus = new Map(), g = [], milieu = (a, b) => { const c = a < b ? a * 1e6 + b : b * 1e6 + a; if (!vus.has(c)) { vus.set(c, p.length); p.push(p[a].clone().add(p[b]).normalize()); } return vus.get(c); };
			for (let k = 0; k < f.length; k += 3) { const [a, b, c] = [f[k], f[k + 1], f[k + 2]], d = milieu(a, b), e = milieu(b, c), h = milieu(c, a); g.push(a, d, h, b, e, d, c, h, e, d, e, h); }
			f = g;
		}
		return { p, f };
	}
	/* La terre, par morceaux : la page respire entre deux. Rend le volume à la fin. */
	function* terre(finesse) {
		const { p, f } = boule(finesse), pos = new Float32Array(p.length * 3), c = new Float32Array(p.length * 3), hauts = new Float32Array(p.length);
		for (let i = 0; i < p.length; i += 1) { const d = p[i], r = 1 + (hauts[i] = hauteur(d)); pos.set([d.x * r, d.y * r, d.z * r], i * 3); if (!(i % 4000)) yield; }
		const g = maille(pos, c, f), n = g.attributes.normal, teintes = g.attributes.color;
		/* La pente dit la teinte : à plat, le papier ; raide, la pierre ; sous l'eau, l'indigo. */
		p.forEach((d, i) => {
			const pente = 1 - (n.getX(i) * d.x + n.getY(i) * d.y + n.getZ(i) * d.z), roche = doux(.04, .34, pente), k = .97 - .52 * roche - .1 * doux(.12, .3, hauts[i]), b = 1 - doux(NIVEAU - .02, NIVEAU + .012, hauts[i]);
			teintes.setXYZ(i, k * (1 - .55 * b), k * (.955 - .4 * b), k * (.87 - .14 * b));
		});
		return g;
	}
	return { LARGE, JARDIN, NIVEAU, ETANG, ILET, LIEUX, CHEMINS, PONTS, fleuve, largeur, vers, autour, chemin, eau, massif, pays, hauteur, planches, appui, porter, libre, heurte, gener, jardin, terre, doux };
})();
