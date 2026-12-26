/* L'ordinateur de « Nos outils », en temps réel : celui de SEA (assets/3d/ordinateur.js), et sur son écran le clip de l'outil.
   Un seul moteur et une seule toile pour la page : outils.js charge ce fichier à la première vue, puis pose la toile sur la carte de devant.
   const s = CabScene(clips, pret);   clips : { outil: { clip, attente } } ; pret : appelé quand la première image est dessinée
   s.poser(boite, outil)              la toile entre dans cette boîte et l'ordinateur s'y ouvre ; sans outil, il n'est pas là
   s.montrer(outil, sens)             il se ferme, fait un tour, se rouvre sur ce clip ; on peut changer d'avis en route
   s.viser(x, y)                      il se tourne un peu, de -1 à 1 ; s.dormir() : plus rien ne tourne ; s.photo(outil) : l'image fixe (outils/clips.mjs) */
window.CabScene = (clips, pret) => {
	const toile = document.createElement('canvas');
	const gl = toile.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' });
	if (!gl) return null;
	const rendu = new THREE.WebGLRenderer({ canvas: toile, context: gl });
	rendu.toneMapping = THREE.NeutralToneMapping;
	rendu.toneMappingExposure = 1.04;
	const scene = new THREE.Scene();
	const lampe = ORDINATEUR.eclairer(scene, rendu);
	lampe.shadow.mapSize.set(1024, 1024);
	rendu.shadowMap.type = THREE.PCFShadowMap;
	rendu.shadowMap.autoUpdate = false;
	const pc = ORDINATEUR.creer('#c9ccd3', ORDINATEUR.pieces('ronde'));
	pc.calme = true;
	pc.angle = 108;
	pc.clos = pc.vers = 1;
	const porteur = new THREE.Group();
	porteur.add(pc.tout);
	scene.add(porteur);

	/* Le cadre fixe de la photo : la toile le contient toujours en entier, comme object-fit: contain. L'image fixe et la scène tombent donc au même endroit. */
	const FORME = 1.32, CHAMP = 21, RECUL = 8.35, camera = new THREE.PerspectiveCamera(CHAMP, FORME, 1, 30);
	const REPOS = { cap: -.2, haut: .25 };
	camera.position.set(0, .8 + Math.sin(REPOS.haut) * RECUL, Math.cos(REPOS.haut) * RECUL);
	camera.lookAt(0, .8, 0);

	const ecrans = {};
	/* Un écran : son image d'attente tout de suite, son clip dès qu'il joue. */
	function ecran(outil) {
		if (ecrans[outil]) return ecrans[outil];
		const e = ecrans[outil] = { neuve: true };
		const habiller = (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; };
		const image = new Image();
		e.image = new Promise((fin) => { image.onload = image.onerror = fin; });
		e.image.then(() => { if (!e.film) { e.carte = habiller(new THREE.Texture(image)); e.carte.needsUpdate = true; e.neuve = true; reveiller(); } });
		image.src = clips[outil].attente;
		e.video = Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true, preload: 'auto', src: clips[outil].clip });
		/* La texture de three ne se met à jour qu'à chaque image du film : entre deux, on ne redessine rien. */
		const image_suivante = () => { if (!e.film) { e.carte?.dispose(); e.carte = habiller(new THREE.VideoTexture(e.video)); e.film = true; } e.neuve = true; e.video.requestVideoFrameCallback?.(image_suivante); reveiller(); };
		if (e.video.requestVideoFrameCallback) e.video.requestVideoFrameCallback(image_suivante); else e.video.addEventListener('timeupdate', image_suivante);
		return e;
	}

	let boite = null, actuel = null, voulu = null, image = 0, avant = 0, eveille = false, montre = false, elan = 0;
	/* Ce qui bouge : le tour, la présence, le regard. Des ressorts sans rebond, qui gardent leur élan quand on les interrompt. */
	const tour = { x: 0, v: 0, vers: 0 }, presence = { x: 0, v: 0, vers: 0 }, cote = { x: 0, v: 0, vers: 0 }, pli = { x: 0, v: 0, vers: 0 };
	const ressort = (r, raideur, dt) => {
		const frein = 2 * Math.sqrt(raideur) * .94;
		for (let t = dt; t > 0; t -= 1 / 240) { const p = Math.min(t, 1 / 240); r.v += (raideur * (r.vers - r.x) - frein * r.v) * p; r.x += r.v * p; }
		if (Math.abs(r.vers - r.x) < .0006 && Math.abs(r.v) < .004) { r.x = r.vers; r.v = 0; return false; }
		return true;
	};

	function habiter(outil) {
		if (actuel && ecrans[actuel]) ecrans[actuel].video.pause();
		actuel = outil;
		if (outil) { const e = ecran(outil); e.video.currentTime = 0; e.video.play().catch(() => {}); e.neuve = true; }
	}

	function avancer(dt) {
		if (voulu !== actuel) {
			/* Le capot se pose, puis l'écran change : personne ne voit la coupe. */
			pc.basculer(true);
			if (voulu ? pc.clos > .93 || presence.x < .02 : presence.x < .02) habiter(voulu);
		} else if (actuel && tour.vers - tour.x < .3 && tour.x - tour.vers < .3) pc.basculer(false);
		/* Il ne tourne que presque fermé : ouvert, le capot sortirait de la carte. */
		if (elan && pc.clos > .55) { tour.vers += elan; elan = 0; }
		/* Vers le magasin, il se ferme d'abord, puis s'en va. */
		presence.vers = voulu || pc.clos < .7 ? 1 : 0;
		const bouge = [ressort(tour, 40, dt), ressort(presence, 60, dt), ressort(cote, 50, dt), ressort(pli, 50, dt)].some(Boolean) | pc.vivre(dt);
		/* La vitre ajoute ses reflets : l'image leur laisse un peu de place, sinon ses blancs se confondent. */
		pc.verre.color.multiplyScalar(.9);
		const clos = Math.min(1, Math.max(0, pc.clos)), la = Math.max(0, presence.x);
		pc.tout.rotation.set(.42 * clos + .05 * pli.x, REPOS.cap * (1 - clos) + tour.x * 2 * Math.PI + .16 * cote.x, 0, 'XYZ');
		porteur.position.y = clos * clos * .74 + (1 - la) * -.3;
		porteur.scale.setScalar(Math.max(.001, (1 - .2 * clos) * la));
		pc.sol.material.opacity = .62 * (1 - clos) * la;
		porteur.visible = la > .01;
		return bouge;
	}

	function dessiner() {
		const e = ecrans[actuel];
		/* Une image et un film ne se lisent pas de la même façon : la matière se refait quand on passe de l'une à l'autre. */
		if (e && pc.verre.map !== e.carte) { pc.verre.map = e.carte; pc.verre.needsUpdate = true; }
		rendu.shadowMap.needsUpdate = true;
		rendu.render(scene, camera);
		if (e) e.neuve = false;
	}
	function tourner(maintenant) {
		image = 0;
		const bouge = avancer(avant ? Math.min(.05, (maintenant - avant) / 1000) : .001);
		avant = maintenant;
		if (bouge || ecrans[actuel]?.neuve) dessiner();
		if (!montre && ecrans[actuel]?.carte) { montre = true; pret(); }
		if (bouge || elan || voulu !== actuel) reveiller(); else avant = 0;
	}
	function reveiller() { if (eveille && !image) image = requestAnimationFrame(tourner); }

	function cadrer() {
		const l = toile.clientWidth, h = toile.clientHeight;
		if (!l || !h) return;
		rendu.setPixelRatio(Math.min(devicePixelRatio, 2));
		rendu.setSize(l, h, false);
		camera.aspect = l / h;
		camera.fov = l / h > FORME ? CHAMP : 2 * Math.atan(Math.tan(CHAMP * Math.PI / 360) * FORME / camera.aspect) * 180 / Math.PI;
		camera.updateProjectionMatrix();
		if (eveille) { avancer(0); dessiner(); }
	}
	new ResizeObserver(cadrer).observe(toile);

	return {
		toile,
		poser(ici, outil) {
			if (boite !== ici) {
				boite = ici;
				boite.append(toile);
				/* D'une page à son menu, il ne traverse rien : il se rouvre sur place. */
				habiter(outil); voulu = outil; elan = 0;
				Object.assign(tour, { x: 0, v: 0, vers: 0 }); Object.assign(presence, { x: outil ? 1 : 0, v: 0 });
				pc.clos = outil && montre ? .9 : outil ? 0 : 1; pc.elan = 0;
			}
			eveille = true;
			ecrans[actuel]?.video.play().catch(() => {});
			reveiller();
		},
		montrer(outil, sens = 1) {
			if (outil === voulu) return;
			if (outil) { ecran(outil); elan = outil !== actuel ? sens : 0; }
			voulu = outil;
			reveiller();
		},
		viser(x, y) { cote.vers = x; pli.vers = y; reveiller(); },
		dormir() { eveille = false; cancelAnimationFrame(image); image = avant = 0; ecrans[actuel]?.video.pause(); },
		async photo(outil, large) {
			const e = ecran(outil);
			await e.image;
			eveille = false; habiter(outil); e.video.pause(); voulu = outil;
			pc.clos = 0; pc.basculer(false); presence.x = 1; tour.x = tour.vers = 0;
			rendu.setPixelRatio(1); rendu.setSize(large, Math.round(large / FORME), false);
			camera.aspect = FORME; camera.fov = CHAMP; camera.updateProjectionMatrix();
			avancer(0); dessiner();
			return toile.toDataURL('image/png');
		},
	};
};
