/*
 * Le casse-tête 3 × 3, héros des Jeux : vingt-six petits cubes, un seul dessin (chacun a sa matrice, encre.js › blocs).
 *   CabCube(cote)      { corps, tourner(axe, rang, quart, vif), couronne(ciel, tours), melanger(n), resoudre(), vivre(dt), naitre(k), deplier(k, places), occupe, mele }   corps se pose où l'on veut, centré sur son milieu
 *   deplier(k, places)      ses vingt-six petits cubes quittent leur place pour d'autres : k, de 0, le cube, à 1, tous arrivés ; places : une par petit cube, dans le repère de corps, { p, q, e }
 * Sa démarche est dans marche.js.
 */
window.CabCube = (cote) => {
	const { maille, matiere, hasard } = CabEncre, P = cote / 3, V = THREE.Vector3, corps = new THREE.Group(), Q = () => new THREE.Object3D().quaternion;
	/* Six couleurs à nous, celles du papier et de l'encre : vermillon, ivoire, indigo, jade, ocre, cerisier. */
	const TEINTES = { '1,0': '#d8331c', '-1,0': '#e79a93', '1,1': '#f6eedd', '-1,1': '#e2a32c', '1,2': '#27468f', '-1,2': '#2c7a5b' }, NOIR = new THREE.Color('#1c1917').toArray();
	const M = corps.matrix.constructor, blocs = [], matrices = Array.from({ length: 26 }, () => new M()), tout = { p: [], n: [], c: [], b: [], i: [] };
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
		const base = tout.p.length / 3, rang = blocs.length;
		tout.p.push(...p); tout.n.push(...n); tout.c.push(...c); index.forEach((x) => tout.i.push(x + base));
		for (let i = 0; i < p.length / 3; i += 1) tout.b.push(rang);
		const o = new THREE.Object3D();
		o.position.set(...ou.map((x) => x * P));
		o.ou = new V(...ou);
		/* La face peinte qu'il montrera, s'il quitte le cube : jamais un côté noir. Un coin en a trois : chacun la sienne, les teintes se mêlent. */
		const peintes = [0, 1, 2].filter((k) => ou[k]), k = peintes[rang % peintes.length];
		o.face = new V(...[0, 1, 2].map((x) => (x === k ? ou[k] : 0)));
		blocs.push(o);
	}
	for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) if (x || y || z) petit([x, y, z]);
	const forme = maille(tout.p, tout.c, tout.i), Nombres = forme.attributes.normal.constructor;
	forme.attributes.normal.array.set(tout.n);
	forme.setAttribute('bloc', new Nombres(Float32Array.from(tout.b), 1));
	const peau = new THREE.Mesh(forme, matiere({ grain: .1, clair: .3, blocs: matrices }));
	peau.frustumCulled = false; peau.receiveShadow = true;
	/* Son ombre est celle d'un bloc plein : l'œil n'y voit pas les fentes, et l'écran a vingt-cinq dessins de moins. */
	const ombre = new THREE.Mesh(new THREE.BoxGeometry(cote * .93, cote * .93, cote * .93), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
	ombre.castShadow = true;
	corps.add(peau, ombre);
	/* ailleurs : où ils vont, quand ils ne sont plus un cube. Chacun part à son tour, passe au large, et se pose. */
	let ailleurs = null, ecart = 0;
	const brin = new THREE.Object3D(), lisse = (x) => x * x * (3 - 2 * x);
	const ecrire = () => blocs.forEach((b, i) => {
		if (!ailleurs) { if (ecart) { brin.position.copy(b.position).multiplyScalar(1 + ecart); brin.quaternion.copy(b.quaternion); brin.scale.copy(b.scale); brin.updateMatrix(); matrices[i].copy(brin.matrix); return; } b.updateMatrix(); matrices[i].copy(b.matrix); return; }
		const { p, q, e } = ailleurs.places[i], k = lisse(Math.max(0, Math.min(1, ailleurs.k * 1.6 - i / 25 * .6))), large = Math.sin(k * Math.PI) * cote * .7, a = i * 2.4;
		brin.position.copy(b.position).lerp(p, k); brin.position.x += Math.cos(a) * large; brin.position.z += Math.sin(a) * large;
		brin.quaternion.copy(b.quaternion).slerp(q, k); brin.scale.setScalar(b.scale.x + (e - b.scale.x) * k); brin.updateMatrix(); matrices[i].copy(brin.matrix);
	});
	function deplier(k, places) { if (!k && !ailleurs) return; ailleurs = k ? { k, places } : null; ombre.scale.setScalar(Math.max(1e-3, 1 - k * 1.5)); ecrire(); }
	/* En l'air, ses petits cubes s'écartent les uns des autres, puis se rassemblent. k : de combien, 0 pour un cube entier. */
	function ecarter(k) { if (k === ecart) return; ecart = k; ecrire(); }
	/* faits : les quarts de tour qui l'ont mélangé ; les défaire, à rebours, le résout. */
	const h = hasard(19), faits = [], file = [], AXES = [new V(1, 0, 0), new V(0, 1, 0), new V(0, 0, 1)], q = Q();
	let geste = null;
	const DUREE = { calme: .55, vif: .15 };
	function lancer({ axe, rang, quart, vif, defait, muet }) {
		/* Un tour complet ne mélange rien. */
		if (defait) faits.pop(); else if (!muet) faits.push({ axe, rang, quart });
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
		ecrire();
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
	/* Content, il fait tourner sa couronne : la tranche tournée vers le ciel ; ciel : [axe, sens]. */
	const couronne = ([axe, sens], tours = 4) => { for (let i = 0; i < tours; i += 1) file.push({ axe, rang: sens, quart: sens, vif: true, muet: true }); };
	function melanger(n) { for (let i = 0; i < n; i += 1) lancer({ axe: i % 3, rang: Math.floor(h() * 3) - 1, quart: h() < .5 ? -1 : 1 }), vivre(9); }
	/* Il se matérialise : ses vingt-six blocs arrivent de loin, l'un après l'autre, et s'emboîtent. k : de 0, rien, à 1, entier. */
	function naitre(k) {
		corps.visible = k > 0;
		blocs.forEach((b, i) => {
			const x = Math.max(0, Math.min(1, k * 1.8 - i / blocs.length * .8)), e = 1 - (1 - x) ** 3, a = (1 - e) * 5 + i;
			/* Chacun tombe en spirale, et claque à sa place : un rien trop loin, puis juste. */
			b.scale.setScalar(Math.max(1e-3, Math.min(1, x * 2.2) * (1 + .22 * Math.sin(x * Math.PI)))); b.position.copy(b.ou).multiplyScalar(P * (1 + (1 - e) * 5));
			b.position.x += Math.cos(a) * (1 - e) * cote * 2.6; b.position.z += Math.sin(a) * (1 - e) * cote * 2.6; b.position.y += (1 - e) * cote * 3;
		});
		ombre.scale.setScalar(Math.max(1e-3, k)); ecrire();
	}
	ecrire();
	return { corps, blocs, deplier, ecarter, tourner, couronne, resoudre, melanger, vivre, naitre, get occupe() { return !!geste || file.length > 0; }, get reste() { return (file.length + (geste ? 1 : 0)) * DUREE.vif; }, get mele() { return faits.length; }, hasard: h };
};
