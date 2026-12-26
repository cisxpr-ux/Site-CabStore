/*
 * Les volumes de l'étagère, à normales lissées : ce que three.js ne donne pas dans trois.js, en petit.
 *   dalle(contour, e, b)            une plaque épaisse de e, au bord arrondi de b ; son contour vient de rond() ou de trait()
 *   face(contour)                   une face plate, son image étalée dessus
 *   tour(profil)                    un profil [rayon, hauteur], de bas en haut, tourné autour de l'axe y
 *   balayage(chemin, section, …)    une section glissée le long d'un chemin plan : un arceau, un bracelet, un coussinet
 *   volume(p, n, uv, index)         un volume donné par ses points, ses normales, son image et ses triangles
 *   unir([...])                     plusieurs volumes en un seul : une matière, un dessin
 */
window.CabVolumes = (() => {
	/* trois.js n'exporte pas ces deux classes : on les prend à la boîte, qui en hérite. */
	const Geometrie = Object.getPrototypeOf(THREE.BoxGeometry);
	const Nombres = new THREE.BoxGeometry().attributes.position.constructor;
	const Q = Math.PI / 2;

	/* Chaque triangle est retourné du côté de ses normales : les constructeurs n'ont pas à compter les sens. */
	function geometrie(p, n, uv, index) {
		for (let i = 0; i < index.length; i += 3) {
			const [a, b, c] = [index[i] * 3, index[i + 1] * 3, index[i + 2] * 3];
			const u = [p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]], v = [p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]];
			const x = u[1] * v[2] - u[2] * v[1], y = u[2] * v[0] - u[0] * v[2], z = u[0] * v[1] - u[1] * v[0];
			if (x * (n[a] + n[b] + n[c]) + y * (n[a + 1] + n[b + 1] + n[c + 1]) + z * (n[a + 2] + n[b + 2] + n[c + 2]) < 0) [index[i + 1], index[i + 2]] = [index[i + 2], index[i + 1]];
		}
		const g = new Geometrie();
		g.setAttribute('position', new Nombres(p, 3));
		g.setAttribute('normal', new Nombres(n, 3));
		g.setAttribute('uv', new Nombres(uv, 2));
		g.setIndex(index);
		return g;
	}

	/* Un contour : des points et leurs normales vers le dehors, dans le sens inverse des aiguilles. r : un rayon, ou quatre (haut droit, haut gauche, bas gauche, bas droit). */
	function rond(l, h, r, pas = 14) {
		const rayons = Array.isArray(r) ? r : [r, r, r, r];
		return rayons.flatMap((rayon, i) => {
			const cx = (i === 0 || i === 3 ? 1 : -1) * (l / 2 - rayon), cy = (i < 2 ? 1 : -1) * (h / 2 - rayon);
			return Array.from({ length: pas + 1 }, (_, k) => {
				const a = (i + k / pas) * Q, nx = Math.cos(a), ny = Math.sin(a);
				return { x: cx + nx * rayon, y: cy + ny * rayon, nx, ny };
			});
		});
	}
	/* Un contour libre, courbe fermée qui passe près de ses points. */
	function trait(points, pas = 8) {
		const n = points.length, tout = [];
		for (let i = 0; i < n; i += 1) {
			const [a, b, c, d] = [0, 1, 2, 3].map((k) => points[(i + k) % n]);
			for (let k = 0; k < pas; k += 1) {
				const t = k / pas, w = [(1 - t) ** 3, 3 * t ** 3 - 6 * t * t + 4, -3 * t ** 3 + 3 * t * t + 3 * t + 1, t ** 3].map((v) => v / 6);
				const v = [-((1 - t) ** 2), 3 * t * t - 4 * t, -3 * t * t + 2 * t + 1, t * t];
				const s = (q, j) => a[j] * q[0] + b[j] * q[1] + c[j] * q[2] + d[j] * q[3];
				const dx = s(v, 0), dy = s(v, 1), long = Math.hypot(dx, dy) || 1;
				tout.push({ x: s(w, 0), y: s(w, 1), nx: dy / long, ny: -dx / long });
			}
		}
		return tout;
	}
	const etaler = (contour) => {
		const xs = contour.map((c) => c.x), ys = contour.map((c) => c.y), x = Math.min(...xs), y = Math.min(...ys), l = Math.max(...xs) - x, h = Math.max(...ys) - y;
		return (a, b) => [(a - x) / l, (b - y) / h];
	};
	const remplir = (points) => [...new THREE.ShapeGeometry(new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)))).index.array];

	function face(contour) {
		const uv = etaler(contour), points = contour.map((c) => [c.x, c.y]);
		return geometrie(points.flatMap(([x, y]) => [x, y, 0]), points.flatMap(() => [0, 0, 1]), points.flatMap(([x, y]) => uv(x, y)), remplir(points));
	}
	function dalle(contour, e, b, pas = 6) {
		const p = [], n = [], uvs = [], index = [], uv = etaler(contour), N = contour.length, profil = [];
		for (let i = 0; i <= pas; i += 1) { const a = i / pas * Q; profil.push([b * (1 - Math.sin(a)), e / 2 - b * (1 - Math.cos(a)), Math.sin(a), Math.cos(a)]); }
		profil.push(...profil.map(([i, z, r, k]) => [i, -z, r, -k]).reverse());
		const bord = (retrait) => contour.map((c) => [c.x - c.nx * retrait, c.y - c.ny * retrait]);
		profil.forEach(([retrait, z, r, k]) => bord(retrait).forEach(([x, y], i) => { p.push(x, y, z); n.push(contour[i].nx * r, contour[i].ny * r, k); uvs.push(...uv(x, y)); }));
		for (let j = 0; j < profil.length - 1; j += 1) for (let i = 0; i < N; i += 1) { const a = j * N + i, c = j * N + (i + 1) % N; index.push(a, c, a + N, c, c + N, a + N); }
		const plat = bord(b), dedans = remplir(plat);
		for (const cote of [1, -1]) {
			const debut = p.length / 3;
			plat.forEach(([x, y]) => { p.push(x, y, cote * e / 2); n.push(0, 0, cote); uvs.push(...uv(x, y)); });
			index.push(...dedans.map((i) => i + debut));
		}
		return geometrie(p, n, uvs, index);
	}

	/* Une ligne brisée, ses normales à droite du sens de marche : douces, sauf aux angles francs où le point se dédouble. */
	function lisser(points, ferme) {
		const n = points.length, cotes = [];
		for (let i = 0; i < (ferme ? n : n - 1); i += 1) { const [a, b] = [points[i], points[(i + 1) % n]], dx = b[0] - a[0], dy = b[1] - a[1], long = Math.hypot(dx, dy) || 1; cotes.push([dy / long, -dx / long, long]); }
		const rend = [];
		for (let i = 0; i < (ferme ? n + 1 : n); i += 1) {
			const avant = cotes[i - 1] ?? (ferme ? cotes.at(-1) : null), apres = cotes[i % cotes.length] && (ferme || i < cotes.length) ? cotes[i % cotes.length] : null, [x, y] = points[i % n];
			if (avant && apres && avant[0] * apres[0] + avant[1] * apres[1] > .74) { const nx = avant[0] + apres[0], ny = avant[1] + apres[1], l = Math.hypot(nx, ny); rend.push([x, y, nx / l, ny / l]); }
			else { if (avant) rend.push([x, y, avant[0], avant[1]]); if (apres) rend.push([x, y, apres[0], apres[1]]); }
		}
		return rend;
	}
	/* Un quart de rond dans un profil, de l'angle a à l'angle b. */
	const arc = (cx, cy, r, a, b, pas = 8) => Array.from({ length: pas + 1 }, (_, i) => { const g = a + (b - a) * i / pas; return [cx + Math.cos(g) * r, cy + Math.sin(g) * r]; });

	function tour(profil, tranches = 48) {
		const p = [], n = [], uv = [], index = [], ligne = lisser(profil), N = ligne.length;
		const long = ligne.reduce((s, c, i) => { s.push(i ? s[i - 1] + Math.hypot(c[0] - ligne[i - 1][0], c[1] - ligne[i - 1][1]) : 0); return s; }, []);
		for (let k = 0; k <= tranches; k += 1) { const a = k / tranches * 4 * Q, c = Math.cos(a), s = Math.sin(a); ligne.forEach(([r, y, nr, ny], i) => { p.push(r * c, y, r * s); n.push(nr * c, ny, nr * s); uv.push(k / tranches, long[i] / long.at(-1)); }); }
		for (let k = 0; k < tranches; k += 1) for (let i = 0; i < N - 1; i += 1) { const a = k * N + i; index.push(a, a + 1, a + N, a + 1, a + N + 1, a + N); }
		return geometrie(p, n, uv, index);
	}

	/* chemin : des points dans le plan xy. section : des points [en travers, le long de z], fermée, en sens inverse des aiguilles. echelle(t) : ce que la section devient le long du chemin. */
	function balayage(chemin, section, { ferme = false, echelle = () => [1, 1] } = {}) {
		const p = [], n = [], uv = [], index = [], tranche = lisser(section, true), N = tranche.length, M = chemin.length;
		const rang = (i) => ferme ? (i + M) % M : Math.max(0, Math.min(M - 1, i));
		const total = ferme ? M + 1 : M;
		for (let k = 0; k < total; k += 1) {
			const c = chemin[rang(k)], a = chemin[rang(k - 1)], b = chemin[rang(k + 1)], long = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / long, ty = (b[1] - a[1]) / long;
			const [sa, sb] = echelle(k / (total - 1));
			tranche.forEach(([u, v, nu, nv], i) => { p.push(c[0] + ty * u * sa, c[1] - tx * u * sa, v * sb); n.push(ty * nu, -tx * nu, nv); uv.push(k / (total - 1), i / (N - 1)); });
		}
		for (let k = 0; k < total - 1; k += 1) for (let i = 0; i < N - 1; i += 1) { const a = k * N + i; index.push(a, a + 1, a + N, a + 1, a + N + 1, a + N); }
		if (!ferme) for (const k of [0, M - 1]) {
			const debut = p.length / 3, a = chemin[rang(k - 1)], b = chemin[rang(k + 1)], long = Math.hypot(b[0] - a[0], b[1] - a[1]), sens = k ? 1 : -1;
			for (let i = 0; i < N; i += 1) { const j = (k * N + i) * 3; p.push(p[j], p[j + 1], p[j + 2]); n.push(sens * (b[0] - a[0]) / long, sens * (b[1] - a[1]) / long, 0); uv.push(0, 0); if (i > 1) index.push(debut, debut + i - 1, debut + i); }
		}
		return geometrie(p, n, uv, index);
	}

	function unir(volumes) {
		const p = [], n = [], uv = [], index = [];
		for (const g of volumes) {
			const debut = p.length / 3, a = g.attributes;
			for (const [liste, valeurs] of [[p, a.position.array], [n, a.normal.array], [uv, a.uv.array]]) for (const v of valeurs) liste.push(v);
			if (g.index) for (const i of g.index.array) index.push(i + debut); else for (let i = 0; i < a.position.count; i += 1) index.push(i + debut);
		}
		return geometrie(p, n, uv, index);
	}
	/* Une forme percée, d'épaisseur e, posée de z = 0 à z = e. */
	const percee = (contour, trou, e) => {
		const chemin = (c, T) => new T(c.map((k) => new THREE.Vector2(k.x, k.y))), s = chemin(contour, THREE.Shape);
		s.holes.push(chemin([...trou].reverse(), THREE.Path));
		return new THREE.ExtrudeGeometry(s, { depth: e, bevelEnabled: false });
	};
	return { volume: geometrie, rond, trait, face, dalle, arc, tour, balayage, unir, percee };
})();
