/*
 * Ce que l'ordinateur du héros affiche : une vitrine de huit cases blanches, quatre par rang, toutes pareilles, le même écart entre elles.
 * Les objets s'y posent (modules/heros/heros.css) ; places.py donne le centre et la taille de chaque case, vue dans la perspective de l'écran.
 * mac.js la pose sur la vitre ; outils/ordinateur en tire l'image fixe.
 *   CabVitrine(lieu, etat)   rend sa toile ; lieu : l'élément où lire les couleurs ; etat : « cartes », la vitrine ; « vide », ses cartes se plient (modules/heros/pli.js) ; « noir », SEA a tout emporté
 * Noir, il n'a plus rien : un dossier et son point d'interrogation, comme un ordinateur qui ne trouve plus son système (Clément, 27/12/2026, 1 h 04).
 */
window.CabVitrine = (lieu, etat = 'cartes') => {
	const L = 1536, H = 998, MARGE = 70, ECART = 34, HAUT = 96;
	const toile = Object.assign(document.createElement('canvas'), { width: L, height: H });
	const g = toile.getContext('2d');
	const lire = (nom) => { const e = document.createElement('i'); e.style.color = `var(${nom})`; lieu.append(e); const c = getComputedStyle(e).color; e.remove(); return c; };
	if (etat === 'noir') {
		g.fillStyle = '#08080a'; g.fillRect(0, 0, L, H);
		/* Le dossier, au milieu : sa languette, son corps, son point d'interrogation. */
		const l = 210, h = 156, x = (L - l) / 2, y = (H - h) / 2 + 10, r = 18;
		g.strokeStyle = g.fillStyle = '#a7a8b0'; g.lineWidth = 9; g.lineJoin = 'round';
		g.beginPath(); g.moveTo(x, y + r); g.arcTo(x, y - 26, x + r, y - 26, r); g.lineTo(x + 66, y - 26); g.lineTo(x + 92, y); g.arcTo(x + l, y, x + l, y + r, r); g.arcTo(x + l, y + h, x + l - r, y + h, r); g.arcTo(x, y + h, x, y + h - r, r); g.closePath(); g.stroke();
		g.font = '600 104px Geist, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', L / 2, y + h / 2 + 4);
		return toile;
	}
	const violet = lire('--violet'), carte = lire('--carte');
	const l = (L - 2 * MARGE - 3 * ECART) / 4, h = (H - HAUT - MARGE - ECART) / 2;
	g.fillStyle = violet; g.fillRect(0, 0, L, H);
	g.fillStyle = carte;
	if (etat === 'cartes') for (let i = 0; i < 8; i += 1) { g.beginPath(); g.roundRect(MARGE + (i % 4) * (l + ECART), HAUT + Math.floor(i / 4) * (h + ECART), l, h, 26); g.fill(); }
	return toile;
};
