/*
 * L'ordinateur des Études : celui de la photo, en vrai. Il s'ouvre ; SEA vient au coin de son écran et écrit une commande ; Entrée la lance : l'origami se dessine en lumière au-dessus de la table, se plie, tourne ; touché, il devient du papier.
 * On choisit le sien, aux flèches ou dans la liste de l'écran ; et la première fois, l'écran montre d'abord comment on fait : un hologramme se forme, un curseur le touche, il devient du papier et descend se poser (Clément, 27/12/2026, 6 h 57).
 *   const o = CabPoste({ matieres, scene, rendu, jour, pomme, loin })      loin : la hauteur de la caméra d'aplomb, d'où vient aussi le jour ; null si une pièce manque
 *   o.ouvrir() ; o.fermer()                  le capot, le soir qui tombe, l'écran ; o.ouvert (0 à 1) ; o.vers : ce qui est demandé
 *   o.entree()                               la touche Entrée : elle descend, et fait ce que l'écran attend ; o.toucher() : l'hologramme devient du papier
 *   o.choisir(quoi)                          -1 ou 1 : l'origami d'avant ou d'après, ses flèches s'enfoncent ; ou son rang dans la liste
 *   o.vivre(dt)                              un pas de temps ; dit s'il faut redessiner ; o.etat : ferme, vient, montre, ecrit, pret, genere, tourne, pose, range
 *   o.reperes                                la touche, les flèches, la liste, l'hologramme, le coin de SEA : des points du monde, pour poser les boutons dessus
 *   o.petit = true                           un petit écran : moins de choses, écrites plus gros ; o.trajet : le temps que SEA met pour arriver du coin de la page
 */
window.CabPoste = ({ matieres, scene, rendu, jour, pomme, loin }) => {
	const V = THREE.Vector3, Q = () => new THREE.Object3D().quaternion, PI = Math.PI, borner = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), doux = (k, a = 0, b = 1) => { const t = borner((k - a) / (b - a)); return t * t * t * (t * (6 * t - 15) + 10); }, melange = (a, b, k) => a + (b - a) * k;
	const PLACE = [1.95, .05, -.1], { commun } = matieres;

	/* --- La machine : la même que sur la photo (outils/cahier/mac.js), dans la même lumière. --- */
	const lampe = ORDINATEUR.eclairer(scene, rendu, { force: .5 }); lampe.intensity = .35; lampe.castShadow = false;
	const CIEL = scene.environmentIntensity, SOLEIL = 3.6, CHAMP = 15 * PI / 180;
	const fenetre = new THREE.SpotLight('#fff4dc', SOLEIL, 0, .5, 0, 0);
	fenetre.position.set(0, loin, 0); fenetre.map = jour; fenetre.castShadow = true;
	fenetre.shadow.camera.up.set(0, 0, -1); fenetre.shadow.focus = CHAMP / .5; fenetre.shadow.mapSize.set(1536, 1024); fenetre.shadow.bias = -.002;
	scene.add(fenetre, fenetre.target);
	const dos = Object.assign(document.createElement('canvas'), { width: 1920, height: 1308 }), pd = dos.getContext('2d'), hp = 300, lp = hp * pomme.width / pomme.height;
	pd.translate(1920, 1308); pd.rotate(PI); pd.drawImage(pomme, 960 - lp / 2, 654 - hp / 2, lp, hp); pd.resetTransform();
	pd.globalCompositeOperation = 'source-in'; pd.fillStyle = '#26272b'; pd.fillRect(0, 0, 1920, 1308);
	const marque = new THREE.CanvasTexture(dos); marque.colorSpace = THREE.SRGBColorSpace; marque.anisotropy = 16;
	const pieces = ORDINATEUR.pieces('ronde'), pc = ORDINATEUR.creer('#8d8f96', pieces, marque);
	Object.assign(pc, { calme: true, clos: 1, vers: 1 });
	pc.coque.metalness = .2; pc.sol.visible = false;
	/* Son pavé est satiné : sans cela, l'écran y ferait une tache blanche. */
	pc.tourne.children.find((m) => m.geometry === pieces.pave).material.roughness = .62; pc.tout.position.set(...PLACE);
	const contact = new THREE.Mesh(pieces.sol, pieces.ombre.clone()); contact.rotation.x = -PI / 2; contact.position.set(PLACE[0], .002, PLACE[2] + .05); contact.material.opacity = .95; contact.renderOrder = -5;
	scene.add(pc.tout, contact);

	/* Trois touches sorties du clavier pour pouvoir descendre et s'éclairer : Entrée, et les deux flèches qui choisissent. */
	const CREUX_Z = -.355, DESSUS = .043, LC = 2.5, HC = .99, Geometrie = Object.getPrototypeOf(THREE.BoxGeometry), Nombres = Object.getPrototypeOf(new THREE.PlaneGeometry().attributes.position.constructor);
	const lettres = pieces.encre.map.image, pl = lettres.getContext('2d');
	function sortir(mot, l, h, dessin) {
		const touche = pieces.touches.userData.plan.find((x) => x.mot === mot), g = new Geometrie(), peau = new THREE.MeshStandardMaterial({ color: '#17181b', roughness: .58, emissive: '#6aa8ff', emissiveIntensity: 0 }), cle = new THREE.Group();
		for (const [nom, a] of Object.entries(pieces.touches.attributes)) { const n = a.itemSize, bout = a.array.slice(touche.debut * n, touche.fin * n); g.setAttribute(nom, new Nombres(bout, n)); if (nom === 'position') { a.array.fill(0, touche.debut * n, touche.fin * n); a.needsUpdate = true; } }
		pl.clearRect((touche.x - touche.l / 2 + LC / 2) / LC * lettres.width, (touche.z - touche.h / 2 + HC / 2) / HC * lettres.height, touche.l / LC * lettres.width, touche.h / HC * lettres.height);
		const signe = Object.assign(document.createElement('canvas'), { width: 128, height: Math.round(128 * h / l) }), p = signe.getContext('2d'); p.strokeStyle = p.fillStyle = '#fff'; p.lineWidth = 11; p.lineCap = p.lineJoin = 'round'; dessin(p, signe.height);
		const trait = new THREE.Mesh(new THREE.PlaneGeometry(l * touche.l, h * touche.l), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(signe), transparent: true, depthWrite: false, toneMapped: false }));
		trait.rotation.x = -PI / 2; trait.position.set(touche.x, .0022, touche.z); cle.add(new THREE.Mesh(g, peau), trait);
		cle.position.set(0, DESSUS, CREUX_Z); pc.tourne.add(cle);
		return { cle, touche, peau, appui: 0, enfonce: 0 };
	}
	const pointe = (sens) => (p, H) => { p.beginPath(); p.moveTo(64, H / 2 - 20 * sens); p.lineTo(88, H / 2 + 16 * sens); p.lineTo(40, H / 2 + 16 * sens); p.closePath(); p.fill(); p.stroke(); };
	const cles = {
		entree: sortir('↩', .82, 1.23, (p) => { p.beginPath(); p.moveTo(92, 62); p.lineTo(92, 108); p.lineTo(36, 108); p.moveTo(56, 86); p.lineTo(34, 108); p.lineTo(56, 130); p.stroke(); }),
		haut: sortir('▲', .52, .52, pointe(1)), bas: sortir('▼', .52, .52, pointe(-1)),
	};
	pieces.encre.map.needsUpdate = true;
	/* L'écran éclaire le clavier. */
	const clarte = new THREE.SpotLight('#a9c6ff', 0, 0, 1.15, .9, 0); clarte.position.set(0, 1.25, -1.35); clarte.target.position.set(0, 0, .3); pc.tourne.add(clarte, clarte.target);
	commun.ecran.value.set(PLACE[0], 1.2, PLACE[2] - 1.35);

	/* --- L'écran. --- */
	const LE = 1280, HE = Math.round(LE / ORDINATEUR.RATIO), ecran = Object.assign(document.createElement('canvas'), { width: LE, height: HE }), e = ecran.getContext('2d'), image = new THREE.CanvasTexture(ecran);
	image.colorSpace = THREE.SRGBColorSpace; image.anisotropy = 16; pc.verre.map = image;
	const boule = Object.assign(document.createElement('canvas'), { width: 300, height: 300 }), sea = window.CabBulle?.(boule);
	sea?.sea();
	const MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, "DejaVu Sans Mono", monospace', ORDRE = ['grue', 'bateau', 'etoile', 'papillon', 'baleine', 'avion'], modeles = CabOrigamis;
	let etat = 'ferme', vers = 0, ouvert = 0, elan = 0, cible = 0, soir = 0, t = 0, horloge = 0, rang = -1, nom = ORDRE[0], mot = '', ecrit = 0, prochaine = 0, venue = 0, dernier = 0, bouge = true, tourSea = 0, montree = false;
	const o = { petit: false, trajet: 0, reperes: { cle: new V(), haut: new V(), bas: new V(), liste: [new V(), new V()], holo: new V(), rayon: .8, sea: new V(), grand: .3 } }, plans = {};
	const plan = (n) => (plans[n] ??= CabPliage(modeles[n]).plis), LIGNE = 80, LISTE = 96, aFaire = () => ORDRE.filter((n) => !papiers.has(n));

	/* --- La démonstration, dans l'écran, une fois : l'origami se forme en lumière, un curseur le touche, il devient du papier et descend se poser. --- */
	const DUREE = 6.4;
	let exemple = null;
	function objet(cx, cy, taille, tour, monte, plein) {
		exemple ??= (() => { const P = CabPliage(modeles.grue), q = CabPosture(modeles.grue), v = new V(), s = []; P.plier(1); for (let i = 0; i < P.nombre; i += 1) s.push(v.set(...[0, 1, 2].map((k) => P.points[i * 3 + k] - P.centre[k])).applyQuaternion(q).toArray()); const r = Math.max(...s.map((a) => Math.hypot(...a))); return s.map((a) => a.map((x) => x / r)); })();
		const c = Math.cos(tour), s = Math.sin(tour), vu = exemple.map(([x, y, z]) => { const a = x * c - y * s, b = x * s + y * c; return [cx + a * taille, cy - (z * .95 + b * .3) * taille, b * .95 - z * .3]; }), faces = [];
		for (let i = 0; i < vu.length; i += 3) { const [A, B, C] = vu.slice(i, i + 3), n = ((B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0])) / taille ** 2; if (Math.abs(n) > 1e-4) faces.push({ A, B, C, n, z: A[2] + B[2] + C[2] }); }
		faces.sort((a, b) => b.z - a.z);
		const trace = ({ A, B, C }) => { e.beginPath(); e.moveTo(A[0], A[1]); e.lineTo(B[0], B[1]); e.lineTo(C[0], C[1]); e.closePath(); }, fenetrer = (haut, bas, faire) => { if (bas <= haut) return; e.save(); e.beginPath(); e.rect(0, haut, LE, bas - haut); e.clip(); faire(); e.restore(); }, H = cy - taille * 1.1, h = taille * 2.2, jusqu = H + h * (1 - plein);
		fenetrer(H, Math.min(H + h * monte, jusqu), () => faces.forEach((f) => { trace(f); e.fillStyle = 'rgb(110 170 255 / .16)'; e.fill(); e.strokeStyle = 'rgb(150 200 255 / .7)'; e.lineWidth = 2; e.stroke(); }));
		fenetrer(jusqu, H + h, () => faces.forEach((f) => { trace(f); const k = .74 + .26 * borner(Math.abs(f.n) * 9); e.fillStyle = e.strokeStyle = `color-mix(in srgb, ${f.n > 0 ? modeles.grue.recto : modeles.grue.verso} ${Math.round(k * 100)}%, #0a0a18)`; e.lineWidth = 1; e.fill(); e.stroke(); }));
		if (monte < 1 || (plein > 0 && plein < 1)) { const y = monte < 1 ? H + h * monte : jusqu; e.fillStyle = monte < 1 ? '#9fd0ff' : '#ffffff'; e.fillRect(cx - taille * 1.1, y - 2, taille * 2.2, 4); }
	}
	function montrer(allume, p) {
		const cx = LE * .44, haut = HE * .4, taille = HE * .29, table = HE * .84, forme = doux(t, .2, 1.7), va = doux(t, 1.7, 2.9), clic = borner((t - 3) / .55), plein = doux(t, 3.1, 3.9), chute = borner((t - 4) / .75) ** 2, pose = borner((t - 4.75) / .35), part = 1 - doux(t, DUREE - .55, DUREE);
		e.globalAlpha = allume * part;
		/* La table, et le faisceau qui descend de la caméra de l'ordinateur. */
		e.fillStyle = 'rgb(140 160 255 / .12)'; e.beginPath(); e.ellipse(cx, table, taille * 1.5, taille * .3, 0, 0, 7); e.fill();
		const f = e.createLinearGradient(0, 0, 0, haut + taille); f.addColorStop(0, `rgb(140 190 255 / ${.5 * (1 - plein)})`); f.addColorStop(1, 'rgb(140 190 255 / 0)'); e.fillStyle = f; e.beginPath(); e.moveTo(cx - 6, 0); e.lineTo(cx + 6, 0); e.lineTo(cx + taille, haut + taille); e.lineTo(cx - taille, haut + taille); e.fill();
		const fin = melange(haut, table - taille * .5 * .66, chute), g = melange(taille, taille * .66, doux(t, 4, 4.75)), ecrase = 1 - .1 * Math.sin(pose * PI);
		e.save(); e.translate(0, table * (1 - ecrase)); e.scale(1, ecrase); objet(cx, fin, g, .5 + Math.min(t, 4) * .55, forme, plein); e.restore();
		/* Le curseur : il arrive, appuie, un rond s'ouvre sous lui. */
		const x = melange(LE * .9, cx + taille * .12, va), y = melange(HE * .74, haut + taille * .1, va) - Math.sin(va * PI) * HE * .09, k = (p ? 1.5 : 1.15) * (1 - .2 * Math.sin(borner((t - 2.92) / .24) * PI));
		if (clic > 0 && clic < 1) { e.globalAlpha = allume * (1 - clic); e.strokeStyle = '#ffffff'; e.lineWidth = 9 * (1 - clic) + 2; e.beginPath(); e.arc(x, y, 24 + 110 * doux(clic), 0, 7); e.stroke(); }
		e.globalAlpha = allume * borner((t - 1.4) * 4) * (1 - doux(t, 4.3, 4.8)); e.save(); e.translate(x, y); e.scale(k, k); e.beginPath(); for (const [a, b] of [[0, 0], [0, 74], [17, 58], [29, 85], [42, 79], [30, 53], [53, 51]]) e.lineTo(a, b); e.closePath(); e.lineJoin = 'round'; e.strokeStyle = '#0b0b12'; e.lineWidth = 9; e.stroke(); e.fillStyle = '#ffffff'; e.fill(); e.restore();
	}
	function dessiner(dt) {
		const p = o.petit, allume = doux(ouvert, .55, .8);
		e.setTransform(1, 0, 0, 1, 0, 0); e.globalAlpha = 1; e.fillStyle = '#07090f'; e.fillRect(0, 0, LE, HE);
		if (!allume) { image.needsUpdate = true; return; }
		const fond = e.createLinearGradient(0, 0, LE, HE); fond.addColorStop(0, '#141a2e'); fond.addColorStop(1, '#1d1433'); e.globalAlpha = allume; e.fillStyle = fond; e.fillRect(0, 0, LE, HE);
		if (etat === 'montre') montrer(allume, p);
		/* Le plan des plis de l'origami demandé : il se trace pendant que l'hologramme se trace. */
		const M = p ? 90 : 84, cote = p ? 500 : 470, trace = etat === 'genere' ? borner(t / 1.5) : ['tourne', 'pose'].includes(etat) ? 1 : 0, lignes = nom ? plan(nom) : [], m = Math.max(...lignes.flatMap((l) => l.slice(0, 4).map(Math.abs)), 1), X = (x) => M + (x / m * .5 + .5) * cote, Y = (y) => 74 + (.5 - y / m * .5) * cote;
		e.lineCap = 'round';
		if (nom && etat !== 'montre') lignes.forEach(([a, b, x, y, bord], i) => { const k = borner(trace * (lignes.length + 8) / 8 - i / 8); e.globalAlpha = allume * .2; e.strokeStyle = '#9fc4ff'; e.lineWidth = bord ? 5 : 3; e.beginPath(); e.moveTo(X(a), Y(b)); e.lineTo(X(x), Y(y)); e.stroke(); if (!k) return; e.globalAlpha = allume; e.strokeStyle = bord ? '#ffffff' : '#7fb2ff'; e.beginPath(); e.moveTo(X(a), Y(b)); e.lineTo(X(melange(a, x, k)), Y(melange(b, y, k))); e.stroke(); });
		/* La liste : ce qui est fait a sa couleur, celui qu'on prend est en blanc. Petit écran : deux grandes flèches à la place. */
		e.textBaseline = 'alphabetic'; e.textAlign = 'left'; e.globalAlpha = allume;
		if (p && ['ecrit', 'pret', 'tourne'].includes(etat) && aFaire().length > 1) for (const [sens, y] of [[1, 150], [-1, 390]]) { const c = M + cote + 330; e.fillStyle = 'rgb(159 196 255 / .16)'; e.beginPath(); e.roundRect(c - 105, y - 105, 210, 210, 34); e.fill(); e.strokeStyle = '#ffffff'; e.lineWidth = 20; e.lineJoin = 'round'; e.beginPath(); e.moveTo(c - 46, y + 24 * sens); e.lineTo(c, y - 24 * sens); e.lineTo(c + 46, y + 24 * sens); e.stroke(); }
		if (!p && etat !== 'montre') ORDRE.forEach((n, i) => { const fait = papiers.has(n), la = n === nom; e.font = `500 44px ${MONO}`; e.fillStyle = la ? '#ffffff' : fait ? '#9fc4ff' : '#66718f'; e.fillText(modeles[n].mot, M + cote + 150, 112 + i * 80); if (fait || la) { e.fillStyle = fait ? modeles[n].recto : '#ffffff'; e.beginPath(); if (fait) e.rect(M + cote + 92, 82 + i * 80, 28, 28); else { e.moveTo(M + cote + 94, 80 + i * 80); e.lineTo(M + cote + 116, 96 + i * 80); e.lineTo(M + cote + 94, 112 + i * 80); } e.fill(); } if (la && o.choix) for (const s of [1, -1]) { e.fillStyle = '#9fc4ff'; e.beginPath(); e.moveTo(1186, 96 + i * 80 - 26 * s); e.lineTo(1204, 96 + i * 80 - 7 * s); e.lineTo(1168, 96 + i * 80 - 7 * s); e.fill(); } });
		/* La ligne de commande, et SEA au bout, dans le coin. */
		const corps = p ? 80 : 68, bas = HE - (p ? 90 : 96), R = p ? 196 : 190, attend = ['pret', 'tourne'].includes(etat);
		e.font = `500 ${corps}px ${MONO}`; e.fillStyle = '#7fb2ff'; if (etat !== 'montre') e.fillText('›', M, bas);
		const debut = M + corps * .95, texte = mot.slice(0, ecrit); e.fillStyle = '#ffffff'; e.fillText(texte, debut, bas);
		const bout = debut + e.measureText(texte).width + corps * .12;
		if (venue > .9 && !attend && etat !== 'montre') { e.fillStyle = '#b48bff'; e.fillRect(bout, bas - corps * .78, corps * .5, corps * .98); }
		/* Elle attend la touche Entrée : son dessin bat au bout de la ligne, en même temps que la vraie. */
		if (attend) {
			const c = corps * .98, x = bout + corps * .2, y = bas - corps * .8, k = .5 + .5 * Math.sin(t * 4.2 - 1.6);
			e.globalAlpha = allume * (.35 + .65 * k); e.fillStyle = '#6aa8ff'; e.beginPath(); e.roundRect(x, y, c, c, 10); e.fill();
			e.globalAlpha = allume; e.strokeStyle = '#ffffff'; e.lineWidth = corps * .085; e.lineJoin = 'round'; e.beginPath(); e.moveTo(x + c * .72, y + c * .26); e.lineTo(x + c * .72, y + c * .58); e.lineTo(x + c * .28, y + c * .58); e.moveTo(x + c * .43, y + c * .42); e.lineTo(x + c * .27, y + c * .58); e.lineTo(x + c * .43, y + c * .74); e.stroke();
		}
		if (sea && venue > 0) {
			tourSea += dt * (etat === 'ecrit' ? 3.4 : etat === 'genere' ? 5 : .7) + dt * 9 * (1 - venue);
			sea.peindre(150, tourSea, p ? 15 : 14); const k = doux(venue), r = R * (.4 + .6 * k), x = melange(LE + R, LE - R - (p ? 36 : 44), k), y = HE - R - (p ? 20 : 26) + Math.sin(k * PI) * -70 + (etat === 'ecrit' ? Math.sin(horloge * 22) * 3 : 0);
			e.globalAlpha = 1; e.drawImage(boule, x + (R - r) / 2, y + (R - r) / 2, r, r);
		}
		image.needsUpdate = true;
	}

	/* --- L'hologramme et les papiers posés. --- */
	const HOLO = new V(-1.45, 1.32, .15), faisceau = matieres.faisceau(), rond = matieres.rond(.78), papiers = new Map(), table = new THREE.Group();
	rond.position.set(HOLO.x, .006, HOLO.z); table.rotation.x = -PI / 2; scene.add(faisceau, rond, table);
	/* Six places devant l'ordinateur, en quinconce : deux papiers ne se touchent jamais, et le coin reste à SEA ; au téléphone elle y tient plus de place, les papiers sont plus petits et plus serrés. */
	const ranger = (i) => (o.petit ? { x: i * .55, z: i % 2 ? 2.05 : 1.5, r: .33 } : { x: .12 + i * .68, z: i % 2 ? 2.12 : 1.55, r: .4 });
	let holo = null, souffle = null;
	const mesure = (P, q) => { const c = new V(); let r = 0, bas = 0; P.plier(1); for (let i = 0; i < P.nombre; i += 1) { c.set(...[0, 1, 2].map((j) => P.points[i * 3 + j] - P.centre[j])).applyQuaternion(q); r = Math.max(r, c.length()); bas = Math.min(bas, c.z); } return { r, bas }; };
	function lever() {
		const modele = modeles[nom], P = CabPliage(modele), droit = CabPosture(modele), { r } = mesure(P, Q()), { bas } = mesure(P, droit), lumiere = matieres.fantome(P), pivot = new THREE.Group();
		P.plier(0); lumiere.suivre(); pivot.add(lumiere); scene.add(pivot);
		holo = { nom, modele, P, droit, bas, r, lumiere, pivot, tour: 0, elan: 0, grand: .95 / r, large: .86 / Math.max(...modele.papier.flat().map(Math.abs)), papier: null };
	}
	function eteindre(h) { if (!h) return; h.lumiere.jeter(); h.pivot.removeFromParent(); }
	function projeter(dt) {
		const h = holo, P = h.P, TRACE = 1.5, plie = P.duree * .9, k = etat === 'genere' ? borner((t - TRACE - .5) / plie) : 1, u = h.lumiere.u;
		u.trace.value = etat === 'genere' ? borner(t / TRACE) : 1; u.plein.value = etat === 'genere' ? borner((t - TRACE * .7) / .9) : 1;
		P.plier(k); h.lumiere.suivre();
		if (etat === 'genere' && k === 1) { etat = 'tourne'; t = 0; }
		h.elan += ((etat === 'genere' ? 0 : 1) - h.elan) * Math.min(1, dt * 1.6); h.tour += dt * h.elan * .55;
		const s = melange(h.large, h.grand, doux(k, 0, .8)), a = h.modele.debout ? h.tour : 1.05 * Math.sin(h.tour * 1.3), flotte = Math.sin(horloge * 1.5) * .025;
		h.pivot.position.copy(HOLO); h.pivot.position.y += flotte; h.pivot.scale.setScalar(s);
		h.pivot.rotation.set(-.3, a + .22, 0);
		h.lumiere.rotation.set(...P.vue.map((x) => x * PI / 180)); h.lumiere.position.set(...P.centre).negate().applyQuaternion(h.lumiere.quaternion);
		const haut = etat === 'genere' ? 1.0 : .8; u.hauteurs.value.set(HOLO.y - haut, HOLO.y + haut); u.balai.value = etat === 'genere' ? (t < TRACE ? -1 : (t * .7) % 1.3 - .1) : (horloge * .32) % 1.6 - .1; u.force.value = .001 + borner(t * 6 + (etat === 'genere' ? 0 : 1));
		/* Le faisceau écrit le trait, puis il s'amincit et veille. */
		const y = etat === 'genere' ? HOLO.y + haut * (t < TRACE ? .95 * Math.cos(t / TRACE * PI) : Math.sin(horloge * 2.2) * .8) : HOLO.y + haut * (u.balai.value * 2 - 1) * .9, large = .8 * (etat === 'genere' ? 1 : .7);
		faisceau.viser([PLACE[0], 2.04, PLACE[2] - 1.62], [HOLO.x - large, y, HOLO.z], [HOLO.x + large, y, HOLO.z]);
		const f = etat === 'genere' ? 1 : .32; faisceau.u.force.value += (f - faisceau.u.force.value) * Math.min(1, dt * 5); rond.u.force.value += (f * .7 + .3 - rond.u.force.value) * Math.min(1, dt * 5);
	}
	/* De la lumière au papier : une ligne monte, dessous c'est de la matière ; puis il va se poser à sa place. */
	function poser(dt) {
		const h = holo, a = borner(t / .9), b = doux(t, .95, 2.15), bas = HOLO.y - 1.05, haut = HOLO.y + 1.05, ligne = melange(bas, haut, a);
		if (!h.papier) {
			h.papier = matieres.objet(h.P, h.modele); h.corps = new THREE.Group(); h.tient = new THREE.Group(); h.corps.add(h.tient); h.tient.add(h.papier); table.add(h.corps);
			/* D'où il part : la pose exacte de l'hologramme, dite dans le repère de la table. */
			h.pivot.updateMatrixWorld(true); h.q0 = Q().setFromAxisAngle(new V(1, 0, 0), PI / 2).multiply(h.pivot.quaternion).multiply(h.lumiere.quaternion); h.y0 = h.pivot.position.y; h.s0 = h.pivot.scale.x;
			const i = ORDRE.indexOf(h.nom); h.place = ranger(i); h.s1 = h.place.r / h.r * (h.modele.debout ? 1.12 : 1); h.q1 = Q().setFromAxisAngle(new V(0, 0, 1), h.modele.cap * PI / 180).multiply(h.droit);
			h.papier.position.set(...h.P.centre).negate();
		}
		h.papier.matiere.u.seuil.value = a < 1 ? ligne : 99; h.lumiere.u.dessus.value = ligne; h.lumiere.u.balai.value = -1; h.lumiere.visible = a < 1;
		const { x, z } = h.place, s = melange(h.s0, h.s1, b), pose = -h.bas * h.s1 + .003;
		h.corps.position.set(melange(HOLO.x, x, b), melange(-HOLO.z, -z, b), melange(h.y0, pose, b) + Math.sin(b * PI) * .35);
		h.corps.scale.setScalar(s); h.tient.quaternion.copy(h.q0).slerp(h.q1, doux(b, .1, 1));
		h.papier.children.forEach((m, i) => { if (i < 8) m.visible = a === 1; });
		const f = 1 - a; faisceau.u.force.value *= Math.exp(-dt * 5); rond.u.force.value = Math.min(rond.u.force.value, f);
		if (b === 1) { h.pivot.removeFromParent(); h.lumiere.jeter(); papiers.set(h.nom, h); holo = null; ecrire(); }
	}
	/* La suivante : le premier origami qui n'est pas déjà sur la table ; quand ils y sont tous, elle propose de ranger. */
	function ecrire() {
		let n = 0; do { rang += 1; n += 1; } while (papiers.has(ORDRE[rang % ORDRE.length]) && n <= ORDRE.length);
		const plein = papiers.size === ORDRE.length; nom = plein ? '' : ORDRE[rang % ORDRE.length]; if (plein) rang = -1;
		mot = plein ? 'ranger' : `origami ${modeles[nom].mot}`; ecrit = 0; prochaine = .35; etat = 'ecrit'; t = 0;
	}

	Object.assign(o, {
		pc, contact, papiers,
		ouvrir() { vers = 1; bouge = true; },
		fermer() { vers = 0; bouge = true; if (holo?.papier) { t = 9; poser(0); } if (holo) { souffle = { ...holo, reste: 1 }; holo = null; } etat = 'ferme'; venue = 0; ecrit = 0; },
		entree() {
			cles.entree.appui = 1; bouge = true;
			if (etat === 'montre') { montree = true; ecrire(); return; }
			if (etat === 'pret' && nom) { lever(); etat = 'genere'; t = 0; }
			else if (etat === 'pret') { for (const h of papiers.values()) h.part = 0; etat = 'range'; t = 0; }
			else if (etat === 'tourne') { souffle = { ...holo, reste: 1 }; holo = null; ecrire(); }
			else if (etat === 'ecrit') { ecrit = mot.length; }
		},
		choisir(quoi, rangee = false) {
			if (!['ecrit', 'pret', 'tourne'].includes(etat)) return;
			const libres = aFaire(), la = ORDRE.indexOf(nom); let i = quoi;
			if (!rangee) { cles[quoi < 0 ? 'haut' : 'bas'].appui = 1; bouge = true; if (!libres.length) return; i = la; do i = (i + quoi + ORDRE.length) % ORDRE.length; while (papiers.has(ORDRE[i])); }
			if (i === la || !libres.includes(ORDRE[i])) return;
			if (holo) { souffle = { ...holo, reste: 1 }; holo = null; }
			/* Seul le nom se réécrit : la commande est déjà là. */
			rang = i; nom = ORDRE[i]; mot = `origami ${modeles[nom].mot}`; ecrit = 8; prochaine = .06; etat = 'ecrit'; t = 0; bouge = true;
		},
		toucher() { if (etat === 'tourne') { etat = 'pose'; t = 0; } },
		/* L'état posé, sans mouvement. */
		sauter() { ouvert = cible = vers; soir = vers; elan = 0; bouge = true; },
		vivre(dt) {
			horloge += dt; commun.temps.value = horloge;
			/* Le capot : une main l'accompagne (la cible part et arrive en douceur), le poids le suit et se cale sans rebond. */
			cible += Math.sign(vers - cible) * Math.min(Math.abs(vers - cible), dt / (vers ? 1.15 : 1));
			for (let r = dt; r > 0; r -= 1 / 240) { const p = Math.min(r, 1 / 240); elan += (90 * (doux(cible) - ouvert) - 19 * elan) * p; ouvert += elan * p; }
			const pose = Math.abs(ouvert - vers) < .0004 && Math.abs(elan) < .002; if (pose) { ouvert = vers; elan = 0; }
			soir += (doux(ouvert, .15, 1) - soir) * Math.min(1, dt * 4); if (Math.abs(soir - vers) < .002 && pose) soir = vers;
			pc.clos = pc.vers = 1 - ouvert; pc.elan = 0; pc.vivre(0); pc.verre.color.setScalar(doux(ouvert, .3, .6));
			fenetre.shadow.needsUpdate = !pose || bouge;
			commun.soir.value = soir; commun.lueur.value = doux(ouvert, .6, 1) * .55; clarte.intensity = doux(ouvert, .6, 1) * .8; fenetre.intensity = SOLEIL * (1 - .66 * soir); scene.environmentIntensity = CIEL * (1 - .5 * soir); lampe.intensity = .35 * (1 - .5 * soir);
			if (vers && etat === 'ferme' && ouvert > .93) { etat = 'vient'; t = 0; }
			t += dt;
			if (etat === 'vient' && t > o.trajet) { venue = Math.min(1, venue + dt / .9); if (venue === 1) { rang = -1; if (montree) ecrire(); else { etat = 'montre'; t = 0; } } }
			if (etat === 'montre' && t > DUREE) { montree = true; ecrire(); }
			if (etat === 'ecrit') { prochaine -= dt; if (prochaine < 0 && ecrit < mot.length) { ecrit += 1; prochaine = .055 + .07 * Math.abs(Math.sin(ecrit * 7.3)) + (mot[ecrit - 1] === ' ' ? .16 : 0); } if (ecrit === mot.length) { etat = 'pret'; t = 0; } }
			if (etat === 'range') { let reste = 0; [...papiers.values()].forEach((h, i) => { const k = doux(t - i * .09, 0, .6); h.corps.scale.setScalar(h.s1 * (1 - k) + 1e-4); h.corps.rotation.z = k * 2.4; h.corps.position.z += k * dt * 1.6; if (k < 1) reste += 1; }); if (!reste) { for (const h of papiers.values()) { h.corps.removeFromParent(); h.papier.forme.dispose(); } papiers.clear(); ecrire(); } }
			if (holo) (etat === 'pose' ? poser : projeter)(dt);
			else { for (const x of [faisceau, rond]) x.u.force.value *= Math.exp(-dt * 6); }
			faisceau.visible = faisceau.u.force.value > .01; rond.visible = rond.u.force.value > .01;
			if (souffle) { souffle.reste -= dt * 3; souffle.lumiere.u.force.value = Math.max(0, souffle.reste) ** 2; souffle.pivot.scale.multiplyScalar(1 - dt * .5); if (souffle.reste <= 0) { eteindre(souffle); souffle = null; } }
			/* La touche : elle appelle quand elle attend, elle descend quand on l'enfonce. */
			const appelle = ['pret', 'tourne'].includes(etat), bat = appelle ? .5 + .5 * Math.sin(t * 4.2 - 1.6) : 0, choix = ['ecrit', 'pret', 'tourne'].includes(etat) && aFaire().length > 1;
			for (const [n, c] of Object.entries(cles)) {
				c.appui = Math.max(0, c.appui - dt * 4.5); c.enfonce += ((c.appui > .35 ? 1 : 0) - c.enfonce) * Math.min(1, dt * 26);
				const clair = Math.max(n === 'entree' ? bat * (etat === 'pret' ? 1 : .45) : choix ? .3 : 0, c.enfonce) * doux(ouvert, .8, 1);
				c.cle.position.y = DESSUS - .016 * c.enfonce; c.peau.emissiveIntensity += (clair * 1.5 - c.peau.emissiveIntensity) * Math.min(1, dt * 14);
			}
			dernier += dt; if (ouvert > .3 && (dernier > .033 || bouge)) { dessiner(dernier); dernier = 0; }
			pc.tout.updateMatrixWorld(true);
			for (const [n, c] of Object.entries(cles)) c.cle.localToWorld(o.reperes[n === 'entree' ? 'cle' : n].set(c.touche.x, 0, c.touche.z));
			/* Un point de l'écran, en pixels de son image. */
			const sur = (v, x, y) => pc.ecran.localToWorld(v.set((x / LE - .5) * ORDINATEUR.EL, (.5 - y / HE) * ORDINATEUR.EH, 0));
			if (o.petit) { sur(o.reperes.haut, 920, 150); sur(o.reperes.bas, 920, 390); } else { sur(o.reperes.liste[0], 620, LISTE - LIGNE / 2); sur(o.reperes.liste[1], 1240, LISTE + LIGNE * (ORDRE.length - .5)); }
			o.reperes.holo.copy(HOLO);
			pc.ecran.localToWorld(o.reperes.sea.set(ORDINATEUR.EL * .415, -ORDINATEUR.EH * .345, 0));
			const vit = !pose || soir !== vers || vers > 0 || !!souffle || bouge; bouge = false;
			return vit;
		},
	});
	Object.defineProperties(o, { choix: { get: () => ['ecrit', 'pret', 'tourne'].includes(etat) && aFaire().length > 1 }, combien: { value: ORDRE.length }, etat: { get: () => etat }, ouvert: { get: () => ouvert }, vers: { get: () => vers }, nom: { get: () => nom }, mot: { get: () => mot }, t: { get: () => t } });
	/* L'ombre ne se recalcule que lorsque le capot bouge. */
	fenetre.shadow.autoUpdate = false; fenetre.shadow.needsUpdate = true;
	dessiner(0);
	return o;
};
