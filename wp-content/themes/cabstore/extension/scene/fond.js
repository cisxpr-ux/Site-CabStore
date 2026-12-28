/*
 * L'écran allumé d'un téléphone : son fond, et presque rien par-dessus. Pas d'heure (Clément, 28/12/2026, 11 h 19 : « ça sert à rien, c'est un peu répétitif »).
 *   KoVeille(p, l, h)                 ce qui se lit par-dessus un fond : le réseau et la batterie, la barre du bas
 *   KoFond(l, h, { teinte, cadre })   une toile à la taille de la façade ; cadre : [x, y, l, h], où est l'écran dedans, de 0 à 1 ; autour, le bord noir
 */
window.KoVeille = (p, l, h, encre = '#fff') => {
	p.save(); p.fillStyle = p.strokeStyle = encre; p.lineCap = p.lineJoin = 'round';
	/* En haut à droite : quatre barres, les ondes, la batterie. */
	const u = l * .0052, y = h * .0285; for (let i = 0; i < 4; i += 1) { p.beginPath(); p.roundRect(l * .752 + i * u * 2.5, y + u * 2.6 - u * (2 + i * 1.35), u * 1.7, u * (2 + i * 1.35), u * .5); p.fill(); }
	p.lineWidth = u * 1.15; for (const r of [1.6, 3.6, 5.6]) { p.beginPath(); p.arc(l * .832, y + u * 2.3, u * r, -2.35, -.79); p.stroke(); }
	p.beginPath(); p.roundRect(l * .868, y - u * 2.7, u * 10.4, u * 5.3, u * 1.6); p.globalAlpha = .55; p.lineWidth = u * .7; p.stroke(); p.globalAlpha = 1; p.beginPath(); p.roundRect(l * .868 + u * .9, y - u * 1.8, u * 7.4, u * 3.5, u * .9); p.fill(); p.beginPath(); p.roundRect(l * .868 + u * 11, y - u * .9, u * .8, u * 1.8, u * .4); p.fill();
	p.beginPath(); p.roundRect(l * .325, h * .978, l * .35, h * .0052, h * .003); p.fill(); p.restore();
};
window.KoFond = (L, H, { teinte = '#3d6fd8', cadre = [0, 0, 1, 1] } = {}) => {
	const c = Object.assign(document.createElement('canvas'), { width: L, height: H }), p = c.getContext('2d'), s = {}, l = L * cadre[2], h = H * cadre[3]; new THREE.Color(teinte).getHSL(s);
	/* Un téléphone gris ou beige garde un écran vif : le bleu violet de la maison. */
	if (s.s < .24) { s.h = .7; s.s = .5; }
	const nuance = (dh, ds, clair) => `#${new THREE.Color().setHSL((s.h + dh + 1) % 1, Math.min(1, Math.max(.45, s.s + ds)), clair).getHexString()}`;
	p.fillStyle = '#050608'; p.fillRect(0, 0, L, H); p.translate(L * cadre[0], H * cadre[1]); p.beginPath(); p.rect(0, 0, l, h); p.clip();
	const g = p.createLinearGradient(0, 0, l * .4, h); g.addColorStop(0, nuance(-.06, .3, .74)); g.addColorStop(.5, nuance(0, .3, .52)); g.addColorStop(1, nuance(.08, .2, .2)); p.fillStyle = g; p.fillRect(0, 0, l, h);
	/* Des voiles qui se recouvrent, chacun son bord clair. */
	[[.36, .5, -.1, .7, -.03], [.47, .44, .16, .58, .02], [.6, .66, -.16, .46, .05], [.74, .66, .12, .32, .08], [.88, .9, -.08, .18, .1]].forEach(([a, b, creux, clair, dh]) => {
		const y = h * a, z = h * b, tracer = () => { p.beginPath(); p.moveTo(-9, y); p.bezierCurveTo(l * .3, y + h * creux, l * .66, z - h * creux, l + 9, z); };
		const f = p.createLinearGradient(0, Math.min(y, z) - h * .06, l * .3, Math.max(y, z) + h * .26); f.addColorStop(0, nuance(dh, .35, clair + .1)); f.addColorStop(1, nuance(dh + .04, .25, clair - .14)); tracer(); p.lineTo(l + 9, h + 9); p.lineTo(-9, h + 9); p.closePath(); p.fillStyle = f; p.fill();
		tracer(); p.strokeStyle = nuance(dh, .4, Math.min(.95, clair + .26)); p.globalAlpha = .5; p.lineWidth = l * .004; p.stroke(); p.globalAlpha = 1;
	});
	KoVeille(p, l, h);
	return c;
};
