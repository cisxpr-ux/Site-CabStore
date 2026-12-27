/*
 * La réparation en 3D : le téléphone s'ouvre, pièce par pièce. Une pièce touchée sort du rang ; son nom, relié par un trait, la touche aussi. Testée, elle dit si elle va bien. Le total suit (ko.js).
 */
window.KoSceneReparation = (o) => {
	const boite = o.racine.querySelector('.ko__plateau'), p = KoPlateau(boite, { teinte: getComputedStyle(o.racine).getPropertyValue('--ko-vif') });
	if (!p) return;
	const { ressort } = KoPlateau, groupe = new THREE.Group(), k = ressort(0, 7, 1.05), pose = ressort(0, 13, 1), tourne = ressort(0, 60, .9), penche = [ressort(0, 40), ressort(0, 40)], sorties = {}, aide = o.racine.querySelector('[data-aide]');
	const fils = o.racine.querySelector('.ko__fils'), noms = new Map([...o.racine.querySelectorAll('[data-piece]')].map((b) => [b.dataset.piece, b])), traits = new Map([...noms.keys()].map((n) => { const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.innerHTML = '<path/><circle r="3"/>'; fils.append(g); return [n, g]; }));
	let sort = 1, tel = null, S = 1, X = 0, Y = 0, geste = null, montre = false; p.scene.add(groupe);
	async function construire(m) {
		const signe = await KoSigne(m.allure.signe, m.marque); if (m !== o.modele) return;
		if (tel) { groupe.remove(tel.tout); tel.tout.traverse((x) => x.geometry?.dispose()); tel.ecran.map.dispose(); }
		tel = KoTelephone({ ...m.allure, finesse: o.doigt ? .8 : 1, signe }); const t = new THREE.CanvasTexture(KoFond(720, 1500, { teinte: m.allure.teinte, cadre: tel.cadre })); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; tel.ecran.map = t; groupe.add(tel.tout); p.reveiller();
		/* Le milieu de ce qui s'ouvre, au milieu du tour. */
		tel.tout.position.z = -.22;
	}
	/* Où sort une pièce choisie : de côté, hors de la pile ; à peine, sur un écran étroit, pour ne jamais passer sous les noms. */
	const SORTIE = { ecran: [-.12, 0], batterie: [.3, 0], carte: [-.3, 0], son: [-.26, -.06], charge: [.1, -.26], photo: [.3, .06], dos: [-.2, 0] };
	for (const n of Object.keys(SORTIE)) sorties[n] = ressort(0, 60, .72);
	o.sur((c, avant, qui) => { if (avant.modele !== c.modele) construire(o.modele); for (const n in sorties) sorties[n].vers = c.pieces.includes(n) ? 1 : 0; if (qui) aide.classList.add('est-dit'); p.reveiller(); });

	/* La pièce sous le doigt : la plus proche dont la plaque est traversée. */
	function sous(e) {
		let pres = null; if (!tel) return null;
		for (const n of Object.keys(SORTIE)) { const q = tel.pieces[n], { o: a, d } = p.rayon(e, q.groupe), t = -a.z / d.z; if (t < 0 || (pres && t > pres.t)) continue; const x = a.x + d.x * t, y = a.y + d.y * t; if (q.zones.some(([cx, cy, l, h]) => Math.abs(x - cx) < l / 2 && Math.abs(y - cy) < h / 2)) pres = { t, n }; }
		return pres?.n;
	}
	boite.addEventListener('pointerdown', (e) => { if (!e.button) { geste = { x: e.clientX, loin: 0, de: tourne.vers }; if (e.pointerType === 'mouse') boite.setPointerCapture(e.pointerId); } });
	boite.addEventListener('pointermove', (e) => {
		if (e.pointerType === 'mouse') { const b = boite.getBoundingClientRect(); penche[0].vers = ((e.clientX - b.left) / b.width - .5) * .16; penche[1].vers = ((e.clientY - b.top) / b.height - .5) * .1; }
		if (geste) { geste.loin = Math.max(geste.loin, Math.abs(e.clientX - geste.x)); if (geste.loin > 6) tourne.vers = Math.max(-.7, Math.min(.7, geste.de + (e.clientX - geste.x) * .005)); } p.reveiller();
	});
	boite.addEventListener('pointerup', (e) => { if (geste && geste.loin < 7) { const n = sous(e); if (n) o.basculer(n); } geste = null; });
	boite.addEventListener('pointercancel', () => { geste = null; }); boite.addEventListener('pointerleave', () => { penche[0].vers = penche[1].vers = 0; p.reveiller(); });

	/* Les noms, en colonne au bord droit, dans l'ordre où leurs pièces se présentent ; un trait va de l'un à l'autre. */
	const v = new THREE.Vector3(); let bords = null, ordre = '';
	function relier() {
		const vus = [...noms].map(([n, b]) => { const [x, y] = p.pixel(tel.appui(n, v)); return { n, b, x, y }; }).sort((a, b) => a.y - b.y), cle = vus.map((q) => q.n).join();
		if (!bords || cle !== ordre) { ordre = cle; vus.forEach((q, i) => { q.b.style.order = i; }); const r = boite.getBoundingClientRect(); bords = new Map([...noms].map(([n, b]) => { const c = b.getBoundingClientRect(); return [n, [c.left - r.left, c.top - r.top + c.height / 2]]; })); }
		const t = Math.max(0, Math.min(1, (k.x - .6) / .35)); fils.style.opacity = t; fils.setAttribute('viewBox', `0 0 ${p.l} ${p.h}`);
		for (const q of vus) { const g = traits.get(q.n), [bx, by] = bords.get(q.n), coude = Math.max(q.x + 6, bx - 14 - Math.abs(by - q.y) * .6); g.children[0].setAttribute('d', `M${q.x} ${q.y}L${coude} ${q.y}L${bx - 12} ${by}L${bx - 4} ${by}`); g.children[1].setAttribute('cx', q.x); g.children[1].setAttribute('cy', q.y); g.setAttribute('class', q.b.getAttribute('aria-pressed') === 'true' ? 'est-pris' : ''); }
	}
	p.surVue = (vu) => { if (!vu || montre) return; montre = true; pose.vers = 1; setTimeout(() => { k.vers = 1; p.reveiller(); }, p.calme ? 0 : 420); p.reveiller(); };
	p.cadrer = (l, h) => { const large = 2 * 3 * Math.tan(12 * Math.PI / 180), A = l / h; S = Math.min(large * .5, large * A * (A > 1.05 ? .46 : .56)); X = -large * A * (A > 1.05 ? .02 : .18); Y = (A > 1.05 ? -.015 : .012) * large; sort = A > 1.05 ? 1 : .3; bords = null; };
	p.vivre = (dt) => {
		if (!tel) return false; let b = false; for (const r of [k, pose, tourne, ...penche, ...Object.values(sorties)]) b = r.pas(dt, p.calme) || b;
		for (const n in sorties) { const q = tel.pieces[n], s = sorties[n].x * Math.min(1, Math.max(0, k.x * 1.6 - .6)) * sort; q.dx = SORTIE[n][0] * s; q.dy = SORTIE[n][1] * s; }
		tel.ouvrir(k.x); const t = pose.x, mele = (a, c) => a + (c - a) * t;
		groupe.position.set(X, Y, 0); groupe.scale.setScalar(S * mele(1.5, 1)); groupe.rotation.set(mele(.06, -1.02) + penche[1].x, mele(-.4, 0) + 0, mele(0, .5) + tourne.x + penche[0].x);
		groupe.updateMatrixWorld(true); p.camera.updateMatrixWorld(); relier(); return b;
	};
	construire(o.modele); for (const n in sorties) sorties[n].vers = o.choix.pieces.includes(n) ? 1 : 0; o.racine.classList.add('est-3d'); p.cadrer(p.l, p.h); p.reveiller();
	o.scene = { p, k, pose };
};
