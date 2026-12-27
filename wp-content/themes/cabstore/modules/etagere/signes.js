/*
 * Le signe d'une marque au dos d'un appareil, comme sur le vrai : sa largeur et la hauteur de son milieu, en parts de l'appareil. Une image blanche sur rien, prise sur une vraie photo (assets/images/marques), jamais redessinée.
 *   CabSigne.place(marque, genre)     [largeur, hauteur], ou rien si on n'en a pas ; genre : telephone, tablette
 *   CabSigne.encre(matiere, hex)      il prend la couleur de la coque, plus claire ou plus sombre qu'elle
 * L'étagère (objets.js) et les outils en 3D (extension/scene) s'en servent.
 */
window.CabSigne = {
	places: { apple: { telephone: [.2, 0], tablette: [.15, 0] }, samsung: { telephone: [.36, -.33], tablette: [.2, -.4] }, google: { telephone: [.15, .02] }, xiaomi: { telephone: [.26, -.4] } },
	place(marque, genre) { return this.places[(marque ?? '').toLowerCase()]?.[genre]; },
	encre(matiere, hex) { const clair = new THREE.Color(hex).getHSL({}, THREE.SRGBColorSpace).l; matiere.color.set(hex).lerp(new THREE.Color(clair < .45 ? '#ffffff' : '#101114'), clair < .45 ? .5 : .55); },
};
