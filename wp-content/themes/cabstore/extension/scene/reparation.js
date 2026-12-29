/*
 * La réparation en 3D : le téléphone s'ouvre, pièce par pièce. Une pièce touchée sort du rang ; son nom, relié par un trait, la touche aussi. Testée, elle dit si elle va bien. Le total suit (ko.js).
 */
window.KoSceneReparation = (o) => {
	const boite = o.racine.querySelector('.ko__plateau'), p = KoPlateau(boite, { teinte: getComputedStyle(boite).color });
	if (!p) return;
	const { ressort } = KoPlateau, groupe = new THREE.Group(), k = ressort(0, 7, 1.05), pose = ressort(0, 13, 1), tourne = ressort(0, 60, .9), droit = ressort(0, 34, 1), penche = [ressort(0, 40), ressort(0, 40)], sorties = {};
	const fils = o.racine.querySelector('.ko__fils'), noms = new Map([...o.racine.querySelectorAll('[data-piece]')].filter((b) => b.offsetWidth).map((b) => [b.dataset.piece, b])), traits = new Map([...noms.keys()].map((n) => { const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.innerHTML = '<path/><circle r="3"/>'; fils.append(g); return [n, g]; }));
	let sort = 1, tour = .7, tel = null, S = 1, SF = 1, X = 0, Y = 0, geste = null, montre = false; p.scene.add(groupe);
	async function construire(m) {
		const signe = await KoSigne(m.allure.signe, m.marque); if (m !== o.modele) return;
		if (tel) { groupe.remove(tel.tout); tel.tout.traverse((x) => x.geometry?.dispose()); tel.ecran.map.dispose(); }
		tel = KoTelephone({ ...m.allure, finesse: o.doigt ? .8 : 1, signe }); const t = new THREE.CanvasTexture(KoFond(720, 1500, { teinte: m.allure.teinte, cadre: tel.cadre })); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; tel.ecran.map = t; groupe.add(tel.tout); p.reveiller();
		/* Le milieu de ce qui s'ouvre, au milieu du tour. */
		tel.tout.position.z = -.22;
	}
	/* sort, tour : sur un écran étroit, on sort et on tourne moins, pour ne jamais passer sous les noms. Où sort une pièce choisie : de côté, hors de la pile. */
	/* choix.face : le téléphone vient droit devant, plus près, pour qu'on touche son écran (o.surEcran : [x, y, l, h], où il est dans la boîte, et s'il est posé). */
	/* choix.ouvert : faux, le téléphone se referme et se redresse. */
	const ouvert = () => Number(o.choix.ouvert !== false);
	const SORTIE = { ecran: [-.12, 0], batterie: [.3, 0], carte: [-.3, 0], son: [-.26, -.06], charge: [.1, -.26], photo: [.3, .06], dos: [-.2, 0] };
	for (const n of Object.keys(SORTIE)) sorties[n] = ressort(0, 60, .72);
	o.sur((c, avant, qui) => { if (avant.modele !== c.modele) construire(o.modele); for (const n in sorties) sorties[n].vers = c.pieces.includes(n) ? 1 : 0; if (montre) k.vers = pose.vers = ouvert(); droit.vers = Number(Boolean(c.face)); if (c.face) tourne.vers = penche[0].vers = penche[1].vers = 0; p.reveiller(); });

	/* La pièce sous le doigt : la plus proche dont la plaque est traversée. */
	function sous(e) {
		let pres = null; if (!tel) return null;
		for (const n of Object.keys(SORTIE)) { const q = tel.pieces[n], { o: a, d } = p.rayon(e, q.groupe), t = -a.z / d.z; if (t < 0 || (pres && t > pres.t)) continue; const x = a.x + d.x * t, y = a.y + d.y * t; if (q.zones.some(([cx, cy, l, h]) => Math.abs(x - cx) < l / 2 && Math.abs(y - cy) < h / 2)) pres = { t, n }; }
		return pres?.n;
	}
	boite.addEventListener('pointerdown', (e) => { if (!e.button) { geste = { x: e.clientX, loin: 0, de: tourne.vers }; if (e.pointerType === 'mouse') boite.setPointerCapture(e.pointerId); } });
	boite.addEventListener('pointermove', (e) => {
		if (droit.vers) return;
		if (e.pointerType === 'mouse') { const b = boite.getBoundingClientRect(); penche[0].vers = ((e.clientX - b.left) / b.width - .5) * .16; penche[1].vers = ((e.clientY - b.top) / b.height - .5) * .1; }
		if (geste) { geste.loin = Math.max(geste.loin, Math.abs(e.clientX - geste.x)); if (geste.loin > 6) tourne.vers = Math.max(-.7, Math.min(tour, geste.de + (e.clientX - geste.x) * .005)); } p.reveiller();
	});
	boite.addEventListener('pointerup', (e) => { if (geste && geste.loin < 7) { const n = sous(e); if (n) o.basculer(n); } geste = null; });
	boite.addEventListener('pointercancel', () => { geste = null; }); boite.addEventListener('pointerleave', () => { penche[0].vers = penche[1].vers = 0; p.reveiller(); });

	/* Les noms, en colonne au bord droit, dans l'ordre du démontage : ils ne bougent jamais (Clément, 27/12/2026, 23 h 41). Un trait part du coin de chaque pièce, le même à tous les angles. */
	const v = new THREE.Vector3(); let bords = null;
	function relier() {
		if (!bords) { const r = boite.getBoundingClientRect(); bords = new Map([...noms].map(([n, b]) => { const c = b.getBoundingClientRect(); return [n, [c.left - r.left, c.top - r.top + c.height / 2]]; })); }
		const t = Math.max(0, Math.min(1, (k.x - .6) / .35)); fils.style.opacity = t; fils.setAttribute('viewBox', `0 0 ${p.l} ${p.h}`);
		for (const [n, b] of noms) { const [x, y] = p.pixel(tel.appui(n, v)), g = traits.get(n), [bx, by] = bords.get(n), coude = Math.max(x + 6, bx - 14 - Math.abs(by - y) * .6); g.children[0].setAttribute('d', `M${x} ${y}L${coude} ${y}L${bx - 12} ${by}L${bx - 4} ${by}`); g.children[1].setAttribute('cx', x); g.children[1].setAttribute('cy', y); g.setAttribute('class', b.getAttribute('aria-pressed') === 'true' ? 'est-pris' : ''); }
	}
	p.surVue = (vu) => { if (!vu || montre) return; montre = true; pose.vers = ouvert(); setTimeout(() => { k.vers = ouvert(); p.reveiller(); }, p.calme ? 0 : 420); p.reveiller(); };
	/* o.milieu : au centre, faute de noms à côté ; o.mots : un titre au-dessus, le téléphone descend. */
	p.cadrer = (l, h) => { const large = 2 * 3 * Math.tan(12 * Math.PI / 180), A = l / h, couche = A > 1.05 && l > 459; SF = Math.min(large * .86, large * A * 1.6); S = Math.min(large * (couche || !o.mots ? .46 : .35), large * A * (couche ? .46 : o.mots ? .37 : .48)); X = noms.size ? -large * A * (couche ? .02 : .18)  : o.milieu ? 0 : large * A * .14; Y = (couche ? -.015 : o.mots ? -.14 : -.02) * large; [sort, tour] = couche ? [1, .7] : [.3, .15]; bords = null; };
	p.vivre = (dt) => {
		if (!tel) return false; let b = false; for (const r of [k, pose, tourne, droit, ...penche, ...Object.values(sorties)]) b = r.pas(dt, p.calme) || b;
		for (const n in sorties) { const q = tel.pieces[n], s = sorties[n].x * Math.min(1, Math.max(0, k.x * 1.6 - .6)) * sort; q.dx = SORTIE[n][0] * s; q.dy = SORTIE[n][1] * s; }
		tel.ouvrir(k.x); const t = pose.x, f = droit.x, mele = (a, c) => a + (c - a) * t;
		groupe.position.set(X, Y * (1 - f) - (o.libre ?? 0) * f, 0); groupe.scale.setScalar(mele(S * 1.5 * (1 - f) + SF * f, S)); groupe.rotation.set(mele(.06 * (1 - f), -1.02) + penche[1].x, mele(-.4 * (1 - f), 0), mele(0, .5) + tourne.x + penche[0].x);
		groupe.updateMatrixWorld(true); p.camera.updateMatrixWorld(); relier(); o.surEcran?.(lieu(), f > .998 && t < .002 && k.x < .002); return b;
	};
	function lieu() {
		const e = tel.pieces.ecran.groupe, [x, y, l, h] = tel.cadre, au = (u, w) => p.pixel(e.localToWorld(new THREE.Vector3((u - .5) * tel.LE, (.5 - w) * tel.HE, .0052))), a = au(x, y), c = au(x + l, y + h);
		return [a[0], a[1], c[0] - a[0], c[1] - a[1]];
	}
	construire(o.modele); for (const n in sorties) sorties[n].vers = o.choix.pieces.includes(n) ? 1 : 0; o.racine.classList.add('est-3d'); p.cadrer(p.l, p.h); p.reveiller();
	o.scene = { p, k, pose };
};
