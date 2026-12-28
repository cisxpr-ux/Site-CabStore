/*
 * La reprise en 3D : on abîme le téléphone comme le sien. Un doigt posé le fissure là ; un doigt qui glisse le raye ; à côté de lui, il tourne ; sa touche de droite l'éteint. Le prix suit (ko.js).
 * Et dans l'autre sens : un état choisi dans la liste se dessine sur le téléphone, du bon côté.
 * La première fois, il montre seul ce qu'il sait faire : un choc, puis le verre se répare. Le premier geste l'arrête.
 */
window.KoSceneReprise = (o) => {
	const boite = o.racine.querySelector('.ko__plateau'), style = getComputedStyle(o.racine), p = KoPlateau(boite, { teinte: style.getPropertyValue('--ko-vif') });
	if (!p) return;
	const { ressort } = KoPlateau, POSE = { tour: -.36, pique: .07 }, aide = o.racine.querySelector('[data-aide]'), retourner = o.racine.querySelector('[data-retourner]'), remettre = o.racine.querySelector('[data-remettre]'), finesse = o.doigt ? .8 : 1, LT = 720, HT = 1500;
	const groupe = new THREE.Group(), tour = ressort(POSE.tour - 1.9, 42, .82), pique = ressort(.3, 60, .7), roule = ressort(0, 90, .5), z = ressort(-1.4, 60, .9), allume = ressort(1, 60), penche = [ressort(0, 40), ressort(0, 40)];
	let tel = null, faces = {}, dos = false, geste = null, montre = false, casse = false, demo = [], traits = [], X = 0, S = 1; p.scene.add(groupe);

	/* Des miettes de verre, qui sautent et retombent. */
	const N = 26, forme = new THREE.ShapeGeometry(new THREE.Shape([[0, .5], [-.4, -.4], [.5, -.25]].map(([a, b]) => new THREE.Vector2(a, b)))), miettes = new THREE.InstancedMesh(forme, new THREE.MeshStandardMaterial({ color: '#dfeaff', roughness: .05, metalness: .3, side: THREE.DoubleSide, transparent: true, opacity: .85 }), N), un = new THREE.Object3D(), vol = Array.from({ length: N }, () => null);
	miettes.frustumCulled = false; miettes.visible = false; groupe.add(miettes);
	const semer = (x, y, cote) => { miettes.visible = true; for (let i = 0; i < N; i += 1) { const a = Math.random() * 7, f = .1 + Math.random() * .5; vol[i] = { x, y, z: cote * .03, vx: Math.cos(a) * f, vy: Math.sin(a) * f + .25, vz: cote * (.25 + Math.random() * .7), a: Math.random() * 7, b: Math.random() * 7, w: 4 + Math.random() * 12, t: .006 + Math.random() * .018, age: 0 }; } };
	function voler(dt) {
		if (!miettes.visible) return false; let reste = false;
		vol.forEach((m, i) => { if (m && m.age < 1.1) { reste = true; m.age += dt; m.vy -= 2.3 * dt; m.x += m.vx * dt; m.y += m.vy * dt; m.z += m.vz * dt; m.a += m.w * dt; m.b += m.w * .7 * dt; un.position.set(m.x, m.y, m.z); un.rotation.set(m.a, m.b, 0); un.scale.setScalar(m.t * Math.min(1, (1.1 - m.age) * 4)); } else un.scale.setScalar(0); un.updateMatrix(); miettes.setMatrixAt(i, un.matrix); });
		miettes.instanceMatrix.needsUpdate = true; miettes.visible = reste; return reste;
	}

	/* Le vrai modèle si la boutique en a un pour ce téléphone (allure.modele), sinon le nôtre. */
	let demande = 0;
	async function construire(modele) {
		const la = demande += 1, signe = await KoSigne(modele.allure.signe, modele.marque), allure = { ...modele.allure, signe }, neuf = await (allure.modele ? KoVrai(allure.modele, allure).catch(() => KoTelephone({ ...allure, finesse })) : KoTelephone({ ...allure, finesse })); if (la !== demande) return;
		if (tel) { groupe.remove(tel.tout); tel.tout.traverse((m) => { m.geometry?.dispose(); }); for (const f of Object.values(faces)) for (const t of Object.values(f.tex)) t.dispose(); }
		tel = neuf; faces = { ecran: KoVerre({ fond: KoFond(LT, HT, { teinte: allure.teinte, cadre: tel.cadre }), l: LT, h: HT, finesse }), dos: KoVerre({ l: LT, h: HT, finesse }) }; traits = []; tel.habiller({ face: faces.ecran.tex, dos: faces.dos.tex });
		/* Fermé, le dedans ne se voit pas : on ne le dessine pas. */
		for (const n of ['batterie', 'carte', 'son', 'charge', 'photo']) if (tel.pieces) tel.pieces[n].groupe.visible = false;
		groupe.add(tel.tout); for (const f of ['ecran', 'dos']) if (o.choix[f]) dessiner(f, o.choix[f]); p.reveiller();
	}
	/* Ce que l'outil sait, dessiné sur le verre. */
	function dessiner(face, etat) {
		const v = faces[face]; if (!v) return; v.reparer(); traits = traits.filter((t) => t.v !== v);
		const file = (points) => traits.push({ v, points, n: 0 });
		if (etat === 1) file([[.3, .62], [.42, .55]]);
		if (etat === 2) { file([[.22, .74], [.66, .46]]); file([[.36, .82], [.8, .56]]); file([[.16, .5], [.44, .36]]); }
		if (etat === 3) { v.casser(face === 'ecran' ? .68 : .36, face === 'ecran' ? .34 : .58); frapper(face === 'ecran' ? .1 : -.1, .1, face === 'ecran' ? 1 : -1); }
	}
	const frapper = (x, y, cote) => { pique.v += y * 9; roule.v += -x * 5; z.v -= 1.6; semer(x, y, cote); };
	/* Ce que le verre dit de lui : le pire l'emporte. */
	const lire = (v) => (v.chocs ? 3 : v.rayures > .45 ? 2 : v.rayures > .02 ? 1 : 0);
	const tourner = (vers) => { dos = vers; tour.vers = POSE.tour + (dos ? Math.PI : 0) + Math.round((tour.x - POSE.tour - (dos ? Math.PI : 0)) / (2 * Math.PI)) * 2 * Math.PI; p.reveiller(); };
	const dire = () => { if (remettre) remettre.hidden = !(o.choix.ecran || o.choix.dos || !o.choix.marche); };

	o.sur((c, avant, qui) => {
		if (avant.modele !== c.modele) { construire(o.modele); tour.v += 9; }
		else if (qui !== 'verre') for (const f of ['ecran', 'dos']) if (avant[f] !== c[f]) { dessiner(f, c[f]); if (c[f] && qui !== 'demo') tourner(f === 'dos'); }
		if (avant.marche !== c.marche && dos) tourner(false);
		allume.vers = c.marche ? 1 : 0; dire(); p.reveiller();
	});
	retourner.addEventListener('click', () => { arreter(); tourner(!dos); });
	remettre?.addEventListener('click', () => o.changer({ ecran: 0, dos: 0, marche: true }, 'remettre'));

	/* --- Le doigt. --- */
	/* Où il touche le téléphone : la face, la place (0 à 1), ou la touche de droite. */
	function sous(e) {
		const { o: a, d } = p.rayon(e, tel.tout), devant = d.z < 0, k = ((devant ? tel.avant : tel.arriere) - a.z) / d.z, x = a.x + d.x * k, y = a.y + d.y * k;
		/* Une page peut n'ouvrir qu'une face à la fois ; l'autre ne fait que tourner. */
		if (o.permis && !o.permis(devant ? 'ecran' : 'dos')) return null;
		if (devant && !o.permis && x > tel.l / 2 - .006 && x < tel.l / 2 + .06 && Math.abs(y - .17) < .09) return { touche: true };
		if (Math.abs(x) > tel.l / 2 + .01 || Math.abs(y) > tel.h / 2 + .01) return null;
		return { face: devant ? 'ecran' : 'dos', u: x / tel.LE + .5, w: .5 - y / tel.HE, x, y, cote: devant ? 1 : -1 };
	}
	boite.addEventListener('pointerdown', (e) => { if (e.button || !tel) return; geste = { x: e.clientX, y: e.clientY, la: tel && sous(e), loin: 0, tour: tour.vers }; if (e.pointerType === 'mouse') boite.setPointerCapture(e.pointerId); });
	boite.addEventListener('pointermove', (e) => {
		if (e.pointerType === 'mouse') { const b = boite.getBoundingClientRect(); penche[0].vers = ((e.clientX - b.left) / b.width - .5) * .22; penche[1].vers = ((e.clientY - b.top) / b.height - .5) * .12; p.reveiller(); }
		if (!geste) return; geste.loin = Math.max(geste.loin, Math.hypot(e.clientX - geste.x, e.clientY - geste.y)); if (geste.loin < 7) return; arreter();
		if (geste.la?.face) { const la = sous(e); if (la?.face === geste.la.face) { const v = faces[la.face]; if (!geste.raye) { geste.raye = true; v.lever(); v.rayer(geste.la.u, geste.la.w); } v.rayer(la.u, la.w); const etat = lire(v); if (etat !== o.choix[la.face]) o.changer({ [la.face]: etat }, 'verre'); } }
		else { tour.vers = geste.tour + (e.clientX - geste.x) * .011; }
		p.reveiller();
	});
	const lever = (e) => {
		if (!geste) return; const { la, loin, raye } = geste; geste = null; if (raye) faces[la.face].lever();
		if (e.type === 'pointercancel') return;
		if (loin < 7 && la?.touche) o.changer({ marche: !o.choix.marche }, 'touche');
		else if (loin < 7 && la) { arreter(); if (faces[la.face].chocs < 4) { faces[la.face].casser(la.u, la.w); frapper(la.x, la.y, la.cote); navigator.vibrate?.(14); o.changer({ [la.face]: 3 }, 'verre'); } }
		else if (loin >= 7 && !la) { const demi = Math.round((tour.vers + tour.v * .12 - POSE.tour) / Math.PI); tour.vers = POSE.tour + demi * Math.PI; dos = Math.abs(demi % 2) === 1; }
		p.reveiller();
	};
	boite.addEventListener('pointerup', lever); boite.addEventListener('pointercancel', lever); boite.addEventListener('pointerleave', () => { penche[0].vers = penche[1].vers = 0; p.reveiller(); });

	/* --- La démonstration, une seule fois. --- */
	/* Un geste l'arrête, et le téléphone redevient tel qu'il était : ce que la démonstration a cassé ne compte jamais pour la personne. D'où l'écoute avant tout le monde. */
	const arreter = () => { if (!demo) return; demo.forEach(clearTimeout); demo = null; aide.classList.add('est-dit'); if (casse) { casse = false; o.changer({ ecran: 0 }, 'demo'); } };
	for (const quoi of ['click', 'ko:poser']) o.racine.addEventListener(quoi, arreter, true);
	p.surVue = (vu) => { if (!vu || montre) return; montre = true; z.vers = 0; tour.vers = POSE.tour; if (p.calme || o.direct) { demo = null; return; } demo = [setTimeout(() => { casse = true; o.changer({ ecran: 3 }, 'demo'); }, 1500), setTimeout(() => { casse = false; o.changer({ ecran: 0 }, 'demo'); demo = []; }, 3900)]; };

	/* --- La place, et chaque image. --- */
	p.cadrer = (l, h) => { const large = 2 * 3 * Math.tan(12 * Math.PI / 180), A = l / h; S = Math.min(.86 * large, .74 * large * A / .49 * .62); X = A > 1.05 ? large * A * .12 : 0; };
	p.vivre = (dt) => {
		if (!tel) return false;
		let b = false; for (const r of [tour, pique, roule, z, allume, ...penche]) b = r.pas(dt, p.calme) || b; pique.vers = POSE.pique;
		/* Une rayure qui se trace seule. */
		for (const t of traits) { t.n = Math.min(1, t.n + (p.calme ? 1 : dt * 4)); const [[a, c], [d, e]] = t.points, k = t.n; t.v.rayer(a + (d - a) * k, c + (e - c) * k + Math.sin(k * 3) * .012); if (k === 1) t.v.lever(); b = true; if (k < 1) break; }
		traits = traits.filter((t) => t.n < 1);
		for (const f of Object.values(faces)) b = f.vivre(dt, p.calme) || b;
		b = voler(dt) || b;
		tel.ecran.color.setScalar(.015 + .985 * Math.max(0, Math.min(1, allume.x)));
		groupe.position.set(X, 0, z.x); groupe.scale.setScalar(S); groupe.rotation.set(pique.x + penche[1].x, tour.x + penche[0].x, roule.x);
		return b;
	};
	construire(o.modele);
	p.cadrer(p.l, p.h); allume.vers = o.choix.marche ? 1 : 0; dire(); o.racine.classList.add('est-3d'); p.reveiller();
	o.scene = { p, tour, z, tourner, faces: () => faces };
};
