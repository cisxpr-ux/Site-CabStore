/*
 * La casse du verre, vraie : chaque éclat a sa pente, il prend la lumière quand le téléphone tourne.
 *   const v = KoVerre({ l, h, finesse, fond })     fond : la toile de l'écran, ou rien (un dos)
 *   v.casser(x, y)              un choc, de 0 à 1 depuis le haut gauche ; il s'ouvre en un tiers de seconde
 *   v.rayer(x, y)               le doigt passe : une rayure suit ; v.lever() la termine
 *   v.reparer()                 le verre redevient net
 *   v.vivre(dt)                 avance le choc ; rend vrai s'il faut redessiner
 *   v.chocs, v.rayures          combien de chocs ; la longueur rayée, en hauteurs d'écran
 *   v.image, v.pentes, v.traits les trois textures : l'image dérangée, la pente de chaque éclat, les arêtes blanches sur noir
 */
window.KoVerre = ({ l = 560, h = 1172, finesse = 1, fond = null }) => {
	const W = Math.round(l * finesse), Z = Math.round(h * finesse), toile = () => Object.assign(document.createElement('canvas'), { width: W, height: Z }), PLAT = 'rgb(128,128,255)';
	const suite = (g) => () => (g = (g * 16807) % 2147483647) / 2147483647, texture = (c, couleur) => { const t = new THREE.CanvasTexture(c); if (couleur) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
	const net = { image: () => { const c = toile(), p = c.getContext('2d'); if (fond) p.drawImage(fond, 0, 0, W, Z); return c; }, pentes: () => { const c = toile(), p = c.getContext('2d'); p.fillStyle = PLAT; p.fillRect(0, 0, W, Z); return c; }, traits: () => { const c = toile(), p = c.getContext('2d'); p.fillStyle = '#000'; p.fillRect(0, 0, W, Z); return c; } };
	const NOMS = fond ? ['image', 'pentes'] : ['traits', 'pentes'], vue = {}, encre = {}, pose = {}, tex = {};
	for (const n of NOMS) { vue[n] = net[n](); encre[n] = vue[n].getContext('2d'); pose[n] = net[n](); tex[n] = texture(vue[n], n !== 'pentes'); }
	const recopier = (n, source) => { encre[n].setTransform(1, 0, 0, 1, 0, 0); encre[n].drawImage(source, 0, 0); tex[n].needsUpdate = true; };
	let chocs = 0, rayures = 0, choc = null, dernier = null;

	/* Un choc : des rayons cassés, des anneaux incomplets, et entre eux des éclats. */
	function briser(cx, cy, graine) {
		const r = suite(graine), portee = Z * .6, n = 13 + Math.floor(r() * 5), rang = [0, .012, .034, .072, .135, .23, .37, .58], apres = {}, c = {};
		for (const nom of NOMS) { apres[nom] = toile(); c[nom] = apres[nom].getContext('2d'); c[nom].drawImage(pose[nom], 0, 0); }
		const angles = Array.from({ length: n }, (_, i) => (i + (r() - .5) * .7) / n * Math.PI * 2), dernierRang = angles.map(() => 4 + Math.floor(r() * 4)), point = angles.map((a) => { let g = a; return rang.map((k) => { g += (r() - .5) * .16; const d = k * portee * (.8 + r() * .42); return [cx + Math.cos(g) * d, cy + Math.sin(g) * d]; }); });
		const chemin = (p, liste) => { p.beginPath(); liste.forEach(([a, b], i) => (i ? p.lineTo(a, b) : p.moveTo(a, b))); };
		for (let i = 0; i < n; i += 1) for (let k = 0; k < Math.min(dernierRang[i], dernierRang[(i + 1) % n]); k += 1) {
			const j = (i + 1) % n, force = 1 - k / rang.length, coins = [point[i][k], point[j][k], point[j][k + 1], point[i][k + 1]];
			/* Un éclat se fend parfois en deux. */
			for (const eclat of k > 0 && r() > .45 ? [[coins[0], coins[1], coins[2]], [coins[0], coins[2], coins[3]]] : [coins]) {
				const px = (r() - .5) * 2 * (.16 + force * .3), py = (r() - .5) * 2 * (.16 + force * .3), p = c.pentes;
				chemin(p, eclat); p.closePath(); p.fillStyle = `rgb(${128 + px * 127 | 0},${128 + py * 127 | 0},${Math.sqrt(Math.max(0, 1 - px * px - py * py)) * 127 + 128 | 0})`; p.fill();
				if (!c.image) continue;
				const q = c.image; q.save(); chemin(q, eclat); q.closePath(); q.clip();
				q.drawImage(pose.image, px * 46 * finesse * force, py * 46 * finesse * force);
				q.fillStyle = r() > .5 ? `rgba(255,255,255,${.02 + r() * .13 * force})` : `rgba(4,8,20,${r() * .3 * force})`; q.fillRect(0, 0, W, Z); q.restore();
			}
		}
		/* Les arêtes : un trait sombre, son reflet blanc ; de plus en plus fines en s'éloignant. */
		const arete = (liste, large, clair) => { for (const nom of NOMS) { const p = c[nom]; p.lineJoin = 'round'; p.lineCap = 'round'; if (nom === 'pentes') { if (large < 1.4) continue; chemin(p, liste); p.strokeStyle = r() > .5 ? 'rgb(218,150,196)' : 'rgb(40,110,196)'; p.lineWidth = large * 1.3 * finesse; p.stroke(); continue; } if (nom === 'image') { p.save(); p.translate(finesse, 1.2 * finesse); chemin(p, liste); p.strokeStyle = `rgba(0,4,14,${clair * .7})`; p.lineWidth = large * 1.5 * finesse; p.stroke(); p.restore(); } chemin(p, liste); p.strokeStyle = `rgba(255,255,255,${clair})`; p.lineWidth = large * finesse; p.stroke(); } };
		const tordre = ([a, b], [x, y]) => { const g = [[a, b]], pas = 3; for (let i = 1; i < pas; i += 1) { const t = i / pas, e = (r() - .5) * Math.hypot(x - a, y - b) * .12; g.push([a + (x - a) * t - (y - b) / Z * e * 3, b + (y - b) * t + (x - a) / Z * e * 3]); } g.push([x, y]); return g; };
		point.forEach((p, i) => {
			for (let k = 0; k < dernierRang[i]; k += 1) arete(tordre(p[k], p[k + 1]), 2.1 - k * .22, .95 - k * .07);
			/* Le bout d'un rayon court seul, et se partage. */
			const bouts = r() > .35 ? 1 + (r() > .7) : 0;
			for (let b = 0; b < bouts; b += 1) { let [x, y] = p[dernierRang[i]], cap = angles[i] + (b ? .5 : 0); const file = [[x, y]]; for (let s = 0, m = 3 + r() * 9; s < m; s += 1) { cap += (r() - .5) * .55; x += Math.cos(cap) * Z * .035; y += Math.sin(cap) * Z * .035; file.push([x, y]); } arete(file, .9, .7); }
			for (let k = 1; k < rang.length; k += 1) if (k <= Math.min(dernierRang[i], dernierRang[(i + 1) % n]) && r() > (k < 3 ? .06 : .36)) arete(tordre(p[k], point[(i + 1) % n][k]), k < 3 ? 1.5 : 1.1, .86 - k * .06);
		});
		/* Le cœur : du verre en poudre. */
		for (const nom of NOMS) if (nom !== 'pentes') { const p = c[nom]; for (let i = 0; i < 90; i += 1) { const a = r() * 7, d = r() ** 2 * portee * .045; p.fillStyle = `rgba(255,255,255,${.3 + r() * .6})`; p.beginPath(); p.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, (.6 + r() * 1.8) * finesse, 0, 7); p.fill(); } }
		return apres;
	}
	const finir = () => { if (!choc) return; for (const n of NOMS) { pose[n] = choc.apres[n]; recopier(n, pose[n]); } choc = null; };
	/* Une rayure : un faisceau de traits fins, qui tremblent. */
	const FAISCEAU = [[0, 1.5, .85], [3.2, .8, .5], [-2.6, .7, .45], [6, .5, .3]];
	return {
		tex, get chocs() { return chocs; }, get rayures() { return rayures; },
		casser(x, y, graine = 1 + Math.floor(Math.random() * 1e6)) { finir(); chocs += 1; choc = { x: x * W, y: y * Z, t: 0, apres: briser(x * W, y * Z, graine) }; },
		rayer(x, y) {
			finir(); const ici = [x * W, y * Z];
			if (dernier) { const [a, b] = dernier, d = Math.hypot(ici[0] - a, ici[1] - b); if (d < 3) return; rayures += d / Z; const nx = -(ici[1] - b) / d, ny = (ici[0] - a) / d, e = Math.random();
				for (const n of NOMS) for (const p of [encre[n], pose[n].getContext('2d')]) { p.lineCap = 'round'; for (const [ecart, large, clair] of FAISCEAU) { const k = (ecart + (e - .5)) * finesse; p.beginPath(); p.moveTo(a + nx * k, b + ny * k); p.lineTo(ici[0] + nx * k, ici[1] + ny * k); p.lineWidth = large * finesse * (n === 'pentes' ? 1.6 : 1); p.strokeStyle = n === 'pentes' ? `rgb(${128 + nx * 90 | 0},${128 + ny * 90 | 0},190)` : `rgba(255,255,255,${clair * .8})`; p.stroke(); } tex[n].needsUpdate = true; } }
			dernier = ici;
		},
		lever() { dernier = null; },
		reparer() { choc = null; chocs = rayures = 0; dernier = null; for (const n of NOMS) { pose[n] = net[n](); recopier(n, pose[n]); } },
		vivre(dt, calme) {
			if (!choc) return false;
			choc.t += dt / .34; if (calme || choc.t >= 1) { finir(); return true; }
			const rayon = (1 - (1 - choc.t) ** 3) * Math.hypot(W, Z);
			for (const n of NOMS) { const p = encre[n]; p.save(); p.beginPath(); p.arc(choc.x, choc.y, rayon, 0, 7); p.clip(); p.drawImage(choc.apres[n], 0, 0); p.restore(); tex[n].needsUpdate = true; }
			return true;
		},
	};
};
