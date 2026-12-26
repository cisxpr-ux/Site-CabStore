/*
 * Le portable des Études (Clément, 26/12/2026, 22 h 50 : « notre PC 3D à nous, le fermer, pouvoir cliquer dessus, qu'il s'ouvre et que ça mette un texte ») : celui du site (assets/3d/ordinateur.js), fermé sur la table, la pomme au dos.
 *   const o = await CabPortable(bouton, { jour, pomme, lignes }) ; null sans WebGL     bouton : sa prise, posée sur lui ; lignes : ce qui s'écrit à l'écran, le titre puis le reste
 *   o.toile à poser dans le cahier, à sa taille ; o.basculer() l'ouvre et le referme ; o.saluer() entrouvre le capot, une fois ; o.vivre(oui)
 * La table est vue d'aplomb : ouvert, il se redresse et vient face à nous. Le jour de la fenêtre passe sur lui par une lampe qui projette la même image que la photo.
 */
window.CabPortable = async (bouton, { jour, pomme, lignes }) => {
	const toile = document.createElement('canvas'), gl = toile.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' });
	if (!gl) return null;
	const image = async (src) => { const i = new Image(); i.src = src; await i.decode(); return i; };
	const [lumiere, logo] = await Promise.all([image(jour), image(pomme)]);
	const texture = (source, couleurs) => { const t = new THREE.CanvasTexture(source); if (couleurs) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
	const rendu = new THREE.WebGLRenderer({ canvas: toile, context: gl, alpha: true });
	rendu.toneMapping = THREE.NeutralToneMapping;
	const scene = new THREE.Scene();
	/* HAUT : ce que la photo couvre de table, dans l'unité de l'ordinateur, large de 3,2. */
	const CHAMP = 15 * Math.PI / 180, HAUT = 6.3, LOIN = HAUT / 2 / Math.tan(CHAMP), camera = new THREE.PerspectiveCamera(30, 1.5, 1, 30);
	camera.up.set(0, 0, -1); camera.position.set(0, LOIN, 0); camera.lookAt(0, 0, 0);
	const studio = ORDINATEUR.eclairer(scene, rendu, { force: .5 });
	studio.intensity = .35;
	/* La fenêtre : sa lampe est là où est la caméra, son image tombe donc au même endroit que dans la photo. */
	const fenetre = new THREE.SpotLight('#fff4dc', 3.6, 0, .5, 0, 0);
	fenetre.position.copy(camera.position); fenetre.map = texture(lumiere); fenetre.castShadow = true;
	fenetre.shadow.camera.up.set(0, 0, -1); fenetre.shadow.focus = CHAMP / .5; fenetre.shadow.mapSize.set(1536, 1024); fenetre.shadow.bias = -.002;
	scene.add(fenetre, fenetre.target);

	const dos = document.createElement('canvas');
	dos.width = 960; dos.height = 654;
	{ const p = dos.getContext('2d'), h = 150, l = h * logo.width / logo.height; p.drawImage(logo, 480 - l / 2, 327 - h / 2, l, h); p.globalCompositeOperation = 'source-in'; p.fillStyle = '#26272b'; p.fillRect(0, 0, 960, 654); }
	const pieces = ORDINATEUR.pieces('ronde'), pc = ORDINATEUR.creer('#8d8f96', pieces, texture(dos, true));
	Object.assign(pc, { calme: true, clos: 1, vers: 1, angle: 108 });
	/* Vu d'aplomb, un métal ne renverrait que le plafond : il prend surtout la lumière de la fenêtre. */
	pc.coque.metalness = .2;
	/* Ni îlot ni reflet dessiné : le vrai n'en a pas, et l'écran se lit. */
	pc.effacer(1);
	pc.sol.visible = false;
	scene.add(pc.tout);
	/* Son ombre reste sur la table quand il se lève. */
	const ombre = new THREE.Mesh(pieces.sol, pieces.ombre.clone());
	ombre.rotation.x = -Math.PI / 2; scene.add(ombre);

	/* L'écran : une page qui s'écrit, lettre à lettre, au-dessus de la vague. */
	const page = document.createElement('canvas'), p = page.getContext('2d'), M = 96;
	page.width = 1232; page.height = 800;
	const carte = texture(page, true), style = getComputedStyle(bouton), TITRE = style.getPropertyValue('--titre') || 'system-ui', LETTRES = lignes.join('').length;
	const temoin = document.createElement('i'); temoin.style.color = 'var(--violet)'; bouton.append(temoin);
	const VIOLET = getComputedStyle(temoin).color; temoin.remove();
	pc.verre.map = carte;
	function ecrire(n, t) {
		p.fillStyle = '#fbfaf7'; p.fillRect(0, 0, 1232, 800);
		p.fillStyle = VIOLET; p.beginPath(); p.moveTo(0, 800);
		for (let x = 0; x <= 1232; x += 16) p.lineTo(x, 672 + 22 * Math.sin(x / 150 + t * .9));
		p.lineTo(1232, 800); p.fill();
		p.fillStyle = '#1c1d20'; p.textBaseline = 'alphabetic';
		let reste = n, bout = null;
		lignes.forEach((ligne, i) => {
			const y = 250 + (i && 40) + i * 96, dit = ligne.slice(0, Math.max(0, reste));
			p.font = `500 ${i ? 58 : 104}px ${TITRE}`; p.fillText(dit, M, y);
			if (reste >= 0) bout = [M + p.measureText(dit).width + 10, y, i ? 54 : 92];
			reste -= ligne.length;
		});
		if (bout && (n < LETTRES || t % 1 < .55)) p.fillRect(bout[0], bout[1] - bout[2] * .8, 5, bout[2]);
		carte.needsUpdate = true;
	}

	const calme = matchMedia('(prefers-reduced-motion: reduce)'), doux = (k) => k * k * (3 - 2 * k), borner = (k) => Math.min(1, Math.max(0, k));
	const PLACE = [2.02, -.3], FACE = 62 * Math.PI / 180;
	let vit = false, image_ = 0, avant = 0, ecrit = 0, temps = 0, peinte = -1, salue = false;
	function placer() {
		const k = doux(borner((1 - pc.clos - .12) / .88)), g = 1 + .17 * k;
		pc.tout.scale.setScalar(g);
		pc.tout.rotation.x = -FACE * k;
		pc.tout.position.set(PLACE[0], .05 + 1.25 * k, PLACE[1] + 1.36 * k);
		/* Face à nous, il quitte l'ombre de la fenêtre et prend le jour de la pièce. */
		scene.environmentIntensity = .31 + .75 * k; fenetre.intensity = 3.6 - 1.4 * k;
		ombre.position.set(PLACE[0] - .3 * k, .002, PLACE[1] + .05 + .5 * k);
		ombre.scale.setScalar(1 + .16 * k); ombre.material.opacity = .95 - .4 * k;
	}
	function battre(t) {
		image_ = 0;
		const dt = Math.min(.05, (t - avant) / 1000); avant = t;
		const bouge = pc.vivre(calme.matches ? 5 : dt), ouvert = !pc.vers && pc.clos < .25;
		if (ouvert) { temps += dt; ecrit = calme.matches ? LETTRES : Math.min(LETTRES, ecrit + dt * 24); } else if (pc.clos > .9) ecrit = temps = 0;
		/* Écrite, la page ne garde que sa vague : quinze images par seconde suffisent. */
		const rang = ouvert ? Math.floor(temps * 15) + 1 : 0;
		if (rang !== peinte) { peinte = rang; ecrire(Math.floor(ecrit), temps); } else if (!bouge) { if (vit && ouvert && !calme.matches) image_ = requestAnimationFrame(battre); return; }
		placer();
		rendu.render(scene, camera);
		if (vit && (bouge || (ouvert && !(calme.matches && ecrit === LETTRES)))) image_ = requestAnimationFrame(battre);
	}
	const reveiller = () => { if (vit && !image_) { avant = performance.now() - 16; image_ = requestAnimationFrame(battre); } };
	const vers = (v) => { pc.vers = v; reveiller(); };
	function basculer() { salue = true; pc.basculer(); bouton.setAttribute('aria-expanded', String(!pc.vers)); reveiller(); }
	bouton.addEventListener('click', basculer);
	ecrire(0, 0);
	return {
		toile, basculer,
		cadrer(l, h) { rendu.setPixelRatio(Math.min(devicePixelRatio, 2)); rendu.setSize(l, h, false); peinte = -1; reveiller(); },
		saluer() { if (salue || calme.matches) return; salue = true; vers(.86); setTimeout(() => { if (pc.vers === .86) vers(1); }, 420); },
		vivre(oui) { vit = oui; peinte = -1; reveiller(); },
		essai: pc,
	};
};
