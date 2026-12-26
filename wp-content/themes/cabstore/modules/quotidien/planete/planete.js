/*
 * La planète d'encre des Jeux : une terre de papier, et un tout petit casse-tête 3 × 3 qui en fait le tour en roulant de face en face, à l'endroit puis la tête en bas, dans un sens puis dans l'autre (Clément, 26/12/2026, 20 h 59). L'esprit est celui de la planète d'Orbit ; chaque pièce est modelée ici, en code, sans fichier ni image.
 *   const s = await CabPlanete();      null sans WebGL
 *   s.toile ; s.cadrer(l, h)           à poser dans la page, à sa taille
 *   s.tourner(dx, dy) ; s.lacher()     en pixels : elle suit le doigt, puis garde son élan
 *   s.lancer() ; s.ranger()            le cube se matérialise, ou s'en va ; s.la : il est là
 *   s.piloter(x, y)                    on le conduit vers un côté de l'écran, tant qu'on ne rappelle pas avec 0, 0 ; laissé six secondes, SEA le reprend. s.mene : 'sea' ou 'toi'
 *   s.sauter()                         le cube bondit, ses tranches tournent en l'air, il retombe résolu ; les feuilles tourbillonnent, les oiseaux partent
 *   s.vivre(dt)                        un pas de temps, dessiné · s.finesse(k) : la part des pixels dessinés, de 0,5 à 1
 */
window.CabPlanete = async () => {
	const toile = document.createElement('canvas'), gl = toile.getContext('webgl2', { antialias: true, powerPreference: 'low-power' });
	if (!gl) return null;
	const { PAPIER, hasard, moule, matiere } = CabEncre, { JARDIN, lieu, cap, terre, doux } = CabRelief, V = THREE.Vector3, PI = Math.PI;
	/* Laisser respirer la page entre deux morceaux de la construction. */
	const souffler = () => new Promise((f) => { setTimeout(f); });
	const rendu = new THREE.WebGLRenderer({ canvas: toile, context: gl });
	rendu.shadowMap.enabled = true;
	rendu.shadowMap.type = THREE.PCFShadowMap;
	const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(26, 1, 1, 20), LOIN = 7.2;
	camera.position.z = LOIN;
	Object.assign(matiere.commun.cabPres, { value: LOIN - .5 });
	Object.assign(matiere.commun.cabLoin, { value: LOIN + 1 });
	const lampe = new THREE.DirectionalLight('#fffaf0', 2.35);
	lampe.position.set(-2.6, 3.4, 4);
	lampe.castShadow = true;
	Object.assign(lampe.shadow.camera, { left: -1.6, right: 1.6, top: 1.6, bottom: -1.6, near: 2, far: 9 });
	lampe.shadow.mapSize.set(1536, 1536);
	Object.assign(lampe.shadow, { bias: -.0008, normalBias: .012, radius: 3 });
	scene.add(lampe, new THREE.HemisphereLight('#ffffff', '#b9b0a2', 1));

	/* --- Le papier et le soleil, peints une fois. --- */
	const peindre = (l, h, faire) => { const c = document.createElement('canvas'); c.width = l; c.height = h; faire(c.getContext('2d'), l, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
	const h = hasard(5);
	const papier = peindre(1024, 640, (p, l, H) => {
		p.fillStyle = PAPIER; p.fillRect(0, 0, l, H);
		for (let i = 0; i < 90; i += 1) { const x = h() * l, y = h() * H, r = 60 + h() * 170, g = p.createRadialGradient(x, y, 0, x, y, r), a = .05 + h() * .06, t = h() < .5 ? '255 252 243' : '205 184 150'; g.addColorStop(0, `rgb(${t} / ${a})`); g.addColorStop(1, `rgb(${t} / 0)`); p.fillStyle = g; p.fillRect(x - r, y - r, 2 * r, 2 * r); }
		/* Les fibres du mûrier. */
		for (let i = 0; i < 520; i += 1) { const x = h() * l, y = h() * H, a = h() * 6.3, d = 14 + h() * 60; p.strokeStyle = h() < .6 ? `rgb(255 253 246 / ${.12 + h() * .3})` : `rgb(150 122 84 / ${.05 + h() * .13})`; p.lineWidth = .4 + h() * 1; p.beginPath(); p.moveTo(x, y); p.quadraticCurveTo(x + Math.cos(a) * d * .5 + h() * 18 - 9, y + Math.sin(a) * d * .5 + h() * 18 - 9, x + Math.cos(a) * d, y + Math.sin(a) * d); p.stroke(); }
	});
	const soleil = peindre(512, 512, (p, l) => {
		p.fillStyle = '#d5321b'; p.beginPath(); p.arc(l / 2, l / 2, l / 2 - 4, 0, 7); p.fill();
		p.globalCompositeOperation = 'destination-out';
		/* L'encre s'épuise vers le bas, par passages du rouleau. */
		const g = p.createLinearGradient(0, l * .45, 0, l); g.addColorStop(0, 'rgb(0 0 0 / 0)'); g.addColorStop(1, 'rgb(0 0 0 / .62)'); p.fillStyle = g; p.fillRect(0, 0, l, l);
		for (let i = 0; i < 46; i += 1) { const y = l * (.42 + h() * .5), x = h() * l, e = 40 + h() * 170, b = 2 + h() * 8, r = p.createRadialGradient(0, 0, 0, 0, 0, 1); r.addColorStop(0, `rgb(0 0 0 / ${.1 + h() * .25})`); r.addColorStop(1, 'rgb(0 0 0 / 0)'); p.save(); p.translate(x, y); p.scale(e, b); p.fillStyle = r; p.fillRect(-1, -1, 2, 2); p.restore(); }
		for (let i = 0; i < 2600; i += 1) { p.fillStyle = `rgb(0 0 0 / ${h() * .22})`; p.fillRect(h() * l, h() * l, 1.6, 1.6); }
	});
	const plan = (map, l, H, z) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(l, H), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false })); o.position.z = z; scene.add(o); return o; };
	const fond = plan(papier, 1.6, 1, -6), astre = plan(soleil, .86, .86, -2);
	fond.renderOrder = -2; astre.renderOrder = -1;
	await souffler();

	/* --- La terre et ce qu'elle porte. libre : ce que la main lui a fait ; penchee : elle se penche vers nous là où est le cube ; roule : le chemin, calé une fois. --- */
	const libre = new THREE.Group(), penchee = new THREE.Group(), roule = new THREE.Group();
	scene.add(libre); libre.add(penchee); penchee.add(roule);
	const sol = matiere({ grain: .34, trait: .5 }), tisser = sol.onBeforeCompile;
	/* Le sable du jardin : des sillons en cercles autour de son milieu, puis autour de chaque rocher. */
	sol.onBeforeCompile = (s) => {
		tisser(s);
		const pierres = CabDecor.PIERRES.map(([t, d, r]) => { const p = lieu(t, PI / 2 - d, 0).normalize(); return `d = min(d, distance(q, vec3(${p.toArray().map((v) => v.toFixed(4)).join(',')})) - ${(r * .45).toFixed(3)});`; }).join('');
		s.fragmentShader = s.fragmentShader.replace('float eau =', `
			vec3 q = normalize(vLieu); float a = acos(q.z), d = 9.; ${pierres}
			float sable = 1. - smoothstep(${(JARDIN - .07).toFixed(3)}, ${(JARDIN - .03).toFixed(3)}, a), rang = d < .075 ? d : a;
			recu = mix(recu, .9 + .1 * sin(rang * 340.) - .1, sable * step(.0, d));
			float eau =`);
	};
	sol.customProgramCacheKey = () => 'encre-sol';
	const globe = new THREE.Mesh(terre(innerWidth < 700 ? 5 : 6), sol);
	globe.receiveShadow = true;
	roule.add(globe);
	await souffler();
	for (const _ of CabDecor.planter(roule)) await souffler();
	/* Le cube, dans le plan du chemin. Il part déjà mélangé. */
	const COTE = .15, TOUR = Math.ceil(2 * PI / COTE), cube = CabCube(COTE), roulement = CabRoule(COTE), piste = new THREE.Group();
	piste.matrixAutoUpdate = false; piste.matrix.copy(cap); piste.add(cube.corps); roule.add(piste);
	cube.melanger(8); cube.naitre(0);

	/* --- Les feuilles au vent et les oiseaux, hors de la terre. --- */
	const feuille = moule();
	CabDecor.feuille(feuille, new THREE.Object3D().matrix, '#d9341d');
	const FEUILLES = 70, vol = new THREE.InstancedMesh(feuille.fondre(), matiere({ grain: .1, double: true }), FEUILLES), pose = new THREE.Object3D();
	const vents = Array.from({ length: FEUILLES }, () => ({ a: h() * 2 * PI, r: .24 + h() * .4, y: h(), v: .5 + h() * .9, t: .012 + h() * .013, s: h() * 6 }));
	vol.frustumCulled = false; scene.add(vol);
	const oiseaux = Array.from({ length: 7 }, (_, i) => {
		const o = new THREE.Group(), ailes = [-1, 1].map((c) => { const m = moule(); m.tri([.02, 0, 0], [-.035, 0, 0], [-.012, .012, c * .07], '#1d1a19').tri([.012, .006, c * .04], [-.022, .008, c * .055], [-.05, -.004, c * .15], '#1d1a19'); const a = new THREE.Mesh(m.fondre(), new THREE.MeshBasicMaterial({ color: '#1d1a19', side: THREE.DoubleSide })); o.add(a); return a; });
		o.scale.setScalar(.42 + h() * .34); scene.add(o);
		return { o, ailes, i, x: (h() - .5) * .62, y: (h() - .5) * .42, p: h() * 6 };
	});

	/* --- Ce qui bouge. --- */
	const q = () => new THREE.Object3D().quaternion, AXE_X = new V(1, 0, 0), AXE_Y = new V(0, 1, 0), pas = q(), droit = q(), haut = new V(), pente = new V();
	const elan = { x: 0, y: 0 };
	let temps = 0, vu = null, reste = TOUR, vers = 1, tenue = false, repos = 9, envie = false, prochain = 3, bourrasque = 0, taille = { l: 1, h: 1 }, part = 1, rayon = 200;
	const pivoter = (x, y) => { libre.quaternion.premultiply(pas.setFromAxisAngle(AXE_Y, x)).premultiply(pas.setFromAxisAngle(AXE_X, y)).normalize(); };
	function tourner(dx, dy) { tenue = true; repos = 0; const x = dx / rayon, y = dy / rayon; pivoter(x, y); elan.x = elan.x * .6 + x * 24; elan.y = elan.y * .6 + y * 24; }
	/* Il fait demi-tour dès qu'il est posé. */
	function aller(sens) { vers = sens; reste = TOUR; }
	let la = false, naissance = 0, mene = 'sea', tenu = false, laisse = 0;
	function lancer() { la = true; repos = 9; }
	function ranger() { la = tenu = false; mene = 'sea'; }
	/* Le sens de sa course qui va du côté demandé, là où il est : à droite en haut, c'est à gauche la tête en bas. */
	function piloter(x, y) {
		tenu = Boolean(x || y); laisse = 0;
		if (!tenu || !la) return;
		mene = 'toi'; roulement.arret = false; aller(x * Math.cos(vu) - y * Math.sin(vu) >= 0 ? 1 : -1);
	}
	/* Si la main l'a mise de côté, la planète ramène le cube vers nous. */
	function sauter() { if (!la || envie || roulement.etat === 'saute') return; envie = true; repos = 9; elan.x = elan.y = 0; }
	function cadrer(l, H) {
		taille = { l, h: H };
		rendu.setPixelRatio(Math.min(devicePixelRatio, 2) * part);
		rendu.setSize(l, H, false);
		camera.aspect = l / H;
		const vue = 2 * LOIN * Math.tan(13 * PI / 180);
		/* La planète un peu sous le milieu : le cube et son saut ont leur air. */
		camera.position.y = .16;
		camera.updateProjectionMatrix();
		rayon = H / vue;
		const r = l / H, f = vue * (LOIN + 6) / LOIN;
		fond.scale.set(Math.max(r / 1.6, 1) * f, Math.max(r / 1.6, 1) * f, 1);
		fond.position.y = .16;
		/* Le soleil se lève derrière l'épaule droite, toujours entier. */
		const bord = vue * r / 2 * (LOIN + 2) / LOIN;
		/* Sur un écran étroit, elle laisse sa place à la capsule du coin. */
		libre.position.x = r < 1.5 ? .13 : 0;
		astre.position.set(Math.min(1.34 + libre.position.x, bord - .5), .98, -2);
	}
	function vivre(dt, dessiner = true) {
		temps += dt; repos += dt;
		/* Lâchée, elle garde son élan ; laissée tranquille, elle revient sans hâte montrer le cube. */
		if (!tenue) {
			pivoter(elan.x * dt, elan.y * dt);
			const f = Math.exp(-dt * 1.9); elan.x *= f; elan.y *= f;
			if (repos > 5) libre.quaternion.slerp(droit, 1 - Math.exp(-dt * 1.1 * Math.min(1, (repos - 5) / 3)));
		}
		/* Le cube avance ; posé, il tourne parfois sa tranche du haut ou celle du milieu ; en l'air, il se résout. */
		roulement.virer(vers);
		if (naissance !== (la ? 1 : 0)) { naissance = Math.max(0, Math.min(1, naissance + (la ? dt / 1.3 : -dt / .5))); cube.naitre(naissance); bourrasque = Math.max(bourrasque, .8); }
		/* SEA le conduit ; dès qu'on touche une commande, c'est nous ; on le laisse, elle le reprend. */
		if (mene === 'toi' && !tenu && (laisse += dt) > 6) mene = 'sea';
		roulement.vif = mene === 'toi';
		if (mene === 'sea') roulement.arret = false;
		const quoi = naissance < 1 ? '' : roulement.avancer(dt, envie, cube.mele * .15 + .55);
		if (quoi === 'part') { envie = false; cube.resoudre(); bourrasque = Math.max(bourrasque, .75); prochain = 4; }
		if (quoi === 'touche') bourrasque = 1;
		/* Un tour complet, puis le même à reculons. */
		if (quoi === 'pose' && mene === 'toi') { roulement.arret = !tenu; prochain = 5; }
		if (quoi === 'pose' && (reste -= 1) < 0 && mene === 'sea') aller(-vers);
		if (quoi === 'pose' && (prochain -= 1) < 0 && cube.mele < 12) { const [axe, sens] = roulement.ciel(); cube.tourner(axe, cube.hasard() < .7 ? sens : 0, cube.hasard() < .5 ? -1 : 1); roulement.patienter(.9); prochain = 5 + Math.floor(cube.hasard() * 5); }
		cube.vivre(dt);
		const c = roulement.ecrire(cube.corps).position;
		bourrasque *= Math.exp(-dt * .6);
		/* La terre se penche avec lui : en haut, en bas, sur les côtés, son chemin passe devant nous, et on ne le perd jamais de vue. */
		haut.copy(c).applyMatrix4(cap);
		const cote = Math.atan2(haut.x, haut.y);
		/* La première fois, on tourne le chemin pour qu'il parte d'en haut. */
		if (vu === null) { roule.rotation.z = cote + .35; vu = -.35; }
		vu += Math.atan2(Math.sin(cote - roule.rotation.z - vu), Math.cos(cote - roule.rotation.z - vu)) * (1 - Math.exp(-dt * 4));
		penchee.quaternion.setFromAxisAngle(pente.set(Math.cos(vu), -Math.sin(vu), 0), .56);
		scene.updateMatrixWorld();

		/* Les feuilles : quelques-unes toujours, toutes quand le vent se lève, en spirale autour de lui. */
		haut.setFromMatrixPosition(cube.corps.matrixWorld);
		vents.forEach((v, i) => {
			const vif = i < 16 ? 1 : doux(.08, .4, bourrasque), a = v.a + temps * v.v * (.5 + 2.2 * bourrasque), y = (v.y + temps * .05 * v.v) % 1, r = v.r * (.75 + y * .7) * (i < 16 ? 1.5 : 1);
			pose.position.set(haut.x + Math.cos(a) * r - .12 * y, haut.y - .02 + y * .52, haut.z + Math.sin(a) * r * .6);
			pose.rotation.set(temps * v.v * 2 + v.s, v.s + temps, temps * 1.3 * v.v);
			pose.scale.setScalar(v.t * vif * Math.sin(Math.min(1, y * 1.02) * PI) ** .5 + 1e-5);
			pose.updateMatrix(); vol.setMatrixAt(i, pose.matrix);
		});
		vol.instanceMatrix.needsUpdate = true;
		/* Les oiseaux tournent devant le soleil ; un saut les disperse. */
		for (const { o, ailes, i, x, y, p } of oiseaux) {
			const a = temps * .16 + p, loin = 1 + .7 * bourrasque;
			o.position.set(astre.position.x * .84 + (x + Math.cos(a) * .12) * loin, .92 + (y + Math.sin(a * 1.3) * .06) * loin + .1 * bourrasque, -1.2);
			o.rotation.set(.55, .5 + .3 * Math.sin(a), .1);
			const bat = Math.sin(temps * (7 + i * .4) + p) * (.35 + .3 * Math.max(bourrasque, Math.sin(temps * .4 + p)));
			ailes[0].rotation.x = bat; ailes[1].rotation.x = -bat;
		}
		if (dessiner) rendu.render(scene, camera);
	}
	vivre(.001, false);
	cadrer(2, 2);
	await rendu.compileAsync(scene, camera);
	return { toile, cadrer, tourner, lacher: () => { tenue = false; }, retenir: () => { elan.x = elan.y = 0; }, lancer, ranger, piloter, sauter, vivre, get la() { return la; }, get mene() { return mene; }, cube, roulement, finesse: (k) => { part = k; cadrer(taille.l, taille.h); }, get part() { return part; }, rendu };
};
