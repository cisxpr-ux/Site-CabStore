/*
 * La table des Études en 3D, au pixel près sur la photo : la feuille qui se plie (vol.js), l'ordinateur qui s'ouvre (poste.js), et la caméra qui passe de l'un à l'autre.
 *   const s = await CabEtude(images)               images : { page, jour, table, pomme, gomme } ; null sans WebGL
 *   s.toile ; s.vol ; s.poste                      le poste n'est là qu'après s.preparer() : la table entière et l'ordinateur, plus lourds, viennent quand le panneau est calme
 *   s.cadrer(l, h, feuille, photo, gomme)          tout en pixels dans le panneau ; à l'aplomb, la caméra est celle de la photo
 *   s.ouvrir(encre) ; s.fermer()                   l'ordinateur et la caméra ensemble ; la feuille et la gomme sont alors dessinées ici, dessins compris
 *   s.vivre(dt)                                    dit { vole, pleine, bouge } : un origami est en l'air, la scène entière remplace la photo, il faut une image de plus
 *   s.projeter(point)                              où un point du monde tombe dans le panneau, en pixels
 * Tant que rien n'est ouvert, la toile est transparente : elle ne porte que les papiers et leur ombre.
 */
window.CabEtude = async (images) => {
	const toile = document.createElement('canvas'), gl = toile.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' });
	if (!gl) return null;
	const charger = async (src) => { const i = new Image(); i.src = src; await i.decode(); return i; }, image = async (src) => { const t = new THREE.Texture(await charger(src)); t.anisotropy = 8; t.needsUpdate = true; return t; };
	const [page, jour] = await Promise.all([image(images.page), image(images.jour)]);
	const rendu = new THREE.WebGLRenderer({ canvas: toile, context: gl, alpha: true });
	rendu.setClearColor(0, 0); rendu.toneMapping = THREE.NeutralToneMapping;
	const V = THREE.Vector3, PI = Math.PI, LOIN = 6.3 / 2 / Math.tan(15 * PI / 180), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, .5, 60), matieres = CabPapier(jour), vol = CabVol(matieres, page), doux = (t) => t * t * t * (t * (6 * t - 15) + 10), melange = (a, b, k) => a + (b - a) * k;
	scene.add(vol.groupe);
	let L = 1, H = 1, U = 1, k = 0, vers = 0, cible = 0, elan = 0, poste = null, table = null, gomme = null, dessin = null;
	const vise = new V(), p = new V();
	/* La vue sur l'ordinateur : plus serrée au téléphone, où seuls comptent l'écran, sa touche et l'hologramme. */
	const VUE = { large: { x: .7, y: .84, z: .34, haut: 35, cote: 5, plein: 8.1 }, etroite: { x: .66, y: .9, z: .2, haut: 35, cote: 3, plein: 6.6 } };
	function placer() {
		const v = L / H < 1.6 ? VUE.etroite : VUE.large, demi = Math.tan(camera.fov * PI / 360), d = melange(LOIN, v.plein / 2 / demi / camera.aspect, k), a = melange(90, v.haut, k) * PI / 180, b = v.cote * k * PI / 180;
		vise.set(v.x, v.y, v.z).multiplyScalar(k);
		camera.position.set(vise.x + d * Math.cos(a) * Math.sin(b), vise.y + d * Math.sin(a), vise.z + d * Math.cos(a) * Math.cos(b));
		camera.up.set(0, k, k - 1); camera.lookAt(vise); camera.updateMatrixWorld();
	}
	function cadrer(l, h, feuille, photo, ou) {
		[L, H] = [l, h]; U = photo.l / matieres.L;
		rendu.setPixelRatio(Math.min(2, devicePixelRatio)); rendu.setSize(l, h, false);
		camera.aspect = l / h; camera.fov = 2 * Math.atan(h / 2 / U / LOIN) * 180 / PI; camera.updateProjectionMatrix();
		vol.groupe.scale.setScalar(1 / U); vol.cadrer(l, h, feuille);
		if (poste) poste.petit = l < 560;
		if (gomme) { gomme.scale.setScalar(ou.l / U); gomme.position.set((ou.x + ou.l / 2 - l / 2) / U, .004, (ou.y + ou.h / 2 - h / 2) / U); gomme.rotation.y = -ou.angle; }
		placer();
	}
	async function preparer() {
		if (poste) return;
		const [photo, pomme, pain] = await Promise.all([image(images.table), charger(images.pomme), image(images.gomme)]);
		table = matieres.table(photo); table.visible = false; scene.add(table);
		pain.colorSpace = THREE.SRGBColorSpace;
		const g = new THREE.PlaneGeometry(1, 118 / 190); g.rotateX(-PI / 2);
		gomme = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: pain, transparent: true, depthWrite: false, toneMapped: false })); gomme.renderOrder = 9; gomme.visible = false; scene.add(gomme);
		poste = CabPoste({ matieres, scene, rendu, jour, pomme, loin: LOIN });
		montrer(false);
		/* Une première image, à blanc : les programmes se préparent ici, pas pendant l'ouverture. */
		montrer(true); rendu.render(scene, camera); montrer(false); rendu.clear();
	}
	function montrer(oui) { for (const o of [table, gomme, poste.pc.tout, poste.contact]) o.visible = oui; }
	function vivre(dt) {
		cible += Math.sign(vers - cible) * Math.min(Math.abs(vers - cible), dt / 1.35);
		for (let r = dt; r > 0; r -= 1 / 240) { const t = Math.min(r, 1 / 240); elan += (70 * (doux(cible) - k) - 16.8 * elan) * t; k += elan * t; }
		const calme = Math.abs(k - vers) < .0004 && Math.abs(elan) < .002; if (calme) { k = vers; elan = 0; }
		placer();
		const vole = vol.vivre(dt), bouge = poste?.vivre(dt) ?? false, pleine = !!poste && (vers > 0 || k > 0 || poste.ouvert > 0);
		if (poste && poste.pc.tout.visible !== pleine) { montrer(pleine); dessin = true; if (!pleine) vol.montrer(null); }
		if (gomme) gomme.material.color.setScalar(1 - .8 * matieres.commun.soir.value);
		if (vole || bouge || pleine || !calme || dessin) rendu.render(scene, camera);
		dessin = null;
		return { vole, pleine, bouge: vole || bouge || !calme };
	}
	return {
		toile, vol, matieres, cadrer, preparer, vivre, get poste() { return poste; }, get k() { return k; },
		ouvrir(encre) { if (k === 0) vol.montrer(encre); vers = 1; poste.ouvrir(); },
		fermer() { vers = 0; poste.fermer(); },
		projeter(q) { p.copy(q).project(camera); return [(p.x * .5 + .5) * L, (.5 - p.y * .5) * H]; },
		redessiner() { dessin = true; },
	};
};
