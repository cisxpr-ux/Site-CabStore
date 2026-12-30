/*
 * Quatre protections sur un téléphone en 3D. Chacune arrive, se pose, et montre ce qu'elle fait : le film se déroule et épouse l'écran ; le verre prend le choc et se fend, l'écran dessous reste intact ; le filtre noircit dès qu'on regarde de côté ; la coque s'emboîte par-derrière.
 * On tourne l'appareil au doigt. Il ne bouge que si on le voit (KoPlateau) ; en mouvement réduit, tout est posé d'emblée.
 */
document.querySelectorAll('[data-protections]').forEach((ici) => {
	const scene = ici.querySelector('.protections__scene'), boutons = [...ici.querySelectorAll('.protections__cas button')];
	let choisie = boutons[0].value, montrer = () => {};
	ici.addEventListener('click', (e) => {
		const b = e.target.closest('.protections__cas button'); if (!b) return;
		choisie = b.value; boutons.forEach((x) => { x.ariaPressed = String(x === b); });
		ici.querySelectorAll('[data-dit]').forEach((d) => { d.hidden = d.dataset.dit !== choisie; });
		montrer();
	});

	KoVue(ici, async (vu) => {
		if (!vu || ici.dataset.la) return; ici.dataset.la = '1';
		try { await KoMoteur(); ici.classList.add('est-3d'); await monter(); } catch (rate) { ici.classList.remove('est-3d'); console.warn('Protections : sans 3D.', rate); }
	}, { rootMargin: '240px' });

	async function monter() {
		const boite = scene.querySelector('.ko__plateau'), p = KoPlateau(boite, { teinte: getComputedStyle(boite).color });
		if (!p) throw new Error('WebGL');
		const { ressort } = KoPlateau, { rond, dalle, percee, face } = CabVolumes, donnees = KoMoteur.donnees.modeles, modele = donnees.find((m) => m.nom === 'iPhone 17') ?? donnees[0], std = (o) => new THREE.MeshStandardMaterial(o);
		/* L'iPhone 17 sauge : un vrai coloris d'Apple, qui va avec la maison. */
		const SAUGE = '#a9b689', allure = { ...modele.allure, teinte: SAUGE, dos: modele.allure.dos && { ...modele.allure.dos, teinte: SAUGE }, signe: await KoSigne(modele.allure.signe, modele.marque) }, tel = KoTelephone(allure), groupe = new THREE.Group();
		const ecran = KoVerre({ fond: KoFond(720, 1500, { teinte: allure.teinte, cadre: tel.cadre }), l: 720, h: 1500 }), dos = KoVerre({ l: 720, h: 1500 }), casse = KoVerre({ l: 720, h: 1500 });
		tel.habiller({ face: ecran.tex, dos: dos.tex });
		for (const n of ['batterie', 'carte', 'son', 'charge', 'photo']) tel.pieces[n].groupe.visible = false;
		p.scene.add(groupe); groupe.add(tel.tout);
		const L = tel.LE, H = tel.HE, R = (allure.dos?.coin ?? .08) - .004, AVANT = tel.avant + .004;
		const poser = (g, m, z = 0) => { const o = new THREE.Mesh(g, m); o.position.z = z; o.renderOrder = 3; return o; }, reunir = (...l) => { const g = new THREE.Group(); g.add(...l); g.visible = false; groupe.add(g); return g; };
		const clair = (o) => std({ transparent: true, depthWrite: false, side: THREE.DoubleSide, ...o });

		/* Le film : une feuille souple ; deplier(k) la roule à 1, la couche à 0 ; posée, un coin reste levé, pour qu'on la voie. Son contour est dans son image. */
		const peau = Object.assign(document.createElement('canvas'), { width: 512, height: 1064 }), x = peau.getContext('2d');
		x.beginPath(); x.roundRect(5, 5, 502, 1054, 512 * R / L); x.fillStyle = 'rgba(206,240,232,.3)'; x.fill(); x.lineWidth = 7; x.strokeStyle = 'rgba(232,255,250,.95)'; x.stroke();
		const image = new THREE.CanvasTexture(peau); image.colorSpace = THREE.SRGBColorSpace;
		const feuille = new THREE.PlaneGeometry(L, H, 1, 60), plat = feuille.attributes.position.array.slice(), film = reunir(poser(feuille, clair({ map: image, roughness: .08, metalness: .1 })));
		function deplier(k) {
			const q = feuille.attributes.position, tenue = H * (1 - k) - H / 2, r = .1;
			for (let i = 0; i < q.count; i += 1) { const y = plat[i * 3 + 1], loin = Math.max(0, y - tenue), a = Math.min(loin / r, 4.4); q.setY(i, loin ? tenue + Math.sin(a) * r : y); q.setZ(i, loin ? (1 - Math.cos(a)) * r : 0); }
			q.needsUpdate = true; feuille.computeVertexNormals();
		}
		/* Le verre trempé : une plaque épaisse, son chant vert d'eau, et la fissure qui n'est que sur lui. */
		const contour = (g, r = R) => rond(L + g, H + g, r + g / 2, 14), fissure = new THREE.MeshStandardMaterial({ color: '#000000', emissive: '#ffffff', emissiveMap: casse.tex.traits, normalMap: casse.tex.pentes, roughness: .1, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
		const chant = clair({ color: '#8fd6c4', roughness: .1, metalness: .2, opacity: .8, emissive: '#2f7d6b', emissiveIntensity: .35 }), vitre = face(contour(-.012)), { position: q, uv } = vitre.attributes;
		for (let i = 0; i < q.count; i += 1) uv.setXY(i, q.getX(i) / L + .5, q.getY(i) / H + .5);
		const verre = reunir(poser(dalle(contour(-.004), .016, .004), clair({ color: '#d8f3ec', roughness: .04, metalness: .1, opacity: .16 })), poser(percee(contour(0), contour(-.014), .018), chant), poser(vitre, fissure, .0095));
		/* Le filtre : noir de côté, clair de face. */
		const nuit = clair({ color: '#050607', roughness: .16, metalness: .3, opacity: .1 }), filtre = reunir(poser(face(contour(-.006)), nuit, .002), poser(percee(contour(-.004), contour(-.016), .006), clair({ color: '#3b3d44', roughness: .3, metalness: .4, opacity: .9 })));
		/* La coque : un fond percé pour les objectifs, un bord qui dépasse de l'écran. */
		const matiere = std({ color: getComputedStyle(scene).getPropertyValue('--protections-coque').trim(), roughness: .62, metalness: .05, side: THREE.DoubleSide }), D = allure.dos, l = tel.l, h = tel.h, coin = D?.coin ?? .08;
		const objectifs = D?.plateau ? [D.plateau[0] * (D.large ?? D.l) / D.l, D.plateau[1], D.plateau[2] * (D.large ?? D.l) / D.l, D.plateau[3]] : [.02, .02, .26, .26], trou = rond(objectifs[2] - objectifs[0] + .02, objectifs[3] - objectifs[1] + .02, .06, 14).map((c) => ({ ...c, x: c.x + l / 2 - (objectifs[0] + objectifs[2]) / 2, y: c.y + h / 2 - (objectifs[1] + objectifs[3]) / 2 }));
		const bord = tel.avant - tel.arriere + .028, coque = reunir(poser(percee(rond(l + .034, h + .034, coin + .017, 14), trou, .014), matiere, tel.arriere - .014), poser(percee(rond(l + .036, h + .036, coin + .018, 14), rond(l + .004, h + .004, coin + .002, 14), bord), matiere, (tel.avant + tel.arriere) / 2 - .007));

		/* --- Chacune : d'où elle vient, comment l'appareil se tient, ce qu'elle joue. --- */
		const OBJETS = { hydrogel: { o: film, z: AVANT, loin: .34, tour: -.42 }, verre: { o: verre, z: AVANT + .012, loin: .62, tour: -.5 }, filtre: { o: filtre, z: AVANT + .006, loin: .5, tour: -.1 }, coque: { o: coque, z: 0, loin: -.62, tour: Math.PI - .55 } };
		for (const o of Object.values(OBJETS)) o.la = ressort(1, o.o === film ? 9 : 26, .95);
		const tour = ressort(-1.6, 30, .85), pique = ressort(.07, 70, .5); let age = 0, casseA = 0, geste = null, S = 1;
		montrer = () => {
			age = 0; casseA = 0; casse.reparer(); tour.vers = OBJETS[choisie].tour;
			for (const [cle, o] of Object.entries(OBJETS)) { o.la.vers = cle === choisie ? 0 : 1; if (cle === choisie && o.la.x > .98) o.la.x = 1; }
			p.reveiller();
		};
		scene.addEventListener('pointerdown', (e) => { geste = { x: e.clientX, tour: tour.vers }; scene.setPointerCapture(e.pointerId); });
		scene.addEventListener('pointermove', (e) => { if (geste) { tour.vers = geste.tour + (e.clientX - geste.x) * .011; age = 99; p.reveiller(); } });
		for (const fin of ['pointerup', 'pointercancel']) scene.addEventListener(fin, () => { geste = null; });
		p.cadrer = (la, ha) => { const large = 2 * 3 * Math.tan(12 * Math.PI / 180); S = Math.min(.8 * large, .9 * large * la / ha); };
		p.vivre = (dt) => {
			let b = tour.pas(dt, p.calme); b = pique.pas(dt, p.calme) || b; age += dt;
			for (const [cle, o] of Object.entries(OBJETS)) {
				b = o.la.pas(dt, p.calme) || b; const k = Math.max(0, o.la.x); o.o.visible = k < .985; o.o.position.z = o.z + o.loin * k; o.o.position.y = cle === 'coque' ? 0 : k * .06; o.o.rotation.x = cle === 'coque' ? 0 : -k * .35;
			}
			if (film.visible) deplier(Math.min(1, Math.max(.15, OBJETS.hydrogel.la.x * 1.05)));
			/* Le verre posé reçoit un choc : il se fend, l'écran non. */
			if (choisie === 'verre' && !casseA && OBJETS.verre.la.x < .02 && age > 1.2) { casseA = 1; casse.casser(.64, .3, 77); pique.v -= 1.1; }
			b = casse.vivre(dt, p.calme) || b;
			/* Le filtre se comprend en tournant : l'appareil va d'un côté, puis revient de face. */
			if (choisie === 'filtre' && age < 6 && !p.calme) { tour.vers = age < 1.1 ? -.1 : age < 2.8 ? .85 : age < 4.4 ? -.85 : -.1; b = true; }
			/* La coque : le dos, puis l'écran, pour voir le bord qui dépasse. */
			if (choisie === 'coque' && age < 9 && !p.calme) { tour.vers = age < 2.6 ? Math.PI - .55 : -.62; b = true; }
			if (age < 3) b = true;
			const biais = Math.abs(Math.sin(tour.x)); nuit.opacity = .12 + .86 * Math.min(1, Math.max(0, (biais - .28) / .34));
			groupe.scale.setScalar(S); groupe.rotation.set(pique.x, tour.x, 0);
			return b;
		};
		montrer();
	}
});
