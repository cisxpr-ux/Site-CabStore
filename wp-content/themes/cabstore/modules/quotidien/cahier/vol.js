/*
 * La feuille des Études qui quitte la table : elle se plie dans l'origami demandé (pliage.js, origamis.js), dessins compris, attend, joue, et revient se déplier à sa place.
 *   const a = CabVol(matieres, page)               page : la texture de la feuille nue ; a.groupe : à poser dans la scène (il compte en pixels du panneau, z vers nous)
 *   a.cadrer(l, h, feuille)                        feuille : { x, y, l, h, angle, coin }, à plat sur la table, en pixels
 *   a.prendre(encre, nom)                          la feuille quitte la photo avec ce qu'on y a dessiné ; a.tirer(k) : le pliage suit le doigt, de 0 à 1 ; a.lacher(oui) : il finit seul, ou se rouvre
 *   a.tenir(x, y) ; a.lancer(vx, vy)               le doigt le porte ; il part, en pixels par seconde
 *   a.vivre(dt)                                    un pas de temps ; dit s'il est en l'air ; a.etat : plat, tire, plie, attend, tenu, vole, rentre, deplie ; a.lieu() : où il est, et sa taille
 *   a.montrer(encre)                               la feuille à plat, dessinée en 3D : pour quand la caméra quitte l'aplomb ; a.montrer(null) la rend à la photo
 * L'avion vole. La grue et le papillon volent aussi, en battant des ailes. Le bateau, la baleine et l'étoile glissent sur la table. Un origami part d'un carré : la bande du haut, celle de la spirale, se détache et reste là.
 */
window.CabVol = (matieres, page) => {
	const V = THREE.Vector3, Q = () => new THREE.Object3D().quaternion, PI = Math.PI, D = PI / 180, borner = (x, a, b) => Math.min(b, Math.max(a, x)), tour = (a) => Math.atan2(Math.sin(a), Math.cos(a)), doux = (k, a, b) => { const t = borner((k - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, X = new V(1, 0, 0), Y = new V(0, 1, 0), Z = new V(0, 0, 1);
	/* La feuille : douze carreaux de large, quatorze de haut ; son demi-côté vaut 1. */
	const HAUT = 7 / 6, BANDE = 1 / 6, groupe = new THREE.Group(), corps = new THREE.Group(), tourne = new THREE.Group();
	groupe.rotation.x = -PI / 2; corps.add(tourne); groupe.add(corps);
	let pli = null, objet = null, bande = null, plane = null, feuille = null, L = 1, H = 1, U = 1, petit = 1, encre = null, modele = null, nom = '', batte = 0;
	let etat = 'plat', k = 0, t = 0, seul = 0, horloge = 0, long = 1;
	const p = new V(), v = new V(), q = Q(), attente = { p: new V(), q: Q(), cap: 0 }, vol = { cap: 0, roulis: 0, tangage: 0, vire: 0, force: 0, sens: 1, boucle: 0, va: 0 }, doigt = new V(), depart = { p: new V(), v: new V(), q: Q() }, u = new V(), w = Q(), droit = Q(), pose = Q(), vue = Q();

	/* Où un point du papier tombe dans l'image de la feuille : il a tourné de tant, et son milieu est plus bas de tant. */
	const placer = (angle, bas) => { const c = Math.cos(angle * D), s = Math.sin(angle * D); return { place: [c / 2, s / 2, -s / 2 / HAUT, c / 2 / HAUT], centre: [.5, .5 - bas / 2 / HAUT] }; };
	const coin = (angle, x, y) => { const e = feuille.coin, c = Math.cos(angle * D), s = Math.sin(angle * D); return [[x, y + e], [x - e, y]].map(([a, b]) => [a * c - b * s, a * s + b * c]); };
	const jeter = (o) => { o?.forme.dispose(); o?.removeFromParent(); };
	const fabriquer = (m, reglages, coins) => { const f = CabPliage(m, { coin: coins }); return [f, matieres.objet(f, { feuille: page, encre, use: .5, ...reglages })]; };

	function cadrer(l, h, f) {
		[L, H, feuille] = [l, h, { ...f, coin: f.coin / (f.l / 2) }];
		U = f.l / 2; long = f.h;
		if (etat !== 'plat') { mesurer(); if (etat === 'attend') p.copy(attente.p); }
		if (plane) montrer(true);
	}
	/* L'attente : au milieu du panneau, à la hauteur de la feuille ; plié, il rapetisse pour pouvoir tourner dans le cadre. */
	function mesurer() {
		const n = pli.k; pli.plier(1); droit.copy(CabPosture(modele));
		let r = 0, bas = 0;
		for (let i = 0; i < pli.nombre; i += 1) { u.set(...[0, 1, 2].map((c) => pli.points[i * 3 + c] - pli.centre[c])).applyQuaternion(droit); r = Math.max(r, Math.hypot(u.x, u.y)); bas = Math.min(bas, u.z); }
		pli.plier(n ?? 0);
		petit = nom === 'avion' ? Math.min(1, .27 * L / long, .46 * H / long) : Math.min(1, Math.min(.15 * L, .27 * H) / (r * U));
		attente.cap = modele.cap * D;
		attente.p.set(feuille.x + feuille.l / 2 - L * .4, H / 2 - feuille.y - feuille.h / 2, nom === 'avion' ? 26 : -bas * U * petit + 1);
		attente.q.setFromAxisAngle(Z, attente.cap);
	}
	/* Le milieu de ce qu'on plie, à plat sur la table : la feuille entière, ou son carré du bas. */
	const chez = (bas) => u.set(feuille.x + feuille.l / 2 - L / 2 - Math.sin(-feuille.angle) * -bas * U, H / 2 - feuille.y - feuille.h / 2 - Math.cos(feuille.angle) * bas * U, 0);
	/* Où en est la feuille à k : elle se soulève, se penche vers nous pour montrer ses plis, puis se tourne et devient petite. */
	function poser(ou) {
		const leve = doux(ou, 0, .22) * (1 - .72 * doux(ou, .8, 1)), penche = doux(ou, .06, .26) * (1 - doux(ou, .8, 1)), fin = doux(ou, .84, 1);
		p.copy(chez(modele.carre)).lerp(attente.p, doux(ou, .04, .6));
		p.z = fin * attente.p.z + (1 - fin) * leve * Math.min(L, H) * .3;
		q.setFromAxisAngle(Z, tour(attente.cap - PI / 2 + feuille.angle) * fin + PI / 2 - feuille.angle);
		q.premultiply(w.setFromAxisAngle(X, -.62 * penche)).premultiply(w.setFromAxisAngle(Y, .3 * penche * Math.sin(ou * 5)));
		/* De la feuille à l'objet : le haut de la page regarde d'abord le nez, puis chacun prend sa posture. */
		w.setFromAxisAngle(Z, -PI / 2 - modele.tourne * D * (1 - doux(ou, 0, .3)));
		vue.setFromEuler(new THREE.Object3D().rotation.set(...pli.vue.map((a) => a * D)));
		pose.copy(w).multiply(vue).slerp(droit, fin);
		corps.scale.setScalar(U * (1 + (petit - 1) * doux(ou, .2, 1)));
	}
	function prendre(dessin, quoi) {
		nom = quoi; modele = { ...CabOrigamis[nom] }; modele.carre = nom === 'avion' ? 0 : BANDE;
		encre?.dispose(); encre = new THREE.CanvasTexture(dessin); encre.anisotropy = 4;
		jeter(objet); jeter(bande); bande = null;
		const c = modele.tourne;
		[pli, objet] = fabriquer(modele, placer(c, modele.carre), coin(c, 1, nom === 'avion' ? -HAUT : -1));
		tourne.add(objet);
		/* La bande de la spirale : elle reste sur la table. */
		if (modele.carre) { [, bande] = fabriquer({ papier: [[-1, 1 - BANDE], [1, 1 - BANDE], [1, HAUT], [-1, HAUT]], etapes: [] }, placer(0, 0)); etendre(bande); }
		mesurer(); etat = 'tire'; k = 0; seul = 0; batte = 0; corps.visible = true;
	}
	function etendre(o) { o.scale.setScalar(U); o.position.copy(chez(0)); o.rotation.z = -feuille.angle; groupe.add(o); }
	function montrer(dessin) {
		jeter(plane); plane = null;
		if (!dessin) return;
		if (dessin !== true) { encre?.dispose(); encre = new THREE.CanvasTexture(dessin); encre.anisotropy = 4; }
		[, plane] = fabriquer({ papier: [[-1, -HAUT], [1, -HAUT], [1, HAUT], [-1, HAUT]], etapes: [] }, placer(0, 0), coin(0, 1, -HAUT));
		etendre(plane);
	}
	function tirer(a) { if (etat === 'tire') k = borner(a, 0, .34); }
	function lacher(oui) { if (etat === 'tire') { etat = oui ? 'plie' : 'deplie'; seul = 0; } }
	function tenir(x, y) { if (etat !== 'attend' && etat !== 'tenu') return; if (etat === 'attend') { v.set(0, 0, 0); vol.cap = attente.cap; } etat = 'tenu'; doigt.set(x - L / 2, H / 2 - y, nom === 'avion' || modele.ailes ? 70 : attente.p.z); }
	function lancer(vx, vy) {
		if (etat !== 'attend' && etat !== 'tenu') return;
		const vite = Math.hypot(vx, vy);
		if (vite < L * .28) { etat = 'attend'; return; }
		Object.assign(vol, { cap: Math.atan2(-vy, vx), force: borner((vite - L * .28) / (L * 1.5), 0, 1), roulis: 0, tangage: 0, vire: 0, boucle: 0 });
		/* Il tournera du côté où il a le plus de place. */
		vol.sens = Math.sign(-p.x * -Math.sin(vol.cap) + -p.y * Math.cos(vol.cap)) || 1;
		etat = 'vole'; t = 0;
	}
	/* Ceux qui ne planent pas : une boucle fermée qui part et revient à l'attente. Les ailes battent plus fort en montant ; le bateau tangue, la baleine plonge du nez, l'étoile tourne sur elle-même. */
	function jouer(dt) {
		t += dt;
		const vole = !!modele.ailes, T = vole ? 4.2 : 3.4, a = Math.min(1, t / T), s = a * a * a * (a * (6 * a - 15) + 10), g = 2 * PI * s, sens = vol.sens, avant = u.copy(p);
		/* Ce qui glisse reste du côté de la feuille : il ne passe pas sur l'ordinateur. */
		const rx = L * (vole ? .27 : .11), ry = H * (vole ? .24 : .16), c = attente.cap, gauche = vole ? 0 : -L * .07 * (1 - Math.cos(g)), x = rx * Math.sin(g), y = ry * (1 - Math.cos(g)) * .9 * sens, haut = Math.sin(PI * doux(a, 0, 1)) ** 2;
		p.set(attente.p.x + gauche + x * Math.cos(c) - y * Math.sin(c), attente.p.y + x * Math.sin(c) + y * Math.cos(c), attente.p.z + haut * Math.min(L, H) * (vole ? .34 : nom === 'baleine' ? .1 * (1 + Math.sin(g * 3)) : 0));
		/* La boucle est ramenée dans le cadre, sans jamais buter : elle se tasse vers le milieu. */
		const tasse = (z, m) => m * Math.tanh(z / m), kx = L * .36, ky = H * .27; p.x += (tasse(p.x, kx) - p.x) * haut; p.y += (tasse(p.y, ky) - p.y) * haut;
		v.copy(p).sub(avant).divideScalar(Math.max(dt, .004));
		const vite = Math.hypot(v.x, v.y);
		if (nom === 'etoile') { vol.cap = attente.cap + sens * g * 3; vol.roulis = vol.tangage = 0; }
		else {
			if (vite > L * .02) vol.cap += tour(Math.atan2(v.y, v.x) - vol.cap) * Math.min(1, dt * 7);
			vol.cap += tour(attente.cap - vol.cap) * doux(a, .82, 1) * Math.min(1, dt * 12);
			vol.roulis = (nom === 'bateau' ? .16 * Math.sin(t * 5) : -.3 * sens) * haut; vol.tangage = (vole ? .25 * Math.cos(PI * a) : nom === 'baleine' ? .35 * Math.cos(g * 3) : .08 * Math.sin(t * 7)) * haut;
		}
		batte = vole ? haut * modele.ailes * (.5 - .5 * Math.cos(t * 17)) : 0;
		orienter();
		if (a === 1) { etat = 'deplie'; k = 1; seul = -.35; }
	}
	/* Le vol : droit devant, un looping si le geste est fort, un tour au-dessus de la table, puis le retour. */
	function voler(dt) {
		t += dt;
		const croisiere = L * .42, elan = L * (.55 + .5 * vol.force), va = croisiere + (elan - croisiere) * Math.exp(-t * .9), fort = vol.force > .5, BOUCLE = 1.15, retour = 1.5 + 1.3 * vol.force + (fort ? BOUCLE : 0);
		const reste = attente.p.distanceTo(u.set(p.x, p.y, attente.p.z));
		if (fort && t > .28 && vol.boucle < 1) {
			vol.boucle = Math.min(1, vol.boucle + dt / BOUCLE);
			const a = 2 * PI * vol.boucle; vol.tangage = a - .3 * Math.sin(a); vol.roulis *= Math.exp(-dt * 8); vol.vire = 0;
			const s = Math.min(va, H * 1.25);
			v.set(Math.cos(vol.cap) * Math.cos(vol.tangage) * s, Math.sin(vol.cap) * Math.cos(vol.tangage) * s, Math.sin(vol.tangage) * s);
			if (vol.boucle === 1) vol.tangage = 0;
		} else {
			const autour = Math.atan2(p.y / H, p.x / L) + vol.sens * .85, cible = t > retour ? attente.p : u.set(Math.cos(autour) * L * .3, Math.sin(autour) * H * .27, 0);
			/* Les premiers instants, il file ; il ne vire qu'ensuite, ou s'il va sortir. */
			const dehors = Math.abs(p.x + Math.cos(vol.cap) * va * .35) > L * .46 || Math.abs(p.y + Math.sin(vol.cap) * va * .35) > H * .45, veut = t < .3 && !dehors ? 0 : borner(tour(Math.atan2(cible.y - p.y, cible.x - p.x) - vol.cap) * 3, -4.2, 4.2);
			vol.vire += (veut - vol.vire) * Math.min(1, dt * 6); vol.cap += vol.vire * dt;
			vol.roulis += (borner(-vol.vire * .3, -1, 1) - vol.roulis) * Math.min(1, dt * 7);
			const haut = Math.min(L, H) * (.3 + .06 * Math.sin(t * 2.1)), monte = borner((haut - p.z) * 1.6, -L * .2, L * .3);
			vol.tangage += (Math.atan2(monte, va) - vol.tangage) * Math.min(1, dt * 7);
			v.set(Math.cos(vol.cap) * va, Math.sin(vol.cap) * va, monte);
			if (t > retour && (reste < long * petit * 1.5 || t > retour + 2.2)) { etat = 'rentre'; t = 0; depart.p.copy(p); depart.v.copy(v); depart.q.copy(q); }
		}
		p.addScaledVector(v, dt);
		p.z = Math.max(20, p.z);
		orienter();
	}
	const orienter = () => q.setFromAxisAngle(Z, vol.cap).multiply(w.setFromAxisAngle(Y, -vol.tangage)).multiply(w.setFromAxisAngle(X, vol.roulis));
	/* Il se pose : sa vitesse s'éteint le long d'une courbe, son nez reprend le cap de l'attente. */
	const POSE = 1.05;
	function rentrer(dt) {
		t += dt;
		const a = Math.min(1, t / POSE), b = a * a, c = b * a, arrive = L * .16;
		p.copy(depart.p).multiplyScalar(2 * c - 3 * b + 1).addScaledVector(depart.v, (c - 2 * b + a) * POSE).addScaledVector(attente.p, 3 * b - 2 * c).addScaledVector(u.set(Math.cos(attente.cap) * arrive, Math.sin(attente.cap) * arrive, 0), (c - b) * POSE);
		q.copy(depart.q).slerp(attente.q, a * a * (3 - 2 * a));
		if (a === 1) { etat = 'deplie'; k = 1; seul = -.35; }
	}
	function vivre(dt) {
		if (etat === 'plat') { corps.visible = false; return false; }
		horloge += dt;
		const plie = pli.duree + .3;
		if (etat === 'plie') { seul += dt; k = Math.min(1, k + dt / plie); if (k === 1) { etat = 'attend'; t = 0; } }
		if (etat === 'deplie') { seul += dt; if (seul > 0) k = Math.max(0, k - dt / plie * 1.6); }
		if (['tire', 'plie', 'deplie'].includes(etat)) poser(k); else pose.copy(droit);
		if (etat === 'attend') {
			/* Un courant d'air passe : il frémit, le nez se lève, puis se calme. Ce qui est couché ne bouge qu'à peine. */
			t += dt;
			const vent = Math.max(0, Math.sin(horloge * 1.3)) ** 3, f = Math.exp(-dt * 7), leger = nom === 'avion' ? 1 : 0;
			p.lerp(u.copy(attente.p).setZ(attente.p.z + 10 * vent * leger), 1 - f);
			w.setFromAxisAngle(Y, leger * (-.05 - .16 * vent)); const la = Q().copy(attente.q).multiply(w).multiply(Q().setFromAxisAngle(X, leger * (.05 * Math.sin(horloge * 2.1) + .055 * vent * Math.sin(horloge * 31))));
			q.slerp(la, t < .4 ? 1 - f : 1);
			batte += ((modele.ailes ?? 0) * .22 * vent * (.5 + .5 * Math.sin(horloge * 9)) - batte) * Math.min(1, dt * 10);
		}
		if (etat === 'tenu') {
			/* Il suit le doigt, le nez dans le sens du geste. */
			const avant = u.copy(p); p.lerp(doigt, 1 - Math.exp(-dt * 16)); v.copy(p).sub(avant).divideScalar(Math.max(dt, .004));
			const vite = Math.hypot(v.x, v.y), nez = nom === 'avion' ? .12 : 0;
			if (vite > L * .12) vol.cap += tour(Math.atan2(v.y, v.x) - vol.cap) * Math.min(1, dt * 9 * Math.min(1, vite / L));
			vol.tangage = nez; vol.roulis = 0; q.slerp(w.copy(Q().setFromAxisAngle(Z, vol.cap)).multiply(Q().setFromAxisAngle(Y, -nez)), Math.min(1, dt * 12)); t = 0;
		}
		if (etat === 'vole') (nom === 'avion' ? voler : jouer)(dt); else if (etat === 'rentre') { rentrer(dt); batte *= Math.exp(-dt * 8); }
		/* Un battement : le dernier pli se rouvre un peu, et revient. */
		const fin = pli.etapes.at(-1);
		pli.k = k; pli.plier(k === 1 && batte > .002 ? 1 - batte * (fin[1] - fin[0]) * .8 : k); objet.suivre();
		tourne.quaternion.copy(pose); objet.position.set(...pli.centre.map((c) => -c * doux(k, 0, .15)));
		corps.position.copy(p); corps.quaternion.copy(q);
		if (etat === 'deplie' && k === 0) { etat = 'plat'; jeter(objet); jeter(bande); objet = bande = null; corps.visible = false; return false; }
		return true;
	}
	const taille = () => (nom === 'avion' ? long * petit : 2.1 * U * petit);
	const lieu = () => ({ x: p.x, y: p.y, z: p.z, taille: taille() });
	return { groupe, cadrer, prendre, tirer, lacher, tenir, lancer, montrer, vivre, lieu, get etat() { return etat; }, get nom() { return nom; }, get k() { return k; } };
};
