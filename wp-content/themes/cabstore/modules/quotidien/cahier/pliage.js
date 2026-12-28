/*
 * Le moteur de pliage : une seule feuille, des plis donnés en données (origamis.js), et la feuille à tout instant, exacte. Rien n'est animé à la main, le papier ne s'étire jamais.
 *   const p = CabPliage(modele, { contour, coin })     contour : celui de la feuille à plat, sinon celui du modèle ; coin : la droite de son coin corné, s'il y en a un
 *   p.plier(k)                              k de 0 (à plat) à 1 (l'objet fini) ; écrit p.points, p.normales, p.papier (la place sur la feuille, dans ses unités), p.bords (la distance à chaque pli), p.nombre
 *   p.contours                              les faces telles qu'elles sont à cet instant, chacune par ses coins [x, y, z] : les vrais bords du papier, et rien d'autre
 *   p.vue ; p.centre                        comment le tourner et où est son milieu, à cet instant ; p.plis : tous les plis, à plat, [x, y, x, y, bord] ; p.duree, en secondes
 * Une face garde sa place dans la feuille, sa place une fois pliée (x, y) et son rang dans l'épaisseur (z) : ce qui est devant est positif. Un pli coupe les faces le long d'une droite et tourne ce qui est à sa gauche ;
 * à mi-chemin il est dans l'espace, fini il est de nouveau à plat, un rang au-dessus. Les couches se croisent donc seulement là où un vrai papier le ferait : jamais.
 *   pli      { ligne: [a, b], vers: 1 | -1, angle, quoi, nomme, milieu }      vers nous, ou derrière ; angle : 180 s'il n'est pas dit ; milieu : ce pli sépare le devant (qui reste) du derrière ; dessus : il retombe par-dessus tout, pas seulement sur ce qu'il quitte
 *   rentre   { pivot, dos, angle, quoi, nomme }                        le bout d'une pointe, retourné entre ses deux côtés (le cou de la grue) ; dos : vers où va son arête
 *   base     {}                                                        les deux grands plis en croix rentrés d'un coup : le carré, ou la tente
 *   petale   { pointe, charniere, cote, nomme }                        la pointe de devant se lève, ses deux côtés rentrent
 *   etoile   { angle }                                                 les quatre pointes se creusent ensemble
 *   quoi     { cote: 1 | -1, noms: […], sauf: […] }                    les faces concernées ; sans lui, toutes
 */
window.CabPliage = (modele, { contour: papier = modele.papier, coin } = {}) => {
	const D = Math.PI / 180, FIN = .0006, MAX = 900, RIEN = 1e-7;
	const borner = (x) => Math.min(1, Math.max(0, x)), doux = (t) => t * t * t * (t * (6 * t - 15) + 10), melange = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
	const moins = (a, b) => a.map((x, i) => x - b[i]), long = (a) => Math.hypot(...a), unite = (a) => { const l = long(a) || 1; return a.map((x) => x / l); }, croix = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
	/* Un déplacement rigide : trois colonnes, puis l'origine. */
	const agir = (m, [x, y, z]) => (m ? [0, 1, 2].map((i) => m[0][i] * x + m[1][i] * y + m[2][i] * z + m[3][i]) : [x, y, z]);
	const enchainer = (a, b) => { if (!a) return b; if (!b) return a; const o = agir(a, [0, 0, 0]); return [...b.slice(0, 3).map((c) => moins(agir(a, c), o)), agir(a, b[3])]; };
	const repere = (a, b, c) => { const u = unite(moins(b, a)), n = unite(croix(u, moins(c, a))); return [u, croix(n, u), n, a]; };
	const inverse = ([u, v, w, o]) => { const t = [0, 1, 2].map((i) => [u[i], v[i], w[i]]); return [...t, [u, v, w].map((c) => -(c[0] * o[0] + c[1] * o[1] + c[2] * o[2]))]; };
	/* Celui qui porte trois points sur trois autres. */
	const porter = (de, vers) => enchainer(repere(...vers), inverse(repere(...de)));
	const autour = ([ax, ay, az], [bx, by], angle) => { const u = unite([bx - ax, by - ay, 0]), c = Math.cos(angle), s = Math.sin(angle), tourne = (v) => { const p = croix(u, v), d = (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) * (1 - c); return v.map((x, i) => x * c + p[i] * s + u[i] * d); }, r = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(tourne), a = [ax, ay, az]; return [...r, moins(a, agir([...r, [0, 0, 0]], a))]; };

	const cote = (p, [a, b]) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
	const miroir = (p, [a, b]) => { const u = unite(moins(b, a)), x = p[0] - a[0], y = p[1] - a[1], d = 2 * (x * u[0] + y * u[1]); return [a[0] + d * u[0] - x, a[1] + d * u[1] - y, ...p.slice(2)]; };
	/* Ce qu'un contour garde à gauche d'une droite (sens 1), ou à droite (-1). */
	function garder(q, ligne, sens) {
		const l = long(moins(ligne[1], ligne[0])), r = [];
		q.forEach((a, i) => { const b = q[(i + 1) % q.length], u = cote(a, ligne) * sens / l, v = cote(b, ligne) * sens / l; if (u >= -RIEN) r.push(a); if ((u > RIEN && v < -RIEN) || (u < -RIEN && v > RIEN)) r.push(melange(a, b, u / (u - v))); });
		let aire = 0;
		for (let i = 2; i < r.length; i += 1) aire += (r[i - 1][0] - r[0][0]) * (r[i][1] - r[0][1]) - (r[i - 1][1] - r[0][1]) * (r[i][0] - r[0][0]);
		return Math.abs(aire) > 1e-6 ? r : null;
	}
	const couper = (faces, ligne, quoi = () => true) => faces.flatMap((f) => (quoi(f) ? [1, -1].flatMap((s) => { const q = garder(f.q, ligne, s); return q ? [{ ...f, q }] : []; }) : [f]));
	const milieu = (f) => [0, 1].map((i) => f.q.reduce((t, p) => t + p[i], 0) / f.q.length);
	const choisi = (quoi) => (f) => !quoi || ((!quoi.cote || f.z * quoi.cote > 0) && (!quoi.noms || quoi.noms.includes(f.nom)) && !quoi.sauf?.includes(f.nom));
	/* Une face qui bouge : à plat si le geste est fini, dans l'espace sinon. */
	const plate = (f, lignes, z) => ({ ...f, z, s: lignes.length % 2 ? -f.s : f.s, q: f.q.map((p) => lignes.reduce(miroir, p)) });
	const poser = (f, m) => ({ ...f, m: enchainer(f.m, m) });

	const GESTES = {
		pli(faces, { ligne, vers = 1, angle = 180, quoi, nomme, milieu: moitie, dessus }, k) {
			const oui = choisi(quoi), bouge = (f) => oui(f) && cote(milieu(f), ligne) > 0, tous = couper(faces, ligne, oui), z = tous.filter(bouge).map((f) => f.z * vers), haut = Math.max(...(dessus ? tous.map((f) => f.z * vers) : z)), rangs = haut - Math.min(...z) + 2;
			const fini = k === 1 && angle === 180, m = fini ? null : autour([...ligne[0], (haut + .5) * FIN * vers], ligne[1], angle * k * D * vers);
			return tous.map((f) => { if (!bouge(f)) return fini && moitie ? { ...f, z: f.z + 99 } : f; const g = nomme ? { ...f, nom: nomme } : f; return fini ? plate(g, [ligne], (haut + (Math.max(...z) - f.z * vers + 1) / rangs) * vers - (moitie ? 99 : 0)) : poser(g, m); });
		},
		/* Le coin corné de la feuille se rouvre : fini, il n'en reste rien. */
		corne(faces, { ligne }, k) { return k === 1 ? faces : couper(faces, ligne).map((f) => (cote(milieu(f), ligne) > 0 ? poser(f, autour([...ligne[0], .5 * FIN], ligne[1], 174 * (1 - k) * D)) : f)); },
		rentre(faces, { pivot, dos, angle, quoi, nomme }, k) {
			if (!k) return faces;
			const a = angle * k * D, u = [dos[0] * Math.cos(a) - dos[1] * Math.sin(a), dos[0] * Math.sin(a) + dos[1] * Math.cos(a)], l = [pivot, [pivot[0] + u[0], pivot[1] + u[1]]], ligne = angle < 0 ? l : l.reverse(), oui = choisi(quoi), bouge = (f) => oui(f) && cote(milieu(f), ligne) > 0, tous = couper(faces, ligne, oui);
			const bornes = [1, -1].map((s) => { const z = tous.filter((f) => bouge(f) && f.z * s > 0).map((f) => f.z * s); return [Math.min(...z), Math.max(...z)]; });
			return tous.map((f) => { if (!bouge(f)) return f; const s = Math.sign(f.z), [bas, haut] = bornes[s > 0 ? 0 : 1]; return plate(nomme ? { ...f, nom: nomme } : f, [ligne], s * bas * (1 - (f.z * s - bas + 1) / (haut - bas + 2))); });
		},
		/* La feuille en croix, son milieu en haut : devant et derrière restent plans, les deux côtés se cassent en deux et rentrent entre eux. Un seul angle règle tout. */
		base(faces, _, k) {
			const O = [0, 0], R = Math.SQRT1_2, tous = [[[-1, -1], [1, 1]], [[-1, 1], [1, -1]], [[-1, 0], [1, 0]]].reduce((t, l) => couper(t, l), faces), t = k * Math.PI / 2, c = Math.cos(t), s = Math.sin(t), q = 2 * s / (1 + s * s), p = (1 - s * s) / (1 + s * s);
			const bord = (g, d) => [g * R, d * c * R, -s * R], fond = [[0, 0, 0], bord(-1, -1), bord(1, -1)], droit = inverse(porter([[0, 0, 0], [-R, -R, 0], [R, -R, 0]], fond));
			return tous.map((f) => {
				const [x, y] = milieu(f), g = x < 0 ? -1 : 1, d = y < 0 ? -1 : 1, franc = Math.abs(y) > Math.abs(x);
				/* Un coin déjà replié derrière la feuille se retrouve à l'intérieur. */
				const dedans = .3 * f.z;
				if (franc && d < 0) return { ...f, z: 2 + dedans, nom: 'devant' };
				const nom = franc ? 'derriere' : g < 0 ? 'gauche' : 'droite', z = franc ? -2 - dedans : -d;
				if (k === 1) return { ...plate(f, franc ? [[[-1, 0], [1, 0]]] : d < 0 ? [[O, [g, -1]]] : [[[-1, 0], [1, 0]], [O, [g, -1]]], z), nom };
				const m = porter([[0, 0, 0], [g * R, d * R, 0], franc ? [-g * R, d * R, 0] : [g, 0, 0]], [[0, 0, 0], bord(g, d), franc ? bord(-g, d) : [g * p, 0, -q]]);
				return { ...f, z, nom, m: enchainer(droit, m) };
			});
		},
		petale(faces, { pointe: C, charniere: [A, B], cote: s = 1, nomme }, k) {
			const oui = (f) => f.z * s > 0, hier = [A, B].map((h) => [C, h]), tous = [...hier, [A, B]].reduce((t, l, i) => couper(t, l, (f) => oui(f) && (i < 2 || Math.abs(f.z) === 2)), faces), n = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], t = k * Math.PI, haut = long(moins(C, n)), e = unite(moins(C, n)), demi = long(moins(A, n)), g = haut * Math.cos(t / 2);
			const plein = (p, z = 0) => [p[0], p[1], z], leve = [n[0] + e[0] * haut * Math.cos(t), n[1] + e[1] * haut * Math.cos(t), haut * Math.sin(t) * s];
			return tous.map((f) => {
				if (!oui(f)) return f;
				const p = milieu(f), i = hier.findIndex(([, h], j) => cote(p, hier[j]) * cote(n, hier[j]) < 0), dehors = i >= 0, front = Math.abs(f.z) === 2, sous = cote(p, [A, B]) * cote(C, [A, B]) > 0;
				if (!dehors && !(front && sous)) return f;
				const h = [A, B][dehors ? i : 0], nom = front ? nomme : f.nom, charniere = [A, B];
				if (k === 1) return { ...plate(f, dehors ? (front ? [hier[i], charniere] : [hier[i]]) : [charniere], (dehors ? (front ? 4 : 2.5) : 3) * s), nom };
				if (!dehors) return { ...poser(f, porter([plein(C), plein(A), plein(B)], [leve, plein(A), plein(B)])), nom };
				/* Le coin du bord : à la même distance de la charnière et des deux pointes, la levée et celle qui reste. */
				const [mx, my] = miroir([0, 0], [[-demi, 0], [0, g]]), u = unite(moins(n, h)), f2 = [e[0] * Math.cos(t / 2), e[1] * Math.cos(t / 2), Math.sin(t / 2) * s], coin = [n[0] + u[0] * mx + f2[0] * my, n[1] + u[1] * mx + f2[1] * my, f2[2] * my], avant = miroir(n, hier[i]);
				return { ...poser(f, porter([plein(C), plein(h), plein(avant)], [front ? leve : plein(C), plein(h), coin])), nom };
			});
		},
		/* Une étoile à quatre branches : les diagonales en arêtes, les axes en creux, le milieu de chaque bord rentré dessous. */
		etoile(faces, { angle }, k) {
			if (!k) return faces;
			const H = 2 - Math.SQRT2, a = angle * k * D, c = Math.cos(a), s = Math.sin(a), axes = [[1, 0], [0, 1], [-1, 0], [0, -1]];
			/* Le creux : à 45 degrés de chacune des deux arêtes voisines, sous leur plan. */
			const t = s * (Math.SQRT2 + c) / (1 + s * s), p = Math.sqrt(1 - t * t);
			const lignes = [[[-1, -1], [1, 1]], [[-1, 1], [1, -1]], [[-1, 0], [1, 0]], [[0, -1], [0, 1]]];
			let tous = lignes.reduce((f, l) => couper(f, l), faces);
			for (const [x, y] of axes) for (const g of [-1, 1]) { const h = [x * H, y * H], coin = [x - y * g, y + x * g]; tous = couper(tous, [h, coin], (f) => { const [u, v] = milieu(f); return u * x + v * y > 0 && Math.abs(u * x + v * y) >= Math.abs(u * y - v * x) && (u * -y + v * x) * g > 0; }); }
			return tous.map((f) => {
				const [u, v] = milieu(f), [x, y] = axes.reduce((m, q) => (u * q[0] + v * q[1] > u * m[0] + v * m[1] ? q : m)), g = Math.sign(-u * y + v * x), C = [x - y * g, y + x * g], creux = [x * H, y * H], dedans = (Math.abs(-u * y + v * x)) * (1 - H) > (u * x + v * y - H) * 1;
				const C3 = [C[0] * c, C[1] * c, -s * Math.SQRT2], D3 = [(x + y * g) * c, (y - x * g) * c, -s * Math.SQRT2], H3 = [x * p * H, y * p * H, -t * H];
				if (dedans) return poser(f, porter([[0, 0, 0], [...creux, 0], [...C, 0]], [[0, 0, 0], H3, C3]));
				/* Le milieu du bord : dans le plan de symétrie, à (1 - H) du creux et à 1 de la pointe. */
				const n = melange(C3, D3, .5), w = long(moins(C3, n)), r2 = 1 - w * w, r1 = (1 - H) ** 2, d = moins(n, H3), l = long(d), dd = d.map((q) => q / l), h = (r1 - r2 + l * l) / (2 * l), b = Math.sqrt(Math.max(0, r1 - h * h)), cc = unite(moins(C3, D3)), nn = croix(cc, dd), sg = nn[2] < 0 ? 1 : -1, M3 = H3.map((q, i) => q + dd[i] * h + nn[i] * b * sg);
				return { ...poser(f, porter([[x, y, 0], [...creux, 0], [...C, 0]], [M3, H3, C3])), z: 0 };
			});
		},
	};

	/* Les rangs redeviennent des entiers, devant et derrière. */
	function ranger(faces) { const r = [...new Set(faces.map((f) => +f.z.toFixed(6)))].sort((a, b) => a - b), n = r.filter((z) => z < 0).length, m = new Map(r.map((z, i) => [z, z > 0 ? i - n - (r.includes(0) ? 1 : 0) + 1 : z < 0 ? i - n : 0])); return faces.map((f) => ({ ...f, z: m.get(+f.z.toFixed(6)) })); }
	const faire = (faces, etape, k) => etape.gestes.reduce((f, g) => GESTES[g.fait](f, g, g.apres ? doux(borner((k - g.apres) / (1 - g.apres))) : doux(k)), faces);
	const etapes = coin ? [{ temps: .5, gestes: [{ fait: 'corne', ligne: coin }] }, ...modele.etapes] : modele.etapes, etats = [[{ q: papier.map((p) => [...p, ...p]), z: 0, s: 1, m: null, nom: '' }]];
	for (const e of etapes) etats.push(ranger(faire(etats.at(-1), e, 1)));
	const boite = (faces) => { const p = faces.flatMap((f) => f.q.map((q) => agir(f.m, [q[0], q[1], f.z * FIN]))); return [0, 1, 2].map((i) => { const v = p.map((x) => x[i]); return (Math.min(...v) + Math.max(...v)) / 2; }); };
	const centres = etats.map((f, i) => (i && etapes[i - 1].centre) || boite(f)), vues = [[0, 0, 0], ...etapes.map((e) => e.vue ?? null)];
	vues.forEach((v, i) => { if (!v) vues[i] = vues[i - 1]; });
	const duree = etapes.reduce((t, e) => t + e.temps, 0);
	let fin = 0;
	const bornes = etapes.map((e) => { const a = fin; fin += e.temps / duree; return [a, fin]; });

	const points = new Float32Array(MAX * 9), normales = new Float32Array(MAX * 9), surPapier = new Float32Array(MAX * 6), bords = new Float32Array(MAX * 12), bords2 = new Float32Array(MAX * 12);
	const p = { points, normales, papier: surPapier, bords, bords2, nombre: 0, duree, vue: [0, 0, 0], centre: [0, 0, 0], etapes: bornes, plier, plis: [] };
	function plier(k) {
		let i = bornes.findIndex(([, b]) => k < b);
		if (i < 0) i = etapes.length;
		const t = i === etapes.length ? 0 : borner((k - bornes[i][0]) / (bornes[i][1] - bornes[i][0])), faces = (t || !i) && i < etapes.length ? faire(etats[i], etapes[i], t) : etats[i];
		p.vue = t ? melange(vues[i], vues[i + 1], doux(t)) : vues[i]; p.centre = t ? melange(centres[i], centres[i + 1], doux(t)) : centres[i]; p.faces = faces; p.contours = [];
		let n = 0;
		for (const f of faces) {
			const q = f.q, o = agir(f.m, [0, 0, 0]), v = moins(agir(f.m, [0, 0, f.s]), o), pts = q.map((x) => agir(f.m, [x[0], x[1], f.z * FIN])), dist = (a) => q.map((b, j) => { const c = q[(j + 1) % q.length]; return Math.abs(cote(a, [b, c])) / (long([c[0] - b[0], c[1] - b[1]]) || 1); }), ds = q.map(dist);
			p.contours.push(pts);
			for (let j = 2; j < q.length && n < MAX; j += 1, n += 1) [0, j - 1, j].forEach((w, m) => {
				const a = (n * 3 + m) * 3; points.set(pts[w], a); normales.set(v, a); surPapier.set([q[w][2], q[w][3]], (n * 3 + m) * 2);
				for (let e = 0; e < 8; e += 1) (e < 4 ? bords : bords2)[(n * 3 + m) * 4 + e % 4] = e < q.length ? ds[w][e] : 9;
			});
		}
		p.nombre = n * 3;
		return p;
	}
	/* Tous les plis, relus à plat dans l'objet fini : ce que l'hologramme trace. */
	const vus = new Set(), droit = ([a, b], [c, d]) => papier.some((u, i) => { const v = papier[(i + 1) % papier.length], l = long(moins(v, u)); return [[a, b], [c, d]].every((x) => Math.abs(cote(x, [u, v])) / l < 1e-4); });
	for (const f of etats.at(-1)) f.q.forEach((a, i) => { const b = f.q[(i + 1) % f.q.length], cle = [a, b].map((x) => x.slice(2, 4).map((y) => y.toFixed(3)).join()).sort().join('|'); if (vus.has(cle)) return; vus.add(cle); p.plis.push([a[2], a[3], b[2], b[3], droit(a.slice(2, 4), b.slice(2, 4))]); });
	plier(0);
	return p;
};
