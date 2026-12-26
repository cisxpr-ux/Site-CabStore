/*
 * Le casse-tête 3 × 3 qui fait le tour de la planète, et la façon dont il roule.
 *   CabCube(cote)      { corps, tourner(axe, rang, quart), melanger(n), resoudre(), vivre(dt), naitre(k), occupe, mele }   vingt-six petits cubes ; corps se pose où l'on veut, centré sur son milieu
 *   CabRoule(cote)     la bascule : { avancer(dt, sauter), ecrire(corps), virer(sens), arret, vif, sens, angle, air }              sans glisser, de face en face, sur le chemin de relief.js
 * Le chemin est un grand cercle : tout se passe dans son plan. Il se parcourt dans les deux sens : reculer, c'est la même bascule dans un miroir. Au repos, le cube touche le sol par le milieu de sa face ; il bascule autour de son arête de devant, qui ne bouge pas,
 * jusqu'à ce que la face suivante rencontre le sol. S'il se pose un peu de travers sur une bosse, sa face roule sur elle, toujours sans glisser, jusqu'à son milieu.
 */
window.CabCube = (cote) => {
	const { maille, matiere, hasard } = CabEncre, P = cote / 3, V = THREE.Vector3, corps = new THREE.Group(), Q = () => new THREE.Object3D().quaternion;
	/* Six couleurs à nous, celles du papier et de l'encre : vermillon, ivoire, indigo, jade, ocre, cerisier. */
	const TEINTES = { '1,0': '#d8331c', '-1,0': '#e79a93', '1,1': '#f6eedd', '-1,1': '#e2a32c', '1,2': '#27468f', '-1,2': '#2c7a5b' }, NOIR = new THREE.Color('#1c1917').toArray();
	const bois = matiere({ grain: .1, clair: .3 });
	/* Un petit cube : un bloc noir aux bords ronds, et sur chaque face du dehors une pastille en relief, ronde aux coins elle aussi. */
	function petit(ou) {
		const p = [], n = [], c = [], index = [], N = 6, r = P * .26, ROND = cote * .17, d = P / 2 * .985;
		const surface = (axe, s, f) => {
			const a = p.length / 3, u = (axe + 1) % 3, v = (axe + 2) % 3;
			for (let i = 0; i <= N; i += 1) for (let j = 0; j <= N; j += 1) { const { q, m, t } = f(i, j, u, v); p.push(...q); n.push(...m); c.push(...t); }
			for (let i = 0; i < N; i += 1) for (let j = 0; j < N; j += 1) { const k = a + i * (N + 1) + j, l = k + N + 1; index.push(...(s > 0 ? [k, l, l + 1, k, l + 1, k + 1] : [k, l + 1, l, k, k + 1, l + 1])); }
		};
		/* Les pas se serrent sur les bords, là où ça tourne. */
		const pas = [-1, -.93, -.8, 0, .8, .93, 1];
		for (let axe = 0; axe < 3; axe += 1) for (const s of [-1, 1]) {
			surface(axe, s, (i, j, u, v) => {
				const q = [0, 0, 0]; q[axe] = s * d; q[u] = pas[i] * d; q[v] = pas[j] * d;
				const dedans = q.map((x) => Math.max(-(d - r), Math.min(d - r, x))), m = new V(...q.map((x, k) => x - dedans[k])).normalize().toArray();
				return { q: dedans.map((x, k) => x + m[k] * r), m, t: NOIR };
			});
			if (ou[axe] !== s) continue;
			const t = new THREE.Color(TEINTES[`${s},${axe}`]).toArray(), l = d * .86, rond = .3;
			surface(axe, s, (i, j, u, v) => {
				/* Le dernier rang de points descend dans le bloc : la pastille a une tranche. */
				const bord = i === 0 || j === 0 || i === N || j === N, a = Math.max(-1, Math.min(1, (i - N / 2) / (N / 2 - 1))), b = Math.max(-1, Math.min(1, (j - N / 2) / (N / 2 - 1)));
				const ca = Math.max(0, Math.abs(a) - 1 + rond), cb = Math.max(0, Math.abs(b) - 1 + rond), h = Math.hypot(ca, cb), k = h > rond ? rond / h : 1, q = [0, 0, 0], m = [0, 0, 0];
				q[u] = Math.sign(a) * (Math.min(Math.abs(a), 1 - rond) + ca * k) * l; q[v] = Math.sign(b) * (Math.min(Math.abs(b), 1 - rond) + cb * k) * l;
				q[axe] = s * (bord ? d * .98 : d + P * .035); m[axe] = s;
				return { q, m, t };
			});
		}
		/* Le casse-tête entier a ses coins et ses arêtes ronds (Clément, 26/12/2026, 20 h 59) : ce qui dépasse de la forme arrondie se couche dessus. */
		const dur = cote / 2 - ROND;
		for (let i = 0; i < p.length; i += 3) {
			const G = new V(...ou.map((x, k) => x * P + p[i + k])), dedans = new V(...G.toArray().map((x) => Math.max(-dur, Math.min(dur, x)))), v = G.clone().sub(dedans), trop = v.length() - ROND, m = new V(n[i], n[i + 1], n[i + 2]);
			if (v.toArray().filter((x) => Math.abs(x) > 1e-5).length < 2 || v.dot(m) < v.length() * .4) continue;
			const pastille = c[i] !== NOIR[0] || c[i + 1] !== NOIR[1];
			if (trop > 0) { v.setLength(ROND + (pastille ? P * .02 : -P * .015)); dedans.add(v).toArray().forEach((x, k) => { p[i + k] = x - ou[k] * P; }); }
			v.normalize().toArray().forEach((x, k) => { n[i + k] = x; });
		}
		const g = maille(p, c, index);
		n.forEach((x, i) => { g.attributes.normal.array[i] = x; });
		const o = new THREE.Mesh(g, bois);
		o.castShadow = o.receiveShadow = true;
		o.position.set(...ou.map((x) => x * P));
		o.ou = new V(...ou);
		corps.add(o);
		return o;
	}
	const blocs = [];
	for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) if (x || y || z) blocs.push(petit([x, y, z]));
	/* faits : les quarts de tour qui l'ont mélangé ; les défaire, à rebours, le résout. */
	const h = hasard(19), faits = [], file = [], AXES = [new V(1, 0, 0), new V(0, 1, 0), new V(0, 0, 1)], q = Q();
	let geste = null;
	const DUREE = { calme: .55, vif: .15 };
	function lancer({ axe, rang, quart, vif, defait }) {
		if (defait) faits.pop(); else faits.push({ axe, rang, quart });
		geste = { axe, quart, t: 0, duree: vif ? DUREE.vif : DUREE.calme, tranche: blocs.filter((b) => Math.round(b.ou.getComponent(axe)) === rang).map((b) => ({ b, de: b.quaternion.clone(), p: b.position.clone() })) };
	}
	function vivre(dt) {
		if (!geste && file.length) lancer(file.shift());
		if (!geste) return;
		geste.t += dt;
		const k = Math.min(1, geste.t / geste.duree), e = k * k * (3 - 2 * k), fini = k === 1;
		q.setFromAxisAngle(AXES[geste.axe], e * geste.quart * Math.PI / 2);
		for (const { b, de, p } of geste.tranche) {
			b.quaternion.copy(q).multiply(de); b.position.copy(p).applyQuaternion(q);
			if (fini) { b.ou.copy(b.position).divideScalar(P).round(); b.position.copy(b.ou).multiplyScalar(P); }
		}
		if (fini) geste = null;
	}
	const tourner = (axe, rang, quart, vif = false) => { file.push({ axe, rang, quart, vif }); };
	const auHasard = () => [Math.floor(h() * 3), Math.floor(h() * 3) - 1, h() < .5 ? -1 : 1];
	function resoudre() {
		file.length = 0;
		const suite = [...faits].reverse().map((f) => ({ ...f, quart: -f.quart, vif: true, defait: true }));
		/* Déjà résolu, il fait quand même son tour : deux gestes, puis leur contraire. */
		if (!suite.length) { const a = auHasard(), b = [(a[0] + 1) % 3, a[1], a[2]]; for (const [x, r, s] of [a, b]) suite.push({ axe: x, rang: r, quart: s, vif: true }); for (const [x, r, s] of [b, a]) suite.push({ axe: x, rang: r, quart: -s, vif: true, defait: true }); }
		file.push(...suite);
	}
	function melanger(n) { for (let i = 0; i < n; i += 1) lancer({ axe: i % 3, rang: Math.floor(h() * 3) - 1, quart: h() < .5 ? -1 : 1 }), vivre(9); }
	/* Il se matérialise : ses vingt-six blocs arrivent de loin, l'un après l'autre, et s'emboîtent. k : de 0, rien, à 1, entier. */
	function naitre(k) {
		corps.visible = k > 0;
		blocs.forEach((b, i) => { const e = 1 - (1 - Math.max(0, Math.min(1, k * 1.7 - i / blocs.length * .7))) ** 3; b.scale.setScalar(Math.max(1e-3, e)); b.position.copy(b.ou).multiplyScalar(P * (1 + (1 - e) * 6)); });
	}
	return { corps, tourner, resoudre, melanger, vivre, naitre, get occupe() { return !!geste || file.length > 0; }, get reste() { return (file.length + (geste ? 1 : 0)) * DUREE.vif; }, get mele() { return faits.length; }, hasard: h };
};

window.CabRoule = (cote) => {
	const D = cote / 2, Q = Math.PI / 2;
	/* 1 : en avant ; -1 : en arrière, le même chemin vu dans un miroir. */
	let sens = 1;
	const sol = (s) => CabRelief.sol(sens * s);
	/* Dans le plan du chemin : un point [avant, haut] ; a, la pente d'une face, positive quand elle descend. */
	const point = (s) => { const r = sol(s); return [r * Math.sin(s), r * Math.cos(s)]; }, pente = (s) => { const [a, b] = [point(s - .004), point(s + .004)]; return Math.atan2(a[1] - b[1], b[0] - a[0]); };
	const avant = (a) => [Math.cos(a), -Math.sin(a)], dessus = (a) => [Math.sin(a), Math.cos(a)], aller = (p, a, x, y = 0) => { const [f, u] = [avant(a), dessus(a)]; return [p[0] + f[0] * x + u[0] * y, p[1] + f[1] * x + u[1] * y]; };
	/* La pente se compte sans saut d'un tour à l'autre. */
	const pres = (a, b) => a + Math.round((b - a) / (4 * Q)) * 4 * Q;
	/* Où la face posée derrière l'arête e rencontre le sol en premier : sa pente, et la distance du point touché. */
	function toucher(e, s, a) {
		let mieux = { pente: Infinity, d: 0, s };
		for (let i = 2; i <= 60; i += 1) {
			const t = s + i / 60 * cote * 1.02, p = point(t), dx = p[0] - e[0], dy = p[1] - e[1], d = Math.hypot(dx, dy), m = pres(Math.atan2(-dy, dx), a);
			if (d > cote * .2 && d <= cote && m < mieux.pente) mieux = { pente: m, d, s: t };
		}
		return mieux;
	}
	const repos0 = (s) => ({ p: point(s), a: pente(s), s });
	let ici = repos0(5.7), pas = null, t = 0, etat = 'pose', attente = .6, saut = 0, vrille = 0;
	const ROULE = .46, POSE = .34, REBOND = .12;
	/* Le pas qui vient : l'arête, l'angle de la bascule, la pose d'arrivée, puis le petit roulis qui la recentre. */
	function preparer() {
		const e = aller(ici.p, ici.a, D), s = Math.atan2(e[0], e[1]), sur = ici.s + Math.atan2(Math.sin(s - ici.s), Math.cos(s - ici.s)), c = toucher(e, sur, ici.a), ecart = D - c.d;
		/* Dans un creux, se recentrer enfoncerait ses bords : il reste posé dessus. */
		const milieu = c.s + ecart / sol(c.s), m = point(milieu), creux = [-D, D].some((x) => { const q = aller(m, pente(milieu), x); return Math.hypot(...q) < sol(Math.atan2(...q)) - cote * .004; });
		return { e, angle: Q + c.pente - ici.a, a: c.pente, p: aller(e, c.pente, D), s: c.s, ecart: creux ? 0 : ecart, d: c.d, de: ici };
	}
	/* Le roulis d'une face sur la bosse : le point touché avance sur le sol autant que sur la face. */
	function bercer(k) {
		if (!pas.ecart) return { p: pas.p, a: pas.a, s: Math.atan2(pas.p[0], pas.p[1]) };
		const s = pas.s + pas.ecart * k / sol(pas.s), a = pas.a + (pres(pente(s), pas.a) - pas.a) * k;
		return { p: aller(point(s), a, D - (pas.d + pas.ecart * k)), a, s };
	}
	/* arret : il finit son pas et attend ; vif : il enchaîne, quelqu'un le conduit. angle : la bascule en cours, de 0 à un quart de tour et un peu plus ; quarts : les faces déjà passées. */
	const R = { arret: false, vif: false, angle: 0, quarts: 0, air: 0, pas: 0, get etat() { return etat; }, get sens() { return sens; }, get arete() { return pas?.e; }, get s() { return ici.s + (etat === 'roule' ? pas.angle && R.angle / pas.angle * cote * .96 : 0); } };
	const lisse = (k) => k * k * (3 - 2 * k);
	/* sauter : l'envie de sauter ; combien : le temps qu'il lui faut en l'air. Rend « pose » quand il vient de se poser, « touche » quand il retombe, « part » quand il s'élance. */
	R.avancer = (dt, sauter, combien) => {
		t += dt * (sauter && etat !== 'saute' ? 2 : 1);
		if (etat === 'roule') {
			/* Il se hisse sur son arête, puis tombe de tout son poids. */
			const k = Math.min(1, t / ROULE); R.angle = pas.angle * (.45 * lisse(k) + .55 * k ** 2.6);
			if (k < 1) return '';
			etat = 'pose'; t = 0; R.angle = pas.angle; attente = R.vif ? .05 : POSE; R.pas += 1;
			return 'pose';
		}
		if (etat === 'pose') {
			if (pas) {
				/* À peine un rebond, sur la même arête ; puis la face se cale. */
				if (t < REBOND) { const k = t / REBOND; R.angle = pas.angle - .05 * 4 * k * (1 - k); return ''; }
				if (R.angle) { R.angle = 0; R.quarts = (R.quarts + 1) % 4; }
				const k = Math.min(1, (t - REBOND) / .16); ici = bercer(lisse(k));
				if (k < 1) return '';
				ici = { ...ici, s: Math.atan2(ici.p[0], ici.p[1]) }; pas = null;
			}
			if (sauter) { etat = 'saute'; t = 0; saut = Math.max(1.35, combien); return 'part'; }
			if (t < attente || R.arret) return '';
			pas = preparer(); etat = 'roule'; t = 0; R.angle = 0;
			return '';
		}
		/* En l'air : une montée vive, un temps suspendu, une chute, deux petits rebonds. */
		const k = t / saut;
		if (k < 1) { R.air = (1 - Math.abs(2 * k - 1) ** 2.3) * 1.2; vrille = 4 * Q * lisse(Math.min(1, k * 1.04)); return ''; }
		const b = (t - saut) / .26, touche = R.air && b >= 0 && vrille; vrille = 0;
		R.air = b < 1 ? .13 * 4 * b * (1 - b) : 0;
		if (b >= 1) { etat = 'pose'; t = 0; attente = POSE * 1.6; }
		return touche ? 'touche' : '';
	};
	/* Faire demi-tour, une fois posé : le miroir se retourne, le cube ne bouge pas. */
	R.virer = (vers) => { if (vers === sens || pas || etat !== 'pose') return false; sens = vers; ici = { p: [-ici.p[0], ici.p[1]], a: -ici.a, s: -ici.s }; R.quarts = (4 - R.quarts) % 4; return true; };
	R.patienter = (temps) => { attente = Math.max(attente, t + temps); };
	/* La pose du cube : corps, l'objet à poser ; ses axes : x devant, y vers le ciel. */
	const Z = new THREE.Vector3(0, 0, 1), BIAIS = new THREE.Vector3(.35, .5, .8).normalize(), q = new THREE.Object3D().quaternion;
	R.ecrire = (corps) => {
		const roule = etat === 'roule' || (pas && R.angle), de = roule ? pas.de : ici, a = de.a + (roule ? R.angle : 0);
		/* Le milieu du cube : au-dessus de sa face, ou tourné autour de l'arête. */
		const m = roule ? aller(pas.e, a, -D, D) : aller(de.p, a, 0, D + R.air * cote);
		corps.position.set(sens * m[0], m[1], 0);
		corps.quaternion.setFromAxisAngle(Z, -a * sens);
		if (vrille) corps.quaternion.multiply(q.setFromAxisAngle(BIAIS, -vrille));
		corps.quaternion.multiply(q.setFromAxisAngle(Z, -R.quarts * Q * sens));
		return corps;
	};
	/* Quel axe du casse-tête pointe vers le ciel, et dans quel sens : au sol, seule une tranche couchée peut tourner sans mordre le chemin. */
	R.ciel = () => [[1, 1], [0, 1], [1, -1], [0, -1]][(sens * R.quarts + 4) % 4];
	return R;
};
