/*
 * Les vrais objets, dans l'écran : posés en rang au menu, un seul de côté dans une liste, puis au milieu, en main.
 *   const s = CabScene(marques);    null sans WebGL ; marques : les logos, chargés, par nom
 *   s.toile, transparente ; s.rendu, s.lumiere : pour l'écran qui la porte (ecran.js)
 *   s.cadrer(l, h)                  la taille de la dalle, en pixels
 *   await s.charger(cle, fiche)     prépare un objet (ce que lit CabObjets) ; il paraît dès qu'il est prêt, si on l'attend
 *   s.montrer(vue, cles, sens, pose) vue : « rang » (jusqu'à quatre, le premier devant), « cote » ou « face » (le premier seul), ou rien. sens [dx, dy] : par où arrive ce qui arrive ; ce qui part sort en face, et d'abord : jamais deux objets l'un sur l'autre (Clément, 27/12/2026, 7 h 04) ; pose { tour, pique } : comment il se tient, s'il ne se montre pas de trois quarts
 *   s.ouvrir(k)                     le téléphone de l'atelier (clé « eclate », eclate.js), de 0 fermé à 1 en pièces
 *   s.tourner(dx, dy) puis s.lacher()   en pixels : l'objet suit le doigt, puis garde son élan ; s.pousser(x, y, dt) : au manche d'une manette
 *   s.approcher(k)                  de 1 à 2,2 : on le regarde de près ; s.pres : où l'on en est
 *   s.colorer(cle, teinte)
 *   s.vivre(dt)                     avance, dessine si quelque chose bouge ; rend faux au repos ; s.calme = true : tout est posé d'emblée
 *   s.tenu()                        l'objet montré seul, dans la dalle, en pixels : { x, y, l, h }, ou rien
 * Tout est un ressort amorti : on l'interrompt à tout moment, il repart d'où il est. Le même objet passe d'une vue à l'autre sans jamais quitter l'écran.
 */
window.CabScene = (marques) => {
	const toile = Object.assign(document.createElement('canvas'), { className: 'osc__objets' }), gl = toile.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' });
	if (!gl) return null;
	const rendu = new THREE.WebGLRenderer({ canvas: toile, context: gl, alpha: true });
	rendu.toneMapping = THREE.NeutralToneMapping;
	rendu.toneMappingExposure = 1.1;
	rendu.setClearColor(0, 0);
	let studio = null;
	/* Le même studio pour l'écran et pour ce qu'il montre ; ses reflets ne se calculent qu'une fois. */
	function lumiere(s) {
		const partout = new THREE.HemisphereLight('#ffffff', '#f3e6d4', .75), lampe = new THREE.DirectionalLight('#fff8ef', 1.25);
		if (!studio) { const essai = new THREE.Scene(); ORDINATEUR.eclairer(essai, rendu, { force: 1.15 }); studio = essai; }
		lampe.position.set(-6, 5, 9);
		s.environment = studio.environment; s.environmentIntensity = studio.environmentIntensity;
		s.add(partout, lampe);
		rendu.shadowMap.enabled = false;
	}
	const scene = new THREE.Scene(), CHAMP = 24, D = 1 / Math.tan(CHAMP * Math.PI / 360), camera = new THREE.PerspectiveCamera(CHAMP, 1, .5, 40), atelier = CabObjets(Math.min(8, rendu.capabilities.getMaxAnisotropy()), marques);
	camera.position.z = D;
	lumiere(scene);
	const borner = (v, a, b) => Math.min(b, Math.max(a, v));
	/* La hauteur visible va de -1 à 1 ; A : la largeur, dans la même mesure. debout : au téléphone ; bas : au téléphone couché. */
	let taille = { l: 1, h: 1 }, A = 1.78, debout = false, bas = false, reveil = true, saisie = false, pres = 1, part = 1, lentes = 0, calme = false;
	const objets = new Map(), attentes = new Map();
	/* arrivees : ce qui entre dès que la scène est vide. SORTIE : la raideur de qui s'en va, plus vif que qui arrive. */
	const SORTIE = 130;
	let vue = null, cles = [], ouverture = null, ouvre = 0, arrivees = [];
	const ressort = (x, raideur) => ({ x, v: 0, vers: x, raideur });

	function ajouter(cle, o) {
		if (o.jumeau) o.jumeau = null;
		o.tout.visible = false;
		scene.add(o.tout);
		objets.set(cle, { ...o, la: false, part: false, x: ressort(0, 58), y: ressort(0, 58), z: ressort(0, 58), s: ressort(1, 58), tour: ressort(-.42, 34), pique: ressort(.06, 50), teinte: ressort(1, 30) });
	}
	function charger(cle, fiche) {
		if (!attentes.has(cle)) attentes.set(cle, (async () => {
			if (cle === 'eclate') { ajouter(cle, CabEclate(fiche)); ouverture = ressort(0, 14); ouverture.vers = ouvre; } else ajouter(cle, await atelier.creer(fiche));
			if (cles.includes(cle)) montrer(vue, cles, null, tenue);
		})().catch(() => attentes.delete(cle)));
		return attentes.get(cle);
	}

	/* Où chacun se tient, dans chaque vue. Aux côtés d'un ordinateur, un écouteur reste petit : grand dit de combien. */
	const grand = (o) => .74 + .26 * Math.min(1, Math.max(o.l, o.h)), large = (o) => o.l * .92 + o.p * .4;
	const VUES = {
		/* En rang : le premier devant, les autres derrière lui, de biais, sur le même sol. */
		rang(liste) {
			const [x0, x1, milieu, haut] = debout ? [-.88 * A, .88 * A, -.53, .66] : [(bas ? .24 : .02) * A, .94 * A, -.2, 1.04], pas = liste.map((o, i) => (i === liste.length - 1 ? large(o) : large(o) * .74 + .05));
			const tout = pas.reduce((t, p) => t + p, 0), s = Math.min(haut / Math.max(...liste.map((o) => o.h)), (x1 - x0) / tout) * (liste.length > 1 ? .97 : grand(liste[0]) * .97);
			const sol = milieu - Math.max(...liste.map((o) => o.h)) * s / 2;
			let x = (x0 + x1 - tout * s) / 2;
			return liste.map((o, i) => { const c = { x: x + large(o) * s / 2, y: sol + o.h * s / 2, z: -i * .34 * s, s, tour: -.42, pique: .05 }; x += pas[i] * s; return c; });
		},
		cote: ([o]) => [{ x: debout ? 0 : .47 * A, y: debout ? -.55 : bas ? -.3 : -.2, z: 0, s: Math.min((debout ? .7 : bas ? 1.04 : 1.2) / o.h, (debout ? 1.5 : .84) * A / Math.hypot(o.l, o.p * .7)) * grand(o), tour: -.42, pique: o.incline ?? .06 }],
		face: ([o]) => [{ x: 0, y: debout ? .1 : bas ? .17 : .09, z: 0, s: Math.min((debout ? 1.12 : bas ? 1.26 : 1.5) / o.h, (debout ? 1.7 : 1.24) * A / Math.hypot(o.l, o.p * .7)) * (.4 + .6 * grand(o)), tour: -.42, pique: o.incline ?? .06 }],
	};
	let tenue = {};
	function montrer(quoi, liste, sens, pose = {}) {
		vue = quoi; cles = quoi ? liste : []; tenue = pose;
		const vus = cles.slice(0, quoi === 'rang' ? 4 : 1), prets = vus.filter((c) => objets.has(c)), places = prets.length ? VUES[quoi](prets.map((c) => objets.get(c))) : [];
		const [dx, dy] = sens ?? [0, 0];
		/* De côté, un objet seul en scène traverse l'écran ; près de la colonne, il ne passe jamais sous les mots : il grandit ou s'efface sur place, en glissant à peine. */
		const loin = quoi === 'face' ? A * 1.1 + .5 : .16 * A, surPlace = !dy && (!dx || quoi !== 'face');
		/* Qui n'est plus attendu s'en va, plus loin que le bord : il n'y ralentit pas. */
		for (const [c, o] of objets) if (o.la && !o.part && !prets.includes(c)) {
			o.part = true;
			o.x.vers -= dx * loin * 1.8; o.y.vers += dy * 4;
			if (surPlace) o.s.vers = -.3 * o.s.x;
			for (const k of ['x', 'y', 's']) o[k].raideur = SORTIE;
		}
		arrivees = [];
		prets.forEach((c, i) => {
			const o = objets.get(c), but = { ...places[i], ...pose };
			/* Déjà là, il glisse d'une vue à l'autre. Sinon il attend que la scène soit vide, puis arrive du côté où l'on va ; sans côté, il grandit à sa place. */
			if (o.la) { placer(o, but, quoi); return; }
			arrivees.push(() => {
				for (const k of ['x', 'y', 'z', 's', 'tour', 'pique']) { o[k].x = but[k]; o[k].v = 0; }
				o.x.x += dx * loin; o.y.x -= dy * 2.3;
				if (surPlace) o.s.x = but.s * .02;
				o.tour.x -= .5;
				placer(o, but, quoi);
			});
		});
		entrer();
		saisie = false; pres = 1; reveil = true;
	}
	/* Vers sa place. Le plus court chemin vers sa pose, sans défaire les tours qu'on lui a faits. */
	function placer(o, but, quoi) {
		o.la = true; o.part = false;
		for (const k of ['x', 'y', 'z', 's']) { o[k].vers = but[k]; o[k].raideur = 58; }
		o.tour.vers = but.tour + (quoi === 'rang' || !saisie ? Math.round((o.tour.x - but.tour) / (2 * Math.PI)) * 2 * Math.PI : 0);
		o.pique.vers = but.pique;
	}
	/* La scène est vide de ceux qui partaient : la suite entre. */
	function entrer() { if (!arrivees.length || [...objets.values()].some((o) => o.la && o.part)) return; for (const f of arrivees) f(); arrivees = []; reveil = true; }

	const seul = () => (vue === 'cote' || vue === 'face' ? objets.get(cles[0]) : null);
	function tourner(dx, dy) {
		const o = seul(), k = 2 * Math.PI / Math.min(620, taille.l * 1.1);
		if (!o) return;
		saisie = true;
		o.tour.vers += dx * k;
		o.pique.vers = borner(o.pique.vers + dy * k * .7, -.9, 1.1);
		/* Sous le doigt, il suit sans retard ; sa vitesse reste celle du geste. */
		o.tour.v = o.tour.v * .5 + (o.tour.vers - o.tour.x) * 30; o.tour.x = o.tour.vers; o.pique.x = o.pique.vers; o.pique.v = 0;
		reveil = true;
	}
	function lacher() { const o = seul(); if (!saisie || !o) return; saisie = false; o.tour.v = borner(o.tour.v, -16, 16); o.tour.vers = o.tour.x + o.tour.v * .34; reveil = true; }

	/* De petits pas : un ressort reste juste quand une image tarde. */
	function avancer(r, dt) {
		if (r.x === r.vers && !r.v) return false;
		if (calme) { r.x = r.vers; r.v = 0; return true; }
		const frein = 2 * Math.sqrt(r.raideur);
		for (let t = dt; t > 0; t -= 1 / 240) { const p = Math.min(t, 1 / 240); r.v += (r.raideur * (r.vers - r.x) - frein * r.v) * p; r.x += r.v * p; }
		if (Math.abs(r.vers - r.x) < .0006 && Math.abs(r.v) < .004) { r.x = r.vers; r.v = 0; }
		return true;
	}
	const zoom = ressort(1, 60), onde = { temps: 0, passe: 0 };
	function vivre(dt) {
		let bouge = reveil;
		reveil = false;
		const main = seul();
		/* Le doigt s'arrête sans se lever : l'élan se perd. */
		if (saisie && main) main.tour.v *= Math.exp(-14 * dt);
		zoom.vers = pres;
		bouge = avancer(zoom, dt) || bouge;
		if (ouverture) bouge = avancer(ouverture, dt) || bouge;
		for (const o of objets.values()) if (o.la) {
			for (const k of ['x', 'y', 'z', 's']) bouge = avancer(o[k], dt) || bouge;
			if (!(saisie && o === main)) for (const k of ['tour', 'pique']) bouge = avancer(o[k], dt) || bouge;
			/* Sorti de l'écran, il n'existe plus. */
			if (o.part && (o.s.x < .02 || Math.abs(o.x.x) > A + o.s.x || Math.abs(o.y.x) > 1 + o.s.x || (o.x.x === o.x.vers && o.y.x === o.y.vers && o.s.x === o.s.vers))) { o.la = o.part = false; o.tout.visible = false; }
			if (o.teinte.x !== o.teinte.vers) {
				bouge = avancer(o.teinte, dt) || bouge;
				/* L'écran s'éteint, l'appareil change, l'écran se rallume. */
				if (o.attend && o.teinte.x > .5) { o.teindre(o.attend); o.attend = null; }
				o.allumer(borner(Math.abs(o.teinte.x * 2 - 1), 0, 1));
			}
		}
		entrer();
		/* Une machine qui peine dessine un peu plus gros pendant le mouvement ; à l'arrêt, la netteté revient. La toile se redessine aussitôt : changer sa taille l'efface. */
		if (bouge) { lentes = Math.max(0, lentes + (dt > .028 ? 1 : -.5)); if (lentes > 10 && part > .7) { lentes = 0; part = Math.max(.7, part - .15); } } else if (part < 1) { part = 1; dessiner(); return false; }
		/* Le fond d'écran d'un appareil ondule, trente fois par seconde, tant que l'écran des rayons est éveillé (etagere.js) : seul, il ne le réveille pas. */
		const fond = !calme && (onde.passe += dt) > .03 && [...objets.values()].some((o) => o.la && o.fond);
		if (fond) { onde.temps += onde.passe; onde.passe = 0; atelier.onduler(onde.temps); }
		if (bouge || fond) dessiner();
		return bouge || reveil;
	}
	function dessiner() {
		const fin = Math.min(devicePixelRatio, 2) * part, L = Math.floor(taille.l * fin), H = Math.floor(taille.h * fin);
		if (toile.width !== L || toile.height !== H) { rendu.setPixelRatio(fin); rendu.setSize(taille.l, taille.h, false); }
		if (ouverture) objets.get('eclate').ouvrir(ouverture.x);
		for (const o of objets.values()) {
			o.tout.visible = o.la;
			if (!o.la) continue;
			o.tout.position.set(o.x.x, o.y.x, o.z.x);
			o.tout.scale.setScalar(Math.max(.001, o.s.x * (o === seul() ? zoom.x : 1)));
			o.tout.rotation.set(o.pique.x, o.tour.x, 0, 'XYZ');
		}
		rendu.render(scene, camera);
	}
	return {
		toile, rendu, lumiere, charger, montrer, tourner, lacher, vivre, montrerNet: dessiner,
		cadrer(l, h) { taille = { l, h }; A = l / h; debout = h > l; bas = h < 300; camera.aspect = A; camera.updateProjectionMatrix(); if (vue) montrer(vue, cles, null, tenue); dessiner(); },
		ouvrir(k) { ouvre = k; if (ouverture) { ouverture.vers = k; reveil = true; } },
		pousser(x, y, dt) { const o = seul(); if (!o) return; o.tour.vers += x * dt * 4.2; o.pique.vers = borner(o.pique.vers + y * dt * 2.4, -.9, 1.1); reveil = true; },
		approcher(k) { pres = borner(k, 1, 2.2); reveil = true; },
		get pres() { return pres; },
		colorer(cle, hex) { const o = objets.get(cle); if (!o) return; o.attend = hex; o.teinte.x = o.teinte.x < .5 ? o.teinte.x : Math.max(0, 1 - o.teinte.x); o.teinte.vers = 1; reveil = true; },
		set calme(v) { calme = v; reveil = true; },
		tenu() {
			const o = seul();
			if (!o?.la) return null;
			const k = taille.h / 2, s = o.s.x * zoom.x, l = Math.max(56, Math.hypot(o.l, o.p) * s * k), h = Math.max(56, o.h * s * k);
			return { x: taille.l / 2 + o.x.x * k - l / 2, y: taille.h / 2 - o.y.x * k - h / 2, l, h };
		},
		/* Pour les essais : ce qui est à l'image, et où. */
		tous: () => [...objets].filter(([, o]) => o.la).map(([cle, o]) => ({ cle, part: o.part })),
		etat: () => [...objets].filter(([, o]) => o.la && !o.part).map(([cle, o]) => ({ cle, nom: o.nom, x: o.x.vers / A, y: o.y.vers, demi: [o.l * o.s.vers / 2 / A, o.h * o.s.vers / 2] })),
	};
};
