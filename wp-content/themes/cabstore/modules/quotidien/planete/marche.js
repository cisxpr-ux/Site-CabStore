/*
 * La démarche du cube : tout son caractère est là. Il bascule de face en face, sans glisser, dans la direction qu'on veut ; il se penche dans les virages, prend de l'élan, se tâte au bord de l'eau, saute, s'écrase un peu en retombant, et gigote quand on l'oublie.
 *   const m = CabMarche(cube, cote)
 *   m.poser(p, cap)              le mettre là, d'un coup ; p, une direction ; cap, où il regarde
 *   m.avancer(dt, vers, saut)    vers : le cap voulu, tangent au sol, ou null ; saut : on vient de le demander. Rend ce qui s'est passé : 'pose', 'part', 'touche', 'bute', 'bord', ou ''
 *   m.bondir({ loin, haut, temps })   un saut qu'il n'a pas demandé : le tambour · m.danser()   il est content · m.saluer()   il prend sa première respiration · m.dalle(p, r, plus)   une place qui l'attire
 *   m.devenir(haut)             il s'élève de haut, se défait, et ses petits cubes sont la vague (cube.js › deplier) ; dès qu'on rebouge, il se refait et redescend. m.onde : où il en est, de 0, cube posé, à 1, vague
 *   m.p · m.cap · m.sol · m.air  où il est, au milieu de son pas ; où il regarde ; le rayon du sol sous lui ; sa hauteur au-dessus
 * Une case libre l'est pour tout le monde : relief.js › libre. Il n'entre jamais ailleurs, et peut toujours revenir d'où il vient.
 */
window.CabMarche = (cube, cote) => {
	const { appui, libre, chemin, LARGE, eau } = CabRelief, V = THREE.Vector3, D = cote / 2, Q = Math.PI / 2, { corps } = cube;
	const socle = new THREE.Group(), neuf = () => new THREE.Object3D().quaternion, M = new THREE.Object3D().matrix, X = new V(1, 0, 0), Y = new V(0, 1, 0), Z = new V(0, 0, 1);
	socle.add(corps);
	const lisse = (k) => k * k * (3 - 2 * k), borner = (x) => Math.max(0, Math.min(1, x));
	/* À plat sur la boule : ce qui reste d'une direction quand on lui ôte sa part vers le ciel ; puis un pas de r radians. */
	const tangent = (v, p) => v.clone().addScaledVector(p, -v.dot(p)).normalize(), aller = (p, f, r) => p.clone().multiplyScalar(Math.cos(r)).addScaledVector(f, Math.sin(r)).normalize();
	const tourne = (f, p, a) => f.clone().applyAxisAngle(p, a);

	/* Le repère d'une case : o, le point du sol ; q : x devant, y vers le ciel, couché sur la pente. */
	function cadre(p, f, plus = 0) {
		const c = f.clone().cross(p), h = appui(p), e = D * .84, R = e * Math.SQRT2, la = (v, r) => { const q = aller(p, v, r), h = appui(q, p); return { q, h }; };
		const [av, ar, dr, ga] = [f, f.clone().negate(), c, c.clone().negate()].map((v) => la(v, e)), pf = (av.h - ar.h) / (2 * e), pc = (dr.h - ga.h) / (2 * e);
		const n = p.clone().addScaledVector(f, -pf).addScaledVector(c, -pc).normalize(), x = tangent(f, n), z = x.clone().cross(n);
		/*
		 * Collé au sol, partout (Clément, 27/12/2026, 15 h 41) : sa face se couche sur la pente et descend jusqu'à toucher ce qu'il y a de plus haut sous elle ; sur un sol bosselé elle s'y enfonce un rien, comme un vrai poids dans l'herbe.
		 * Neuf points : son milieu, ses quatre bords, ses quatre coins.
		 */
		const o = p.clone().multiplyScalar(1 + h), coins = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => la(f.clone().multiplyScalar(a).addScaledVector(c, b).normalize(), R));
		const ecarts = [0, ...[av, ar, dr, ga, ...coins].map((m) => m.q.clone().multiplyScalar(1 + m.h).sub(o).dot(n))], haut = Math.max(...ecarts), moyen = ecarts.reduce((a, b) => a + b) / 9, bosse = haut - Math.min(.006, (haut - moyen) * .4);
		return { p, f, plus, h: h + bosse, o: o.addScaledVector(n, bosse), q: neuf().setFromRotationMatrix(M.makeBasis(x, n, z)), x };
	}
	let cale = 0, ici = null, pose = neuf(), etat = 'repos', t = 0, pas = null, elan = 0, lasse = 0, bute = 0;
	/* L'écrasement : un ressort. s < 0, il est tassé. */
	let s = 0, vs = 0;
	const tasser = (v) => { vs -= v; };
	/* En vague. t : de 0, posé, à 1, là-haut et défait ; tenu : le cap qu'on tenait en arrivant : ce n'est pas encore repartir. */
	const onde = { t: 0, haut: 0, tenu: true, depuis: 0, part: false };
	const m = { p: new V(), cap: new V(), sol: 1, air: 0, socle, get etat() { return etat; }, get onde() { return etat === 'onde' ? borner((onde.t - .3) / .7) : 0; }, get elan() { return elan; } };

	function poser(p, f) { ici = cadre(p, tangent(f, p)); pose.identity(); m.garde = null; m.joie = false; route = null; onde.t = 0; etat = 'repos'; t = elan = lasse = 0; pas = null; s = vs = 0; m.p.copy(p); m.cap.copy(ici.f); m.sol = 1 + ici.h; m.air = 0; ecrire(ici.o, ici.q, 0); }
	/* Écrire la pose : le socle au point du sol, puis le corps au-dessus, dans le repère du socle. */
	const q1 = neuf(), q2 = neuf();
	/* Ses arêtes sont rondes (cube.js, ROND) : quand il bascule, c'est leur rond qui roule sur le sol. a : de combien il est penché ; rend de combien il descend. */
	const ROND = cote * .17, rouler = (a) => ROND * (Math.cos(a) + Math.abs(Math.sin(a)) - 1);
	function ecrire(o, q, roule, { lacet = 0, penche = 0, lever = 0, cote: arete = null, vrille = null } = {}) {
		socle.position.copy(o); socle.quaternion.copy(q);
		const e = Math.max(.55, 1 + s), l = 1 / Math.sqrt(e);
		socle.scale.set(l, e, l);
		/* arete : le bord autour duquel il bascule ; sans elle, il tourne sur son milieu. */
		const [ax, dx] = arete ?? [Z, 0];
		corps.quaternion.setFromAxisAngle(ax, roule);
		corps.position.set(0, D, 0);
		if (arete) { corps.position.set(ax === Z ? -dx : 0, D, ax === X ? -dx : 0).applyQuaternion(corps.quaternion); if (ax === Z) corps.position.x += dx; else corps.position.z += dx; corps.position.y -= rouler(roule); }
		corps.position.y += lever;
		if (penche) corps.quaternion.multiply(q1.setFromAxisAngle(X, penche));
		if (vrille) corps.quaternion.multiply(vrille);
		if (lacet) corps.quaternion.multiply(q1.setFromAxisAngle(Y, lacet));
		corps.quaternion.multiply(pose);
	}
	/* Regarder ailleurs : sa face la plus proche du nouveau cap devient celle de devant. Rend l'angle dont il est encore de travers. */
	function viser(f) {
		const c = ici.f.clone().cross(ici.p), a = Math.atan2(-f.dot(c), f.dot(ici.f)), n = Math.round(a / Q);
		pose.premultiply(q2.setFromAxisAngle(Y, -n * Q)).normalize();
		ici = cadre(ici.p, f, ici.plus);
		return n * Q - a;
	}
	/* Sur un pont, ses mains courantes le guident ; une dalle l'attire ; « plus » : elle est haute, il saute dessus. */
	const dalles = [], perchoir = (q) => dalles.find((d) => d.plus && d.p !== ici.p && d.p.distanceTo(q) < d.r);
	function guider(q, f) {
		const c = chemin(q), T = CabRelief.CHEMINS[c.i];
		for (const d of dalles) if (!d.plus && d.p.distanceTo(q) < d.r) return d.p.clone();
		if (c.k > .08 && c.d > .022 && c.d < LARGE + .07) {
			const k = T.t[c.n], dans = chemin(ici.p);
			if (Math.abs(f.dot(k)) > .55 && dans.i === c.i && dans.d < LARGE + .03) return q.clone().lerp(aller(T.p[c.n], k, c.a), 1 - .022 / c.d).normalize();
		}
		return q;
	}
	const passe = (a, b) => libre(b) && libre(a.clone().add(b).normalize());
	/*
	 * Des pierres devant : il cherche le passage, pas à pas, le plus court d'abord, jusqu'à être passé de l'autre côté. Tant qu'on garde le cap, il le suit jusqu'au bout : on conduit, le jeu le place (Clément, 27/12/2026, 13 h 48 : « des fois, on est bloqué où il y a les pierres »).
	 * Rend les cases à prendre, dans l'ordre, ou null.
	 */
	const PASSAGE = cote * 2.6, ANGLES = Array.from({ length: 12 }, (_, i) => (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 6);
	function passage(f) {
		const depart = { p: ici.p, avant: null, n: 0 }, file = [depart], vus = new Set(), marque = (q) => `${Math.round(q.x / cote * 1.8)},${Math.round(q.y / cote * 1.8)},${Math.round(q.z / cote * 1.8)}`;
		const deplier = (x) => { const suite = []; for (; x.avant; x = x.avant) suite.unshift(x.p); return suite; }; let mieux = cote * .8, loin = null;
		vus.add(marque(ici.p));
		for (let i = 0; i < file.length && file.length < 1100; i += 1) {
			const la = file[i]; if (la.n > 18) break;
			for (const a of ANGLES) {
				const q = aller(la.p, tangent(tourne(f, la.p, a), la.p), cote), cle = marque(q); if (vus.has(cle) || !passe(la.p, q)) continue; vus.add(cle);
				const d = q.clone().sub(ici.p), avance = d.dot(f), nouvelle = { p: q, avant: la, n: la.n + 1 };
				/* Il ne part pas en promenade : jamais plus loin sur le côté que ce que le détour demande. */
				if (avance < -cote * 4 || d.lengthSq() - avance * avance > (cote * 7) ** 2) continue;
				if (avance > PASSAGE && passe(q, aller(q, tangent(f, q), cote))) return deplier(nouvelle);
				if (avance - nouvelle.n * cote * .12 > mieux) { mieux = avance - nouvelle.n * cote * .12; loin = nouvelle; }
				file.push(nouvelle);
			}
		}
		/* Un mur trop large : au moins le bout du chemin qui en rapproche le plus. */
		return loin && deplier(loin);
	}
	let route = null;
	/* La case d'à côté dans ce cap ; sinon la suivante du passage ; sinon en biais : il contourne, on n'a pas à viser juste. */
	function suivre(f) {
		/* Droit sur l'eau, il ne la longe pas : il s'arrête au bord. */
		const rive = eau(aller(ici.p, f, cote * 1.1)) < .03, large = rive ? .62 : 1.35;
		/* En route dans un passage, et le même cap : la suite. */
		if (route && (f.dot(tangent(route.f, ici.p)) < .8 || !route.cases.length || !passe(ici.p, route.cases[0]))) route = null;
		if (!route && !rive && !passe(ici.p, aller(ici.p, f, cote)) && !passe(ici.p, guider(aller(ici.p, f, cote), f))) { const cases = passage(f); if (cases) route = { f: f.clone(), cases }; }
		if (route) { const q = route.cases.shift(); return { q, g: tangent(q.clone().sub(ici.p), ici.p) }; }
		for (const a of [0, .3, -.3, .6, -.6, .95, -.95, 1.3, -1.3]) {
			if (Math.abs(a) > large) break;
			const g = a ? tourne(f, ici.p, a) : f, brut = aller(ici.p, g, cote);
			for (const q of [guider(brut, g), brut]) if (q.distanceTo(ici.p) > cote * .45 && passe(ici.p, q)) return { q, g: tangent(q.clone().sub(ici.p), ici.p) };
		}
		return null;
	}
	function partir(f) {
		const haute = perchoir(aller(ici.p, f, cote * 1.2));
		if (haute) { elancer(f, 0, .11 + haute.plus, .46, false, haute); return 'part'; }
		const v = suivre(f);
		if (!v) {
			if (bute > 0) return '';
			/* Aucun passage à pied, mais une place derrière : il saute par-dessus, sans qu'on le demande. */
			if (eau(aller(ici.p, f, cote * 1.1)) >= .03) { const q = retomber(f, cote * 2.7, .15); if (q !== ici.p && (q.p ?? q).clone().sub(ici.p).dot(f) > cote * .9) { elancer(f, cote * 2.7, .15, .56); return 'part'; } }
			const bord = eau(aller(ici.p, f, cote * 1.1)) < .03 && !CabRelief.heurte(aller(ici.p, f, cote * .8));
			pas = { reste: viser(f), bord }; etat = 'bute'; t = 0; elan = 0; bute = bord ? .5 : .35;
			return bord ? 'bord' : 'bute';
		}
		const reste = viser(v.g), vers = cadre(v.q, tangent(v.g, v.q));
		pas = { a: ici, b: vers, reste, d: ici.p.distanceTo(v.q), temps: .27 - .1 * elan };
		etat = 'roule'; t = cale = 0; elan = Math.min(1, elan + .22);
		return '';
	}
	/* Où il retombe : le plus loin possible dans ce cap, sur une case libre. Un peu plus loin s'il le faut pour passer l'eau ; rien devant, il cherche en biais : d'un îlot ou d'un creux, on ressort toujours. À défaut, sur place. */
	function retomber(cap, loin, haut) {
		const essais = [1, .92, 1.08, .84, 1.16, .76, 1.26, .68, 1.36, .6, .5, .4, .3];
		for (const a of [0, .35, -.35, .7, -.7, 1.05, -1.05, 1.4, -1.4]) for (const k of essais) {
			if (a && k < .6) break;
			const f = a ? tourne(cap, ici.p, a) : cap, r = loin * k; let q = aller(ici.p, f, r);
			q = guider(q, f);
			const d = perchoir(q); if (d) return d;
			let oui = libre(q); for (let i = 1; oui && i < 8; i += 1) oui = !CabRelief.heurte(aller(ici.p, f, r * i / 8), haut * 4 * (i / 8) * (1 - i / 8) + .02, .035);
			if (oui) return q;
		}
		return ici.p;
	}
	function elancer(f, loin, haut, temps, seul = false, sur = null, fait = null) {
		const la = sur ?? (loin ? retomber(f, loin, haut) : ici.p), q = la.plus ? la.p : la, plus = la.plus ?? (q === ici.p ? ici.plus : 0), d = q.distanceTo(ici.p), reste = f ? viser(d > .01 ? tangent(q.clone().sub(ici.p), ici.p) : f) : 0;
		route = null;
		pas = { a: ici, b: d > .01 ? cadre(q, tangent(ici.f, q), plus) : ici, reste, d, haut, temps, figure: fait ?? { axe: d > .01 ? Z : BIAIS, tours: -Math.max(1, Math.round(temps / .75)) }, seul };
		etat = 'saute'; t = 0;
	}
	const BIAIS = new V(.35, .8, .45).normalize();
	/*
	 * Ses figures : jamais deux fois de suite la même (Clément, 28/12/2026, 3 h 39). axe : autour de quoi il tourne ; tours : combien, et dans quel sens ; toupie : des tours sur lui-même ; ecart : ses petits cubes s'écartent et se rassemblent en l'air ; plus : il monte d'autant.
	 */
	const FIGURES = [
		{ axe: Z, tours: -1 }, { axe: Z, tours: 1 }, { axe: X, tours: 1 }, { axe: X, tours: -1 },
		{ axe: Y, tours: 2, plus: 1.15 }, { axe: Y, tours: 1, ecart: 1, plus: 1.3 }, { axe: BIAIS, tours: -1 }, { axe: new V(-.6, .5, .6).normalize(), tours: 1 },
		{ axe: Z, tours: -2, plus: 1.4 }, { axe: X, tours: 1, toupie: 1, plus: 1.25 }, { axe: Z, tours: -1, ecart: .7, plus: 1.25 },
	];
	let faite = -1;
	const figure = () => { let n; do { n = Math.floor(cube.hasard() * FIGURES.length); } while (n === faite); faite = n; return FIGURES[n]; };
	/* Un saut demandé. On le conduit : il part dans ce cap. Sinon il choisit : sur place, ou un bond d'un côté, puis d'un autre. */
	let sens = 0;
	function sauter(vers) {
		const f = figure(), h = f.plus ?? 1;
		if (vers) { elancer(vers, cote * 2.7, .15 * h, .56 * Math.sqrt(h), false, null, f); return; }
		sens += 1 + Math.floor(cube.hasard() * 3);
		const ou = sens % 4 ? tourne(ici.f, ici.p, sens * Q + (cube.hasard() - .5) * .8) : null;
		elancer(ou ?? ici.f, ou ? cote * 1.7 : 0, .18 * h, .68 * Math.sqrt(h), false, null, f);
	}
	/* Le double saut : on rappuie en l'air, il rebondit sur rien, d'où il est, et enchaîne un tour de plus. */
	function redoubler(vers) {
		const { k, la, q, tourne: deja } = pas.vol, f = pas.figure, but = vers ? retomber(vers, cote * 1.6, .15) : null, d = but && but !== ici.p ? cadre(but.p ?? but, tangent(ici.f, but.p ?? but), but.plus ?? 0) : pas.b;
		pas = { ...pas, a: { ...pas.a, p: m.p.clone(), o: la, q }, b: d, d: d.p.distanceTo(m.p), h0: m.air, haut: .15, temps: .62, double: true, seul: true, reste: 0, depuis: deja, figure: { ...f, tours: f.tours + Math.sign(f.tours), toupie: (f.toupie ?? 0) + 1, ecart: 0 } };
		t = 0; s = -.24; vs = 6; cube.ecarter(0);
	}
	/* Le prendre d'où il est, même au milieu d'un geste. */
	const finir = () => { if (etat === 'gigote' || etat === 'danse' || etat === 'bute') { etat = 'repos'; t = 0; pas = null; } };

	/* Ce qu'il fait quand on l'oublie. k : de 0 à 1. */
	const MANIES = [
		/* Il passe d'une fesse sur l'autre. */
		{ temps: 1.5, faire: (k) => { const x = Math.sin(k * Math.PI * 4), a = Math.sin(k * Math.PI); return { roule: x * .13 * a, plus: { cote: [X, x > 0 ? D : -D] } }; } },
		/* Il regarde à gauche, puis à droite. */
		{ temps: 1.7, faire: (k) => ({ roule: 0, plus: { lacet: .42 * Math.sin(k * Math.PI * 2) * Math.sin(k * Math.PI) ** .5 } }) },
		/* Un sursaut, deux petits bonds. */
		{ temps: .8, faire: (k) => { const x = Math.abs(Math.sin(k * Math.PI * 2)); return { roule: 0, plus: { lever: .035 * x * (1 - k * .5), lacet: .2 * Math.sin(k * Math.PI * 2) } }; } },
		/* Il se hisse sur son arête, regarde devant, et se rassoit. */
		{ temps: 1.6, faire: (k) => ({ roule: -.34 * Math.sin(k * Math.PI) ** 2 * (1 + .12 * Math.sin(k * 40)), plus: { cote: [Z, D] } }) },
	];
	let manie = null, prochaine = 1.4, rang = 0;

	m.avancer = (dt, vers, saut) => {
		let quoi = '';
		t += dt; bute = Math.max(0, bute - dt);
		/* Le ressort de son écrasement. */
		for (let i = 0; i < 3; i += 1) { const e = dt / 3; vs += (-s * 520 - vs * 20) * e; s += vs * e; }
		if (etat === 'onde') {
			onde.depuis += dt;
			if (!vers) onde.tenu = false;
			if (saut || (vers && (!onde.tenu || onde.depuis > 2.2))) { onde.part = true; if (saut) m.garde = vers ?? 'place'; }
			onde.t = Math.max(0, Math.min(1, onde.t + (onde.part ? -dt / .6 : dt / 1.5)));
			/* Il monte d'abord, en tournant ; il se défait en montant. */
			const k = lisse(borner(onde.t / .5)) * onde.haut;
			ecrire(ici.o, ici.q, 0, { lever: k, lacet: 2 * Q * lisse(borner(onde.t / .5)) });
			m.p.copy(ici.p); m.cap.copy(ici.f); m.sol = 1 + ici.h; m.air = k * .6;
			if (onde.part && onde.t === 0) { etat = 'repos'; t = lasse = 0; m.air = 0; tasser(4); quoi = 'touche'; ecrire(ici.o, ici.q, 0); }
			return quoi;
		}
		if (saut && etat !== 'saute' && etat !== 'roule') { finir(); sauter(vers); quoi = 'part'; }
		else if (saut && etat === 'saute' && !pas.double && pas.vol && pas.vol.k < .85) { redoubler(vers); quoi = 'part'; }
		else if (saut && etat === 'roule') m.garde = vers ?? 'place';
		if (vers && (etat === 'gigote' || (etat === 'danse' && t > .7))) finir();
		if (etat === 'repos') {
			if (m.garde) { const f = m.garde === 'place' ? null : m.garde; m.garde = null; sauter(f); quoi = 'part'; }
			else if (m.joie) { m.joie = false; m.danser(); }
			else if (vers) { lasse = 0; quoi = partir(vers) || quoi; }
			else { elan = 0; if (!m.sage && (lasse += dt) > prochaine) { manie = MANIES[rang % MANIES.length]; rang += 1 + Math.floor(cube.hasard() * 2); etat = 'gigote'; t = lasse = 0; prochaine = .9 + cube.hasard() * 1.8; if (rang % 5 === 0) quoi = 'reve'; } }
		}
		if (etat === 'roule') {
			const { a, b, reste, temps } = pas, k = Math.min(1, t / temps), lourd = .55 - .25 * elan, e = (1 - lourd) * (k * .55 + lisse(k) * .45) + lourd * k ** 2.7, g = 1 - lisse(Math.min(1, k * 1.5));
			q2.copy(a.q).slerp(b.q, e);
			/* L'arête, qui ne bouge pas : devant lui au départ, derrière lui à l'arrivée. */
			const o = a.o.clone().addScaledVector(a.x, D).lerp(b.o.clone().addScaledVector(b.x, -D), e), th = -Q * e;
			/* Entre deux places, le sol n'est pas une ligne droite : une bosse, le bord d'une planche. L'arête suit ce qu'il y a de plus haut sous elle, en trois points. */
			const zc = Z.clone().applyQuaternion(q2), sous = Math.max(...[-.7, 0, .7].map((c) => { const w = o.clone().addScaledVector(zc, c * D), r = w.length(); return appui(w.divideScalar(r), a.p) + 1 - r; })), but = (sous - .0012) * Math.min(1, 5 * k, 5 * (1 - k));
			cale += (but - cale) * (1 - Math.exp(-dt * 40)); o.setLength(o.length() + cale);
			corpsRoule(o, q2, th, reste * g, reste * .45 * Math.sin(Math.PI * k));
			m.p.copy(a.p).lerp(b.p, k).normalize(); m.cap.copy(a.f).lerp(b.f, k).normalize(); m.sol = 1 + a.h + (b.h - a.h) * k; m.air = 0;
			if (k === 1) { pose.premultiply(q1.setFromAxisAngle(Z, -Q)).normalize(); ici = b; etat = 'repos'; t = 0; pas = null; tasser(1 + .5 * elan); quoi = 'pose'; ecrire(ici.o, ici.q, 0); }
			return quoi;
		}
		if (etat === 'saute') {
			const { a, b, reste, haut, temps, figure: g, seul, h0 = 0, depuis = 0 } = pas, APPEL = seul ? .02 : .09;
			if (t < APPEL) { if (!seul) s = -.3 * lisse(t / APPEL); ecrire(a.o, a.q, 0, { lacet: reste }); return quoi; }
			/* Une montée vive, un temps suspendu, une chute. */
			const k = Math.min(1, (t - APPEL) / temps), haute = (1 - Math.abs(2 * k - 1) ** 2.2) * haut + h0 * (1 - k * k), e = lisse(borner((k - .04) / .9));
			if (k < .5 && !seul) s = Math.max(s, .16 * (1 - k * 2));
			q2.copy(a.q).slerp(b.q, k);
			const o = a.o.clone().lerp(b.o, k).normalize().multiplyScalar(a.o.length() + (b.o.length() - a.o.length()) * k);
			/* L'angle repart de celui où il était : deux sauts enchaînés font un seul mouvement. */
			const angle = depuis + (g.tours * 4 * Q - depuis) * e, tour = q1.setFromAxisAngle(g.axe, angle).clone(); if (g.toupie) tour.premultiply(q1.setFromAxisAngle(Y, g.toupie * 4 * Q * e));
			if (g.ecart) cube.ecarter(g.ecart * Math.sin(Math.PI * k) ** 2);
			pas.vol = { k, la: o, q: q2.clone(), tourne: angle };
			ecrire(o, q2, 0, { lacet: reste * (1 - lisse(Math.min(1, k * 2))), lever: haute, vrille: tour });
			m.p.copy(a.p).lerp(b.p, k).normalize(); m.cap.copy(ici.f); m.sol = o.length(); m.air = haute;
			if (k === 1) { cube.ecarter(0); ici = b; etat = 'repos'; t = 0; pas = null; m.air = 0; s = -.06; vs = 0; tasser(5 + haut * 6); lasse = 0; prochaine = 1.2; quoi = 'touche'; ecrire(ici.o, ici.q, 0); }
			return quoi;
		}
		if (etat === 'bute') {
			/* Contre un mur : un coup d'épaule, et il secoue la tête. Au bord de l'eau : il se penche, regarde, tremble, et se rassoit. */
			const { reste, bord } = pas, T = bord ? 1 : .55, k = Math.min(1, t / T), g = 1 - lisse(Math.min(1, k * 4));
			const roule = bord ? -.5 * Math.sin(Math.PI * Math.min(1, k * 1.25)) ** .8 * (1 + .14 * Math.sin(k * 44) * (1 - k)) : -.2 * Math.max(0, Math.sin(k * Math.PI * 2.6)) * (1 - k), non = k > (bord ? .8 : .4) ? .2 * Math.sin((k - .4) * 34) * (1 - k) * 2.2 : 0;
			ecrire(ici.o, ici.q, k > .8 && bord ? 0 : roule, { cote: [Z, D], lacet: reste * g + non });
			/* On insiste ou on change d'avis : il répond tout de suite. */
			if (k === 1 || (vers && k > .3 && vers.dot(ici.f) < .7)) { etat = 'repos'; t = 0; pas = null; }
			m.p.copy(ici.p); m.sol = 1 + ici.h; m.air = 0;
			return quoi;
		}
		if (etat === 'danse') {
			const k = Math.min(1, t / 1.1), x = Math.abs(Math.sin(k * Math.PI * 2));
			ecrire(ici.o, ici.q, 0, { lever: .07 * x * (1 - k * .4), lacet: 4 * Q * lisse(k) });
			if (k === 1) { etat = 'repos'; t = 0; tasser(3); }
			m.air = 0;
			return quoi;
		}
		if (etat === 'gigote') {
			const k = Math.min(1, t / manie.temps), { roule, plus } = manie.faire(k);
			ecrire(ici.o, ici.q, roule, plus);
			if (k === 1) { etat = 'repos'; t = 0; tasser(.8); }
			return quoi;
		}
		m.p.copy(ici.p); m.cap.copy(ici.f); m.sol = 1 + ici.h; m.air = 0;
		ecrire(ici.o, ici.q, 0);
		return quoi;
	};
	/* Le pas : le corps tourne autour de l'arête, penché dans le virage. */
	function corpsRoule(o, q, th, lacet, penche) {
		socle.position.copy(o); socle.quaternion.copy(q);
		const e = Math.max(.6, 1 + s * .5), l = 1 / Math.sqrt(e); socle.scale.set(l, e, l);
		corps.quaternion.setFromAxisAngle(Z, th);
		corps.position.set(-D, D, 0).applyQuaternion(corps.quaternion); corps.position.y -= rouler(th);
		corps.quaternion.premultiply(q1.setFromAxisAngle(X, penche)).multiply(q1.setFromAxisAngle(Y, lacet)).multiply(pose);
	}
	/* Dans ce cap, peut-il partir, en roulant ou d'un bond ? banc/jeux.mjs le demande partout où il passe. */
	m.ouvert = (f) => !!suivre(f) || retomber(f, cote * 2.7, .15) !== ici.p;
	m.poser = poser;
	m.bondir = ({ loin = 0, haut, temps }) => { elancer(ici.f, loin, haut, temps, true); };
	m.devenir = (haut) => { if (etat === 'saute' || etat === 'roule' || etat === 'onde') return; finir(); etat = 'onde'; Object.assign(onde, { t: 0, haut, tenu: true, depuis: 0, part: false }); };
	m.danser = () => { if (etat === 'saute' || etat === 'roule' || etat === 'onde') { m.joie = true; return; } finir(); etat = 'danse'; t = 0; };
	/* La tranche tournée vers le ciel : la seule qui puisse tourner sans mordre le sol. */
	m.ciel = () => { const u = Y.clone().applyQuaternion(pose.clone().invert()).toArray(), axe = u.reduce((a, x, i) => (Math.abs(x) > Math.abs(u[a]) ? i : a), 0); return [axe, Math.sign(u[axe])]; };
	m.dalle = (p, r, plus = 0) => dalles.push({ p, r, plus });
	/* Tout juste entier : il se tasse, comme on prend sa première respiration. */
	m.saluer = () => tasser(3.4);
	return m;
};
