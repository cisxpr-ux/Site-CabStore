/*
 * Ce qui pousse et ce qu'on a bâti sur la planète : rochers, ponts, sentier, pagodes, érables, pins.
 *   planter(planete)     tout poser, en peu de dessins : un modèle par espèce, répété
 *   feuille(moule, matrice, teinte)   une feuille d'érable, cinq pointes
 */
window.CabDecor = (() => {
	const { hasard, fbm, crete, moule, matiere } = CabEncre, { LARGE, JARDIN, route, tablier, pont, lieu, repere, vide, jardin, hauteur } = CabRelief;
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

	/* Le chemin, d'un seul tenant : les ponts et leurs planches rouges, leurs mains courantes et leurs pieux ; entre eux, un sentier de bois gris et sa corde. */
	function chemin() {
		const m = moule(), N = 300, L = LARGE, ici = (t, d, y) => new V(0, y, d).applyMatrix4(repere(t)).toArray(), gris = ['#a9a197', '#b8b0a5', '#9b948a'], rouges = [ROUGE, '#bd2413', VIF];
		for (let i = 0; i < N; i += 1) {
			const a = i / N * 2 * PI, b = (i + .86) / N * 2 * PI, s = (i + 1) / N * 2 * PI, rouge = pont((a + b) / 2) > 0, t = (rouge ? rouges : gris)[(i * 7) % 3], e = .014;
			const [A, B, C, D] = [[a, -L], [b, -L], [b, L], [a, L]].map(([u, d]) => ici(u, d, 0)), [A2, B2, C2, D2] = [[a, -L], [b, -L], [b, L], [a, L]].map(([u, d]) => ici(u, d, -e));
			m.quad(A, D, C, B, t).quad(A, B, B2, A2, t).quad(D, D2, C2, C, t).quad(B, C, C2, B2, SOMBRE);
			if (rouge) for (const d of [-L, L]) for (const [y, r] of [[.078, .0068], [.042, .004]]) m.tube([ici(a, d, y), ici(s, d, y)], r, y > .06 ? VIF : ROUGE, 4);
			if (rouge) for (const d of [-L * .85, 0, L * .85]) m.tube([ici(a, d, -.02), ici(s, d, -.02)], .009, SOMBRE, 4);
			if (!(i % (rouge ? 3 : 5))) for (const d of [-L, L]) m.tube([ici(a, d, -.02), ici(a, d, rouge ? .09 : .05)], rouge ? .0068 : .0045, rouge ? ROUGE : '#5a534c', 4);
			if (!rouge && !(i % 5)) for (const d of [-L, L]) m.tube([0, 1, 2, 3, 4, 5].map((k) => ici(a + k / N * 2 * PI, d, .042 - .014 * Math.sin(k / 5 * PI))), .0022, '#5a534c', 3);
			if (rouge && !(i % 7) && pont(a) > .12) for (const c of [-1, 1]) { const p = lieu(a, route(a) + c * (L + .012), 0).normalize(); m.tube([ici(a, c * L * .8, -.01), p.multiplyScalar(1 + hauteur(p) - .03).toArray()], .011, SOMBRE, 5); }
		}
		return m;
	}

	/* Répéter un modèle : chaque pied est posé au sol, debout sur la planète, tourné au hasard. */
	function semer(planete, m, pieds, matiere) {
		if (!pieds.length) return;
		const forme = m.fondre(), tas = new THREE.InstancedMesh(forme, matiere, pieds.length), o = new THREE.Object3D(), Y = new V(0, 1, 0);
		pieds.forEach(({ p, taille, cap = 0, penche = 0, fond = 0 }, i) => {
			const dir = p.clone().normalize();
			o.position.copy(dir).multiplyScalar(1 + hauteur(dir) - fond);
			o.quaternion.setFromUnitVectors(Y, dir);
			o.rotateY(cap); o.rotateZ(penche);
			o.scale.setScalar(taille); o.updateMatrix(); tas.setMatrixAt(i, o.matrix);
		});
		tas.castShadow = tas.receiveShadow = true;
		/* Une instance n'a pas de boîte à elle : le tout reste toujours dessiné. */
		tas.frustumCulled = false;
		planete.add(tas);
	}
	const dir = (t, u) => lieu(t, u, 0);
	function* planter(planete) {
		const h = hasard(41), pierre = matiere({ grain: .7, trait: .3 }), bois = matiere({ grain: .3 }), flore = matiere({ grain: .22, double: true });
		const poser = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; planete.add(o); };
		poser(chemin().fondre(), bois);
		yield;
		/* Les pagodes, choisies à la main : derrière le chemin, ou assez loin devant pour ne jamais cacher le cube. */
		const temples = [[.75, .86, .26], [1.62, -.34, .3], [2.75, -.52, .33], [3.5, .84, .27], [4.75, -.56, .3], [5.95, -.42, .36]].map(([t, u, taille]) => ({ p: dir(t, u), taille, cap: t * 2, fond: .0 }));
		semer(planete, pagode(), temples, bois);
		yield;
		/* On sème au hasard sur toute la boule ; la place prise par le chemin, les pagodes et le jardin est laissée libre. */
		const pris = temples.map((s) => ({ p: s.p, r: .17 })), libre = (p, r, marge) => vide(p) > marge * (p.z > route(Math.atan2(p.x, p.y)) ? 1.25 : 1) && pris.every((q) => q.p.distanceTo(p) > q.r + r);
		const semis = (n, essais, r, marge, garde, faire) => { const s = []; for (let i = 0; i < essais && s.length < n; i += 1) { const z = 2 * h() - 1, a = h() * 2 * PI, w = Math.sqrt(1 - z * z), p = new V(w * Math.cos(a), w * Math.sin(a), z); if (jardin(p) > JARDIN + .05 && libre(p, r, marge) && garde(p)) { pris.push({ p, r }); s.push(faire(p)); } } return s; };
		const massif = (p) => fbm(p.x * 1.7 + 3, p.y * 1.7 + 8, p.z * 1.7, 2);
		const erables = [...semis(24, 1400, .11, .28, (p) => massif(p) < .53, (p) => ({ p, taille: .2 + h() * .13, cap: h() * 6.3, penche: (h() - .5) * .3 })), { p: dir(0, PI / 2 - .3), taille: .34, cap: 1, penche: .1 }];
		const pins = semis(18, 1400, .1, .27, () => true, (p) => ({ p, taille: .18 + h() * .1, cap: h() * 6.3, penche: (h() - .5) * .3 }));
		const rocs = semis(110, 3600, .055, .25, (p) => massif(p) > .47 || h() < .12, (p) => ({ p, taille: .12 + h() * .12 + .2 * Math.max(0, massif(p) - .5) + .06 * Math.min(1, vide(p)), cap: h() * 6.3, penche: (h() - .5) * .35, fond: .015 }));
		/* Les rochers du jardin, trois, au milieu des cercles du râteau. */
		for (const [t, d, taille] of CabDecor.PIERRES) rocs.push({ p: dir(t, PI / 2 - d), taille, cap: t * 3, fond: .01 });
		for (const g of [0, 1, 2]) semer(planete, rocher(3 + g), rocs.filter((_, i) => i % 3 === g), pierre);
		yield;
		for (const g of [0, 1]) semer(planete, erable(11 + g), erables.filter((_, i) => i % 2 === g), flore);
		yield;
		semer(planete, pin(23), pins, flore);
	}

	/* Les rochers du jardin de sable : leur angle, leur distance au milieu, leur taille ; la matière du sol trace ses cercles autour (planete.js). */
	return { PIERRES: [[.6, .13, .1], [2.9, .2, .07], [4.6, .1, .055]], planter, feuille };
})();
