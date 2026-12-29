/*
 * Ce que l'ordinateur du héros affiche : une vitrine de huit cases blanches, quatre par rang, toutes pareilles, le même écart entre elles.
 * Les objets s'y posent (modules/heros/heros.css) ; places.py donne le centre et la taille de chaque case, vue dans la perspective de l'écran.
 * mac.js la pose sur la vitre ; outils/ordinateur en tire l'image fixe.
 *   CabVitrine(lieu, etat)   rend sa toile ; lieu : l'élément où lire les couleurs ; etat : « cartes », la vitrine ; « vide », ses cartes se plient (modules/heros/pli.js) ; « maison », SEA a tout emporté
 * Vidé, il montre le nom de la maison (Clément, 28/12/2026, 21 h 03 : « un écran noir et un dossier, qu'est-ce qui serait bien à la place ? »). Avant : un dossier et son point d'interrogation, comme un ordinateur en panne ; pour une boutique qui répare, le mauvais signe.
 */
window.CabVitrine = (lieu, etat = 'cartes') => {
	const L = 1536, H = 998, MARGE = 70, ECART = 34, HAUT = 96;
	const toile = Object.assign(document.createElement('canvas'), { width: L, height: H });
	const g = toile.getContext('2d');
	const lire = (nom) => { const e = document.createElement('i'); e.style.color = `var(${nom})`; lieu.append(e); const c = getComputedStyle(e).color; e.remove(); return c; };
	if (etat === 'maison') {
		/* La vague de nos outils, en deux violets ; au milieu, le signe et le nom, comme dans la barre du haut. */
		const fonce = lire('--maison-fond'), vague = lire('--maison-vague'), blanc = lire('--sur-action'), nom = document.querySelector('.logo')?.textContent.trim() || 'Cab Store';
		g.fillStyle = fonce; g.fillRect(0, 0, L, H);
		g.fillStyle = vague; g.beginPath(); g.moveTo(0, H * .7); g.bezierCurveTo(L * .22, H * .54, L * .34, H * .56, L * .54, H * .68); g.bezierCurveTo(L * .72, H * .78, L * .86, H * .7, L, H * .58); g.lineTo(L, H); g.lineTo(0, H); g.fill();
		g.font = '176px Pacifico, cursive'; g.textBaseline = 'alphabetic';
		const cote = 128, ecart = 48, large = cote + ecart + g.measureText(nom).width, x = (L - large) / 2, y = (H - cote) / 2;
		g.fillStyle = blanc; g.fillText(nom, x + cote + ecart, y + cote - 8);
		/* Le signe : un carré arrondi, un quart de cercle ôté à son angle. */
		g.beginPath(); g.roundRect(x, y, cote, cote, 32); g.fill();
		g.fillStyle = fonce; g.beginPath(); g.moveTo(x + cote + 2, y - 2); g.arc(x + cote, y, 40, Math.PI / 2, Math.PI); g.fill();
		return toile;
	}
	const violet = lire('--violet'), carte = lire('--carte');
	const l = (L - 2 * MARGE - 3 * ECART) / 4, h = (H - HAUT - MARGE - ECART) / 2;
	g.fillStyle = violet; g.fillRect(0, 0, L, H);
	g.fillStyle = carte;
	if (etat === 'cartes') for (let i = 0; i < 8; i += 1) { g.beginPath(); g.roundRect(MARGE + (i % 4) * (l + ECART), HAUT + Math.floor(i / 4) * (h + ECART), l, h, 26); g.fill(); }
	return toile;
};
