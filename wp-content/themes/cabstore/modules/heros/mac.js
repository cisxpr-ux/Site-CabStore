/*
 * L'ordinateur du héros en vraie 3D : celui de SEA (assets/3d/ordinateur.js), et sur sa vitre ce que dessine vitrine.js. Une seule scène pour l'image fixe (outils/ordinateur/refaire.mjs) et pour son geste en direct (geste.js) : elles coïncident.
 *   const mac = CabMac(rendu, lieu, pomme)     rendu : un WebGLRenderer transparent ; lieu : l'élément où lire les couleurs ; pomme : l'image du logo, au dos du capot
 *   mac.montrer(nuit)                          ce qu'il affiche : « cartes », ou de 0, l'écran violet, à 1, le nom de la maison
 *   mac.poser(tourne, clos)                    tourne : de 0, de biais, à 1, droit de face ; clos : de 0, ouvert, à 1, fermé ; un peu moins de 0 : le capot dépasse son point d'arrêt, comme un vrai
 *   mac.preparer() · mac.dessiner()            ses matières se compilent d'avance, hors du fil de la page
 */
window.CabMac = (rendu, lieu, pomme) => {
	const FORME = 1.32, OUVERT = 104;
	rendu.toneMapping = THREE.NeutralToneMapping;
	rendu.toneMappingExposure = 1.08;
	const scene = new THREE.Scene();
	ORDINATEUR.eclairer(scene, rendu);
	/* La vraie pomme au dos du capot (assets/images/marques) : on la voit quand il se ferme, à l'endroit pour nous. */
	const dos = Object.assign(document.createElement('canvas'), { width: 1920, height: 1308 }), p = dos.getContext('2d'), h = 300, l = h * pomme.width / pomme.height;
	p.translate(1920, 1308); p.rotate(Math.PI); p.drawImage(pomme, 960 - l / 2, 654 - h / 2, l, h); p.resetTransform(); p.globalCompositeOperation = 'source-in'; p.fillStyle = '#2b2c31'; p.fillRect(0, 0, 1920, 1308);
	const logo = new THREE.CanvasTexture(dos);
	logo.colorSpace = THREE.SRGBColorSpace; logo.anisotropy = 16;
	const pc = ORDINATEUR.creer('#d3d5db', ORDINATEUR.pieces('ronde'), logo);
	pc.calme = true;
	/* Aucune ombre sous lui. */
	pc.sol.visible = false;
	scene.add(pc.tout);
	/* Ce qu'il affiche : l'écran violet et le nom de la maison, fondus l'un dans l'autre. */
	const vide = CabVitrine(lieu, 'vide'), maison = CabVitrine(lieu, 'maison'), toile = Object.assign(document.createElement('canvas'), { width: vide.width, height: vide.height }), g = toile.getContext('2d');
	const image = new THREE.CanvasTexture(toile);
	image.colorSpace = THREE.SRGBColorSpace;
	image.anisotropy = 8;
	pc.verre.map = image;
	const camera = new THREE.PerspectiveCamera(24, FORME, 1, 30);
	camera.position.set(0, 2.35, 8);
	camera.lookAt(0, .82, 0);
	let affiche = null;
	return {
		montrer(nuit) {
			if (nuit === affiche) return;
			affiche = nuit;
			g.globalAlpha = 1;
			g.drawImage(nuit === 'cartes' ? CabVitrine(lieu) : vide, 0, 0);
			if (nuit > 0) { g.globalAlpha = nuit; g.drawImage(maison, 0, 0); }
			image.needsUpdate = true;
		},
		poser(tourne, clos) {
			pc.angle = OUVERT - Math.min(0, clos) * OUVERT;
			pc.clos = pc.vers = Math.max(0, clos);
			pc.elan = 0;
			pc.tout.rotation.set(.1 - .06 * tourne, -.3 * (1 - tourne), 0);
			pc.vivre(0);
		},
		preparer: () => rendu.compileAsync(scene, camera),
		dessiner() { rendu.render(scene, camera); },
	};
};
