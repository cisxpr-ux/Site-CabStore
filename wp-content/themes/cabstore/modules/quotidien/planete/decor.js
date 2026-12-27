/*
 * Ce qui pousse et ce qu'on a bâti sur la planète : chemins et ponts, eau, pagodes, portiques, lanternes, rochers, érables, pins, herbe.
 *   planter(planete, tas)     tout poser, en peu de dessins : un modèle par espèce, répété ; tas reçoit chaque espèce, dont trier(vers, seuil) ne garde que la face qu'on voit
 *   lanternes · onde()        où sont les lanternes ; la surface de l'eau · feuille(moule, matrice, teinte)   une feuille d'érable, cinq pointes
 */
window.CabDecor = (() => {
	const { hasard, fbm, crete, moule, matiere } = CabEncre, { LARGE, JARDIN, NIVEAU, ETANG, ILET, LIEUX, CHEMINS, PONTS, fleuve, largeur, vers, autour, chemin, eau, massif, pays, jardin, hauteur, gener } = CabRelief;
	const V = THREE.Vector3, PI = Math.PI, ROUGE = '#cf2a17', VIF = '#e23a22', SOMBRE = '#8d1a10', ENCRE = '#26221f', CREME = '#efe6d6';
	const M = new THREE.Object3D().matrix.constructor, tour = (n, f) => Array.from({ length: n }, (_, i) => f(i / n * 2 * PI, i));
	const placer = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => { const o = new THREE.Object3D(); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.set(sx, sy, sz); o.updateMatrix(); return o.matrix; };

	/* Un pieu de pierre : des pans irréguliers qui montent en s'effilant, par marches. */
	function rocher(graine) {
		const h = hasard(graine), m = moule();
		const fut = (cx, cz, r, haut) => {
			const pans = 7, etages = 6, bosses = tour(pans, () => .75 + h() * .5), px = (h() - .5) * .5, pz = (h() - .5) * .5;
			const anneaux = Array.from({ length: etages + 1 }, (_, e) => { const k = e / etages, l = r * (1 - k ** 1.6 * .86) * (e % 2 ? 1.06 : .93); return tour(pans, (a, i) => [cx + px * k * haut + Math.cos(a + e * .16) * l * bosses[i], -.25 + k * (haut + .25) + (h() - .5) * .07, cz + pz * k * haut + Math.sin(a + e * .16) * l * bosses[(i + e) % pans]]); });
			for (let e = 1; e <= etages; e += 1) for (let i = 0; i < pans; i += 1) { const n = (i + 1) % pans, g = .1 + h() * .2 + e * .075; m.quad(anneaux[e - 1][i], anneaux[e][i], anneaux[e][n], anneaux[e - 1][n], [g, g * .98, g * .94]); }
			const cime = [cx + px * haut, haut * 1.05, cz + pz * haut];
			for (let i = 0; i < pans; i += 1) m.tri(anneaux[etages][i], cime, anneaux[etages][(i + 1) % pans], [.72, .7, .66]);
		};
		fut(0, 0, .3, 1); fut(.26, .08, .22, .66); fut(-.2, .2, .2, .5); fut(-.12, -.24, .19, .74);
		return m;
	}

	function feuille(m, matrice, t) {
		const v = new V(), p = (a, r) => v.set(Math.cos(a) * r, Math.sin(a * 2) * .06, Math.sin(a) * r).applyMatrix4(matrice).toArray();
		const bouts = [-2.1, -1.05, 0, 1.05, 2.1].map((a) => p(a, a ? (Math.abs(a) > 2 ? .7 : .9) : 1.1)), creux = [-2.8, -1.55, -.5, .5, 1.55, 2.8].map((a) => p(a, .34));
		bouts.forEach((b, i) => m.tri(creux[i], b, creux[i + 1], t));
		m.tri(creux[0], creux[2], creux[3], t).tri(creux[0], creux[3], creux[5], t);
	}
	/* Un érable : un tronc qui se cherche, et des nuages de feuilles posés à plat, comme au pinceau. */
	function erable(graine) {
		const h = hasard(graine), m = moule(), teintes = [ROUGE, VIF, '#b3200f', '#ee5233'];
		m.tube([[0, -.15, 0], [.03, .15, .02], [-.05, .32, .03], [.03, .5, -.02], [.0, .72, .02]], [.07, .05, .042, .032, .015], ENCRE);
		const nuages = [[0, .86, 0, .3], ...tour(5, (a, i) => { const b = a + h() * .5; return [Math.cos(b) * .4, .56 + (i % 3) * .1, Math.sin(b) * .4, .2 + h() * .1]; })];
		for (const [x, y, z, r] of nuages) {
			m.tube([[0, .36 + h() * .1, 0], [x * .5, y - .16, z * .5], [x, y - .02, z]], [.024, .016, .008], ENCRE, 4);
			for (let i = 0; i < 46; i += 1) { const a = h() * 2 * PI, d = Math.sqrt(h()) * r; feuille(m, placer(x + Math.cos(a) * d, y + (h() - .35) * r * .5 * (1.2 - d / r), z + Math.sin(a) * d, (h() - .5) * 1.5, h() * 6.3, (h() - .5) * 1.5, .05 + h() * .03), teintes[Math.floor(h() * 4)]); }
		}
		return m;
	}
	/* Un pin noir : le tronc penché par le vent, des plateaux d'aiguilles. */
	function pin(graine) {
		const h = hasard(graine), m = moule(), tronc = [[0, -.15, 0], [.06, .18, 0], [-.04, .38, .05], [.12, .6, .02], [.08, .84, -.03]];
		m.tube(tronc, [.06, .05, .04, .03, .012], ENCRE);
		for (const [x, y, z, r] of [[.1, .92, -.02, .26], [.34, .7, .05, .24], [-.24, .62, .1, .23], [.02, .56, -.3, .2], [-.2, .42, -.16, .16], [.2, .46, .26, .18]]) {
			m.tube([[tronc[2][0], y - .14, .02], [x, y, z]], [.02, .008], ENCRE, 4);
			for (let e = 0; e < 3; e += 1) tour(17, (a) => { const b = a + h() * .3, l = r * (1 - e * .24) * (.8 + h() * .3), y0 = y + e * .035, g = .13 + h() * .12; m.tri([x, y0 + .05, z], [x + Math.cos(b - .17) * l, y0, z + Math.sin(b - .17) * l], [x + Math.cos(b + .17) * l, y0 + .012, z + Math.sin(b + .17) * l], [g, g, g * .95]); });
		}
		return m;
	}
	/* Une pagode : quatre étages de crème et de rouge, des toits d'encre aux coins relevés. */
	function pagode() {
		const m = moule();
		m.pave(.62, .3, .62, 0, -.1, 0, '#8f8a82');
		let y = .05;
		for (let e = 0; e < 4; e += 1) {
			const l = .42 - e * .065, h = .135, d = l / 2 + .105;
			m.pave(l, h, l, 0, y + h / 2, 0, CREME);
			for (const s of [-1, 1]) for (const k of [-1, -.34, .34, 1]) { m.pave(.02, h, .02, k * l / 2, y + h / 2, s * l / 2, ROUGE); m.pave(.02, h, .02, s * l / 2, y + h / 2, k * l / 2, ROUGE); }
			m.pave(l + .06, .016, l + .06, 0, y + .012, 0, ROUGE);
			y += h;
			/* Le toit : du bord relevé aux coins jusqu'au pied de l'étage suivant. */
			const haut = l / 2 - .05, n = 6, bord = (c, i) => { const s = i / n * 2 - 1, r = Math.abs(s) ** 3 * .05, q = [s * (d + r * .4), y - .012 + r, d + r * .4]; const [a, b] = [Math.cos(c * PI / 2), Math.sin(c * PI / 2)]; return [q[0] * a + q[2] * b, q[1], -q[0] * b + q[2] * a]; };
			const faite = (c, i, k) => { const s = i / n * 2 - 1, r = Math.abs(s) ** 3 * .05 * (1 - k), w = d + (haut - d) * k, z = y - .012 + r + .1 * k ** 1.5, [a, b] = [Math.cos(c * PI / 2), Math.sin(c * PI / 2)]; return [s * w * a + w * b, z, -s * w * b + w * a]; };
			for (let c = 0; c < 4; c += 1) for (let i = 0; i < n; i += 1) {
				const g = i % 2 ? .2 : .27;
				m.quad(bord(c, i), bord(c, i + 1), faite(c, i + 1, .5), faite(c, i, .5), [g, g * .97, g * .94]).quad(faite(c, i, .5), faite(c, i + 1, .5), faite(c, i + 1, 1), faite(c, i, 1), [g * 1.15, g * 1.1, g * 1.06]);
				m.quad(bord(c, i + 1), bord(c, i), [bord(c, i)[0] * .7, y - .02, bord(c, i)[2] * .7], [bord(c, i + 1)[0] * .7, y - .02, bord(c, i + 1)[2] * .7], SOMBRE);
			}
			y += .085;
		}
		m.tube([[0, y - .02, 0], [0, y + .07, 0], [0, y + .2, 0]], [.022, .016, .003], ENCRE, 6);
		for (const k of [.05, .085, .12]) m.pave(.05 - k * .2, .012, .05 - k * .2, 0, y + k, 0, ENCRE);
		return m;
	}

	/* Un portique : deux pieux vermillon et leur linteau relevé aux bouts. */
	const ECART = .125;
	function portique() {
		const m = moule();
		for (const c of [-1, 1]) { m.tube([[0, -.03, c * ECART], [0, .02, c * ECART]], .019, ENCRE, 8); m.tube([[0, .02, c * ECART], [0, .3, c * ECART * .94]], [.0125, .0105], ROUGE, 8); }
		m.pave(.016, .018, .27, 0, .225, 0, VIF); m.pave(.012, .04, .012, 0, .254, 0, ROUGE);
		const n = 10, arc = (i, y, z) => { const k = i / n * 2 - 1; return [z, y + .028 * Math.abs(k) ** 2.4, k * .185]; };
		for (let i = 0; i < n; i += 1) for (const [y, e, l, t] of [[.272, .016, .013, ROUGE], [.291, .014, .02, ENCRE]]) {
			const [a, b, c, d] = [arc(i, y, -l), arc(i + 1, y, -l), arc(i + 1, y, l), arc(i, y, l)], [A, B, C, E] = [arc(i, y + e, -l), arc(i + 1, y + e, -l), arc(i + 1, y + e, l), arc(i, y + e, l)];
			m.quad(A, E, C, B, t).quad(a, b, c, d, t).quad(a, A, B, b, t).quad(d, c, C, E, t);
			if (!i) m.quad(a, d, E, A, t); if (i === n - 1) m.quad(b, B, C, c, t);
		}
		return m;
	}
	/* Une lanterne de pierre : un pied, une tablette, une chambre ouverte, un toit. Sa flamme est à part (lieux.js). */
	function lanterne() {
		const m = moule(), P = '#8f887d', C = '#b3aca0', rond = (y, r, y2, r2, t, n = 6) => tour(n, (a) => { const b = a + 2 * PI / n, p = (w, q, y) => [Math.cos(w) * q, y, Math.sin(w) * q]; m.quad(p(a, r, y), p(a, r2, y2), p(b, r2, y2), p(b, r, y), t); });
		rond(-.02, .03, .012, .026, P); rond(.012, .026, .013, .011, C); rond(.013, .011, .06, .009, P); rond(.06, .009, .068, .026, P); rond(.068, .026, .074, .026, C); rond(.074, .026, .0741, .001, C);
		for (const a of [0, 1, 2, 3]) { const w = a * PI / 2 + PI / 4; m.pave(.006, .03, .006, Math.cos(w) * .019, .089, Math.sin(w) * .019, P); }
		rond(.103, .001, .1031, .036, P); rond(.1031, .036, .111, .035, C); rond(.111, .035, .13, .006, '#6d665d'); rond(.13, .006, .142, .0012, P);
		return m;
	}
	/* Une touffe d'herbe : cinq coups de pinceau. Sa hauteur vaut un ; celle qui pousse lui donne sa taille. */
	function touffe(graine) {
		const h = hasard(graine), m = moule();
		for (let i = 0; i < 5; i += 1) { const a = i * 1.26 + h(), d = .1 + h() * .25, l = .75 + h() * .4, x = Math.cos(a), z = Math.sin(a), g = .34 + h() * .3, w = .07, bas = [x * d, -.12, z * d], mi = [x * (d + .1), l * .55, z * (d + .1)], bout = [x * (d + .34), l, z * (d + .34)], t = [g, g * .97, g * .9]; m.quad([bas[0] - z * w, bas[1], bas[2] + x * w], [bas[0] + z * w, bas[1], bas[2] - x * w], [mi[0] + z * w * .7, mi[1], mi[2] - x * w * .7], [mi[0] - z * w * .7, mi[1], mi[2] + x * w * .7], t).tri([mi[0] - z * w * .7, mi[1], mi[2] + x * w * .7], [mi[0] + z * w * .7, mi[1], mi[2] - x * w * .7], bout, t); }
		return m;
	}

	/* Un point des planches : le chemin c, l'arc s, d à côté, y au-dessus. */
	function sur(c, s, d, y) {
		const n = c.p.length - 1, x = Math.max(0, Math.min(n - 1e-6, s / c.pas)), i = Math.floor(x), k = x - i, p = c.p[i].clone().lerp(c.p[i + 1], k).normalize(), t = c.t[i].clone().lerp(c.t[i + 1], k), z = t.cross(p).normalize(), q = p.clone().addScaledVector(z, d).normalize();
		return { q, arche: c.k[i][1] + (c.k[i + 1][1] - c.k[i][1]) * k, pont: c.k[i][0] + (c.k[i + 1][0] - c.k[i][0]) * k, p: q.multiplyScalar(1 + pays(q) + .011 + c.k[i][1] + (c.k[i + 1][1] - c.k[i][1]) * k + y).toArray() };
	}
	/*
	 * Les chemins, d'un seul tenant : de vieilles planches grises, chacune en trois lames d'un bois un peu différent, clouées sur deux longerons (Clément, 27/12/2026, 6 h 57 : « un peu cassés, un peu plus réalistes »).
	 * Une sur neuf est cassée d'un côté, en échardes ; une sur quinze manque et laisse voir dessous ; quelques-unes se soulèvent. Sur l'eau, un pont rouge, entier, ses mains courantes et ses pieux.
	 */
	function chemins() {
		const m = moule(), h = hasard(77), L = LARGE, gris = ['#9d9080', '#b3a693', '#8c8070', '#c2b6a3', '#a59a8c'], rouges = [ROUGE, '#bd2413', VIF], FER = '#3b342d', DESSOUS = '#4c4238', TRANCHE = '#6b5f50';
		const nuance = (t, k) => { const c = new THREE.Color(t); return [c.r * k, c.g * k, c.b * k]; };
		CHEMINS.forEach((c, i) => {
			const N = Math.round(c.longueur / .031), pas = c.longueur / N;
			let manque = 0;
			for (let n = 0; n < N; n += 1) {
				const s = n * pas, u = sur(c, s + pas / 2, 0, 0), rouge = u.pont > .03;
				/* À un carrefour, le premier chemin garde ses planches ; l'autre s'arrête à son bord. */
				if (!rouge && CHEMINS.slice(0, i).some((o) => o.p.some((q) => q.distanceTo(u.q.clone().normalize()) < L * .96))) continue;
				const e = .013, P = (a, d, y) => sur(c, a, d, y).p;
				if (!rouge) {
					/* Les deux longerons, qu'on voit là où une planche manque. */
					for (const d of [-L * .6, L * .6]) m.tube([P(s - .001, d, -e - .003), P(s + pas + .001, d, -e - .003)], .0062, DESSOUS, 4);
					if (!manque && h() < .066) { manque = 3; continue; }
					manque = Math.max(0, manque - 1);
					const casse = h() < .11 ? (h() < .5 ? -1 : 1) : 0, creux = casse ? L * (.12 + h() * .55) : 0, biais = (h() - .5) * .009, leve = (h() < .12 ? .05 : .014) * (h() - .5), y = (h() - .5) * .0022, teinte = gris[Math.floor(h() * 5)], large = pas * (.84 + h() * .09);
					const bouts = [-1, 1].map((cote) => L * (.9 + h() * .13) - (cote === casse ? creux : 0)), Q = (a, d, z = 0) => P(a + biais * d / L, d, y + leve * d + z);
					const lames = [0, .3 + h() * .08, .64 + h() * .08, 1];
					for (let k = 0; k < 3; k += 1) {
						const a = s + large * lames[k] + (k ? .0004 : 0), b = s + large * lames[k + 1], t = nuance(teinte, .86 + h() * .26), echarde = (cote) => bouts[(cote + 1) / 2] - (cote === casse ? h() * .026 : h() * .003), g = -echarde(-1), d = echarde(1), pg = casse < 0 ? (h() - .5) * .02 : 0, pd = casse > 0 ? (h() - .5) * .02 : 0;
						const [A, B, C, D] = [Q(a, g + pg), Q(b, g - pg), Q(b, d + pd), Q(a, d - pd)], [A2, B2, C2, D2] = [Q(a, g + pg, -e), Q(b, g - pg, -e), Q(b, d + pd, -e), Q(a, d - pd, -e)];
						m.quad(A, D, C, B, t).quad(A, B, B2, A2, casse < 0 ? '#c9b898' : TRANCHE).quad(D, D2, C2, C, casse > 0 ? '#c9b898' : TRANCHE).quad(B, C, C2, B2, TRANCHE).quad(A, A2, D2, D, TRANCHE);
						/* Une veine, ou une fente qui court le long de la lame. */
						if (h() < .5) { const v = a + (b - a) * (.3 + h() * .4), x = g + (d - g) * h() * .5, z = x + (d - x) * (.4 + h() * .6), r = .0005 + h() * .0009; m.quad(Q(v, x, .0004), Q(v - r, (x + z) / 2, .0004), Q(v, z, .0004), Q(v + r, (x + z) / 2, .0004), nuance(teinte, .42)); }
					}
					/* Ses clous, au-dessus des longerons, s'il reste du bois dessous. */
					for (const d of [-L * .6, L * .6]) if (Math.abs(d) < bouts[d < 0 ? 0 : 1] - .012) for (const k of [.28, .72]) { const a = s + large * k, r = .0021; m.quad(Q(a - r, d - r, .0007), Q(a - r, d + r, .0007), Q(a + r, d + r, .0007), Q(a + r, d - r, .0007), FER); }
					continue;
				}
				const t = rouges[Math.floor(h() * 3)], b = s + pas * .86, [A, B, C, D] = [P(s, -L, 0), P(b, -L, 0), P(b, L, 0), P(s, L, 0)], [A2, B2, C2, D2] = [P(s, -L, -e), P(b, -L, -e), P(b, L, -e), P(s, L, -e)];
				m.quad(A, D, C, B, t).quad(A, B, B2, A2, t).quad(D, D2, C2, C, t).quad(B, C, C2, B2, SOMBRE).quad(A, A2, D2, D, SOMBRE);
				const f = s + pas;
				for (const d of [-L, L]) for (const [y, r] of [[.058, .0052], [.031, .003]]) m.tube([P(s, d, y), P(f, d, y)], r, y > .05 ? VIF : ROUGE, 5);
				for (const d of [-L * .85, L * .85]) m.tube([P(s, d, -.018), P(f, d, -.018)], .007, SOMBRE, 4);
				if (!(n % 2)) for (const d of [-L, L]) m.tube([P(s, d, -.02), P(s, d, .068)], .0056, ROUGE, 5);
				if (u.pont > .4 && !(n % 3)) for (const d of [-L * .8, L * .8]) { const q = sur(c, s, d, 0).q.clone().normalize(); m.tube([P(s, d, -.01), q.multiplyScalar(1 + hauteur(q) - .02).toArray()], .008, SOMBRE, 6); }
			}
			/* Les bouts d'un pont : quatre bornes à tête ronde. */
			for (const o of PONTS) if (CHEMINS[o.i] === c) for (const s of [-1, 1]) for (const d of [-L, L]) { const a = o.s + s * o.long * .84, P = (y) => sur(c, a, d, y).p; m.tube([P(-.03), P(.072)], .009, ROUGE, 7).tube([P(.072), P(.079), P(.088), P(.096)], [.006, .0115, .0095, .001], ENCRE, 7); }
		});
		return m;
	}

	/* L'eau : un ruban sur la rivière, une nappe sur l'étang. Sa matière coule (planete.js). La teinte porte l'arc parcouru et l'écart au milieu : les traits de l'eau suivent le courant. */
	function onde() {
		const m = moule(), { p, t, pas } = fleuve, R = 1 + NIVEAU, N = p.length - 1, COTES = 6;
		const point = (i, k) => { const z = t[i].clone().cross(p[i]), l = (largeur(p[i]) + .02) * (k / COTES * 2 - 1); return [p[i].clone().addScaledVector(z, l).normalize().multiplyScalar(R).toArray(), [i * pas, k / COTES * 2 - 1, 0]]; };
		const face = (...q) => { for (const [a, b] of q) { m.p.push(...a); m.c.push(...b); } };
		for (let i = 0; i < N; i += 1) { if (p[i].distanceTo(LIEUX.etang) < ETANG - .03) break; for (let k = 0; k < COTES; k += 1) { const [a, b, c, d] = [point(i, k), point(i + 1, k), point(i + 1, k + 1), point(i, k + 1)]; face(a, d, c, a, c, b); } }
		const E = 40, rond = (r, i) => [autour(LIEUX.etang, r, i / E * 2 * PI).multiplyScalar(R + .0004).toArray(), [r * 1.2, .2, 1]];
		for (const [a, b] of [[.03, .08], [.08, .13], [.13, ETANG + .018]]) for (let i = 0; i < E; i += 1) { const q = [rond(a, i), rond(b, i), rond(b, i + 1), rond(a, i + 1)]; face(q[0], q[1], q[2], q[0], q[2], q[3]); }
		return m;
	}

	/* Répéter un modèle : chaque pied est posé au sol, debout sur la planète. Rend de quoi ne dessiner que la face qu'on voit. */
	function semer(planete, m, pieds, matiere, ombre = true) {
		if (!pieds.length) return null;
		const tas = new THREE.InstancedMesh(m.fondre(), matiere, pieds.length), o = new THREE.Object3D(), Y = new V(0, 1, 0);
		const poses = pieds.map(({ p, taille, cap = 0, penche = 0, fond = 0, sol = null }, i) => {
			const dir = p.clone().normalize();
			o.position.copy(dir).multiplyScalar(1 + (sol ?? hauteur(dir)) - fond);
			o.quaternion.setFromUnitVectors(Y, dir);
			o.rotateY(cap); o.rotateZ(penche);
			o.scale.setScalar(taille); o.updateMatrix(); tas.setMatrixAt(i, o.matrix);
			return { dir, m: o.matrix.clone() };
		});
		tas.castShadow = ombre; tas.receiveShadow = true;
		/* Une instance n'a pas de boîte à elle. */
		tas.frustumCulled = false;
		planete.add(tas);
		return { tas, poses, trier(vers, seuil) { let n = 0; for (const { dir, m } of poses) if (dir.x * vers.x + dir.y * vers.y + dir.z * vers.z > seuil) { tas.setMatrixAt(n, m); n += 1; } tas.count = n; tas.instanceMatrix.needsUpdate = true; } };
	}
	/* Tout poser. Chaque chose en travers du passage le dit à la carte (relief.js › gener), à sa vraie taille. */
	function* planter(planete, tas) {
		const h = hasard(41), pierre = matiere({ grain: .7, trait: .3 }), bois = matiere({ grain: .3 }), flore = matiere({ grain: .22, double: true });
		const poser = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; planete.add(o); };
		poser(chemins().fondre(), bois);
		/* Le bord du jardin : des galets d'encre, jamais deux pareils, qui s'ouvrent où un chemin arrive. */
		{ const galet = (graine) => { const g = hasard(graine), m = moule(), pans = 7, a = tour(pans, (w) => [Math.cos(w) * (.8 + g() * .3), Math.sin(w) * (.6 + g() * .3)]); for (let i = 0; i < pans; i += 1) { const n = (i + 1) % pans, k = .3 + g() * .22, t = [k, k * .97, k * .92], p = (q, r, y) => [q[0] * r, y, q[1] * r]; m.quad(p(a[i], 1, -.35), p(a[i], .96, .2), p(a[n], .96, .2), p(a[n], 1, -.35), t).quad(p(a[i], .96, .2), p(a[i], .58, .5), p(a[n], .58, .5), p(a[n], .96, .2), t.map((x) => x * 1.35)).tri(p(a[i], .58, .5), [0, .56, 0], p(a[n], .58, .5), t.map((x) => x * 1.6)); } return m; };
			const bords = []; for (let w = 0; w < 2 * PI;) { const r = .5 + h() * .75, taille = .0165 * r, p = autour(LIEUX.jardin, JARDIN + .004 + (h() - .5) * .012, w); if (chemin(p).d > LARGE + .012) bords.push({ p, taille, cap: h() * 6.3, penche: (h() - .5) * .2, fond: .002 }); w += (taille * 1.9 + .003) / JARDIN; }
			for (const g of [0, 1, 2]) tas.push(semer(planete, galet(61 + g), bords.filter((_, i) => i % 3 === g), pierre)); }
		yield;
		/* Les pagodes, choisies à la main : sur la crête, sur les flancs, au bord des chemins. */
		const temples = [[74, 150, .5], [6, 76, .4], [-8, -62, .4], [-74, 110, .46], [34, -112, .44], [-22, 112, .42], [-50, -128, .46]].map(([a, b, taille]) => ({ p: vers(a, b), taille, cap: a + b, fond: .02 }));
		temples.forEach(({ p, taille }) => gener({ p, r: .4 * taille, haut: 1 }));
		tas.push(semer(planete, pagode(), temples, bois));
		/* Les portiques, en travers des chemins ; leurs deux pieux seuls arrêtent. */
		const portes = [['montee', .66], ['cap', .22], ['levant', .5], ['route', .69]].map(([nom, k]) => { const c = CHEMINS.find((x) => x.nom === nom), i = Math.round(k * (c.p.length - 1)); return { c, i, p: c.p[i], t: c.t[i] }; });
		{ const f = moule(), g = portique(); for (const { p, t } of portes) { const z = t.clone().cross(p).normalize(), o = new M().makeBasis(z.clone().cross(p).negate(), p, z).setPosition(p.clone().multiplyScalar(1 + pays(p))); f.joindre(g, o); for (const c of [-1, 1]) gener({ p: p.clone().addScaledVector(z, c * ECART).normalize(), r: .008, haut: .3 }); } poser(f.fondre(), bois); }
		/* Les lanternes, une au bord de chaque carrefour et le long des chemins ; celle qu'on frôle s'allume (lieux.js). */
		CHEMINS.forEach((c, i) => { for (let s = .3 + i * .13; s < c.longueur; s += .92) { const n = Math.round(s / c.pas); if (n >= c.p.length) break; const z = c.t[n].clone().cross(c.p[n]), p = c.p[n].clone().addScaledVector(z, (i % 2 ? 1 : -1) * (LARGE + .045)).normalize(); if (eau(p) > .05 && chemin(p).d > LARGE + .02 && jardin(p) > JARDIN && lanternes.every((o) => o.p.distanceTo(p) > .3) && portes.every((o) => o.p.distanceTo(p) > .16)) { lanternes.push({ p, taille: 1 }); gener({ p, r: .02, haut: .14 }); } } });
		tas.push(semer(planete, lanterne(), lanternes, pierre));
		yield;
		/* On sème au hasard sur toute la boule ; les chemins, l'eau et les lieux restent libres. */
		const pris = [...temples.map((s) => ({ p: s.p, r: .4 * s.taille })), ...lanternes.map((s) => ({ p: s.p, r: .03 })), ...portes.map((s) => ({ p: s.p, r: .17 })), { p: LIEUX.naissance, r: .13 }, { p: LIEUX.arcade, r: .25 }, { p: LIEUX.phare, r: .25 }, { p: LIEUX.tambour, r: .22 }, { p: LIEUX.colline, r: .13 }, { p: LIEUX.etang, r: ILET + .02 }];
		const place = (p, r, bord) => chemin(p).d > LARGE + bord && eau(p) > bord + .01 && jardin(p) > JARDIN + bord && pris.every((q) => q.p.distanceTo(p) > q.r + r);
		const semis = (n, essais, r, bord, garde, faire) => { const s = []; for (let i = 0; i < essais && s.length < n; i += 1) { const z = 2 * h() - 1, a = h() * 2 * PI, w = Math.sqrt(1 - z * z), p = new V(w * Math.cos(a), w * Math.sin(a), z); if (garde(p) && place(p, r, bord)) { pris.push({ p, r }); s.push(faire(p)); } } return s; };
		const erables = [[29, 44, .4], [-52, 4, .4]].map(([a, b, taille]) => ({ p: vers(a, b), taille, cap: a, penche: .08 })).concat(semis(26, 1500, .13, .055, (p) => massif(p) < .1, (p) => ({ p, taille: .27 + h() * .14, cap: h() * 6.3, penche: (h() - .5) * .3 })));
		const pins = semis(26, 1800, .1, .05, (p) => massif(p) < .6, (p) => ({ p, taille: .24 + h() * .12, cap: h() * 6.3, penche: (h() - .5) * .3 }));
		/* Les pieux de pierre poussent sur les montagnes, serrés ; dans la plaine, quelques-uns, qu'on contourne. */
		const rocs = [...semis(120, 9000, .034, .05, (p) => massif(p) > .22, (p) => ({ p, taille: .13 + h() * .1 + .14 * massif(p), cap: h() * 6.3, penche: (h() - .5) * .35, fond: .02 })), ...semis(34, 1500, .075, .035, (p) => massif(p) < .1, (p) => ({ p, taille: .07 + h() * .1, cap: h() * 6.3, penche: (h() - .5) * .3, fond: .008 }))];
		for (const { p, taille } of [...erables, ...pins]) gener({ p, r: .075 * taille, haut: .4 });
		for (const { p, taille } of rocs) gener({ p, r: .46 * taille, haut: taille });
		for (const g of [0, 1, 2]) tas.push(semer(planete, rocher(3 + g), rocs.filter((_, i) => i % 3 === g), pierre));
		yield;
		for (const g of [0, 1]) tas.push(semer(planete, erable(11 + g), erables.filter((_, i) => i % 2 === g), flore));
		yield;
		tas.push(semer(planete, pin(23), pins, flore));
		yield;
		/* L'herbe, par bouquets : rase au bord des chemins, plus haute au pied des montagnes. Elle n'a pas d'ombre, elle est l'ombre. */
		const brins = [];
		for (let i = 0; i < 9000 && brins.length < 3000; i += 1) { const z = 2 * h() - 1, a = h() * 2 * PI, w = Math.sqrt(1 - z * z), p = new V(w * Math.cos(a), w * Math.sin(a), z), f = fbm(p.x * 6, p.y * 6, p.z * 6, 2); if (f < .47 || massif(p) > .3) continue; if (chemin(p).d > LARGE + .004 && eau(p) > .012 && jardin(p) > JARDIN + .012) brins.push({ p, taille: .016 + h() * .02 + .05 * (f - .47), cap: h() * 6.3, fond: 0 }); if (i % 900 === 899) yield; }
		tas.push(semer(planete, touffe(5), brins, matiere({ grain: .3, double: true, vent: true }), false));
	}
	const lanternes = [];

	return { lanternes, planter, semer, feuille, onde, erable };
})();
