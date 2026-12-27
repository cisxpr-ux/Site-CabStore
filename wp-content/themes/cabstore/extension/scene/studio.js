/*
 * Le studio : ce qui se reflète dans le métal et le verre. De longues boîtes à lumière, un plafond doux, un fond sombre : les arêtes brillent, les faces restent profondes.
 *   KoStudio(rendu, scene, teinte)      la scène prend ses reflets ; teinte : la couleur de l'application, qui remonte par en dessous
 */
window.KoStudio = (rendu, scene, teinte = '#17935a') => {
	const salle = new THREE.Scene(), lueur = (c, k) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide });
	const mur = new THREE.Mesh(new THREE.BoxGeometry(20, 14, 20), lueur('#22252c', 1)); salle.add(mur);
	const boite = (c, k, [x, y, z], l, h, penche = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(l, h).rotateZ(penche), lueur(c, k)); m.position.set(x, y, z); m.lookAt(0, 0, 0); salle.add(m); };
	boite('#ffffff', 7, [-1.5, 6.5, 2.5], 7, 3.2); boite('#eaf1ff', 6.5, [-8, 1.5, 3.5], 1.5, 8); boite('#ffffff', 8, [8, 2, 2.5], 1.1, 8); boite('#fff3e2', 3.4, [3, 1.5, 9], 3.4, 5); boite('#ffffff', 5, [2.5, 4, -8.5], 7, 1.6); boite('#dfe8ff', 4, [-6, -1, -7], 1.4, 6);
	/* Ce que renvoie une face, écran ou dos, dans la pose de départ : deux bandes en biais ; en bougeant, elles glissent dessus. Et de quoi éclairer la tranche, à droite. */
	boite('#ffffff', 2.6, [-6.9, 1.2, 7.1], 1.5, 13, .5); boite('#ffffff', 1.3, [-5.2, .6, 8.4], .5, 13, .5); boite('#eef2fb', 2.4, [8, 0, -5.5], 5, 10);
	boite(teinte, 3.4, [0, -6.4, 1], 9, 6);
	const p = new THREE.PMREMGenerator(rendu); scene.environment = p.fromScene(salle, .012).texture; p.dispose(); scene.environmentIntensity = .95;
	const cle = new THREE.DirectionalLight('#fff7ec', 1.5), contre = new THREE.DirectionalLight('#dfe9ff', .9); cle.position.set(-3, 5, 6); contre.position.set(4, 1.5, -5); scene.add(cle, contre);
	rendu.toneMapping = THREE.NeutralToneMapping; rendu.toneMappingExposure = 1.05;
};
