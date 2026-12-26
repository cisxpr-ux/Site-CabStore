/*
 * L'ordinateur du héros, en temps réel : celui de SEA (assets/3d/ordinateur.js), et sur sa vitre la toile de ecran.js.
 *   const s = CabOrdinateur(ecran);   null sans WebGL
 *   s.toile                           à poser dans la page ; s.cadrer() quand sa boîte change de taille
 *   s.vivre(dt, t)                    un pas de temps : il se balance à peine et se tourne vers ce qu'on vise ; trente images par seconde lui suffisent
 *   s.viser(x, y)                     de -1 à 1
 *   s.vitre()                         le milieu de l'écran dans la toile et sa hauteur, en pixels : là d'où sortent les objets
 *   s.photo(large)                    l'image fixe (outils/ordinateur.mjs)
 */
window.CabOrdinateur = (ecran) => {
	const toile = document.createElement('canvas');
	const gl = toile.getContext('webgl2', { alpha: true, antialias: true });
	if (!gl) return null;
	const rendu = new THREE.WebGLRenderer({ canvas: toile, context: gl });
	rendu.toneMapping = THREE.NeutralToneMapping;
	rendu.toneMappingExposure = 1.08;
	const scene = new THREE.Scene();
	const lampe = ORDINATEUR.eclairer(scene, rendu);
	lampe.shadow.mapSize.set(1024, 1024);
	rendu.shadowMap.type = THREE.PCFShadowMap;
	rendu.shadowMap.autoUpdate = false;
	const pc = ORDINATEUR.creer('#d3d5db', ORDINATEUR.pieces('ronde'));
	pc.calme = true;
	pc.angle = 104;
	pc.clos = pc.vers = 0;
	/* Il flotte : aucune ombre sous lui. */
	pc.sol.visible = false;
	scene.add(pc.tout);

	const FORME = 1.32, REPOS = { cap: -.3, pique: .1 }, camera = new THREE.PerspectiveCamera(24, FORME, 1, 30);
	camera.position.set(0, 2.35, 8);
	camera.lookAt(0, .82, 0);

	const image = new THREE.CanvasTexture(ecran.toile);
	image.colorSpace = THREE.SRGBColorSpace;
	image.anisotropy = 8;
	pc.verre.map = image;

	const vise = { x: 0, y: 0, vx: 0, vy: 0 };
	const place = pc.ecran.position.clone();
	let attente = 0, dernier = null;

	function poser(t) {
		pc.vivre(.001);
		/* La vitre ajoute ses reflets : l'image leur laisse un peu de place, sinon ses blancs se confondent. */
		pc.verre.color.setScalar(.94);
		pc.tout.rotation.set(REPOS.pique + vise.y * .06, REPOS.cap + vise.x * .16 + Math.sin(t * .7) * .035, Math.sin(t * .5) * .008);
		pc.tout.position.y = Math.sin(t * .9) * .035;
	}
	function dessiner(t) {
		ecran.peindre(t);
		image.needsUpdate = true;
		rendu.shadowMap.needsUpdate = true;
		rendu.render(scene, camera);
	}
	return {
		toile,
		viser(x, y) { vise.vx = x; vise.vy = y; },
		vivre(dt, t) {
			const k = 1 - Math.exp(-4 * dt);
			vise.x += (vise.vx - vise.x) * k;
			vise.y += (vise.vy - vise.y) * k;
			attente += dt;
			if (attente < 1 / 32 && dernier !== null) return;
			attente = 0; dernier = t;
			poser(t);
			dessiner(t);
		},
		vitre() {
			const l = toile.clientWidth, h = toile.clientHeight, demi = 1.03;
			pc.ecran.updateWorldMatrix(true, false);
			const point = (y) => pc.ecran.localToWorld(place.set(0, y, 0)).project(camera).clone();
			const [haut, milieu, bas] = [demi, 0, -demi].map(point);
			return { x: (milieu.x + 1) / 2 * l, y: (1 - milieu.y) / 2 * h, h: (haut.y - bas.y) / 2 * h };
		},
		cadrer() {
			const l = toile.clientWidth, h = toile.clientHeight;
			if (!l) return;
			rendu.setPixelRatio(Math.min(devicePixelRatio, 2));
			rendu.setSize(l, h, false);
			dernier = null;
		},
		photo(large) {
			rendu.setPixelRatio(1);
			rendu.setSize(large, Math.round(large / FORME), false);
			/* La première image prépare les matières, la seconde les montre. */
			for (let i = 0; i < 2; i += 1) { poser(0); dessiner(0); }
			return toile.toDataURL('image/png');
		},
	};
};
