/*
 * L'écran allumé : un fond de voiles, à nous, et l'heure qu'il est.   const toile = KoFond(l, h, teinte);
 */
window.KoFond = (l, h, teinte = '#3d6fd8') => {
	const c = Object.assign(document.createElement('canvas'), { width: l, height: h }), p = c.getContext('2d'), k = new THREE.Color(teinte), s = {}; k.getHSL(s);
	/* Un téléphone gris ou beige garde un écran vif : le bleu violet de la maison. */
	if (s.s < .24) { s.h = .7; s.s = .5; }
	const nuance = (dh, ds, clair) => { const q = new THREE.Color(); return `#${q.setHSL((s.h + dh + 1) % 1, Math.min(1, Math.max(.45, s.s + ds)), clair).getHexString()}`; };
	const g = p.createLinearGradient(0, 0, l * .4, h); g.addColorStop(0, nuance(-.06, .3, .8)); g.addColorStop(.5, nuance(0, .3, .56)); g.addColorStop(1, nuance(.08, .2, .22)); p.fillStyle = g; p.fillRect(0, 0, l, h);
	/* Des voiles qui se recouvrent, chacun son bord clair. */
	[[.36, .5, -.1, .74, -.03], [.47, .44, .16, .62, .02], [.6, .66, -.16, .5, .05], [.74, .66, .12, .34, .08], [.88, .9, -.08, .2, .1]].forEach(([a, b, creux, clair, dh]) => {
		const y = h * a, z = h * b, tracer = () => { p.beginPath(); p.moveTo(-9, y); p.bezierCurveTo(l * .3, y + h * creux, l * .66, z - h * creux, l + 9, z); };
		const f = p.createLinearGradient(0, Math.min(y, z) - h * .06, l * .3, Math.max(y, z) + h * .26); f.addColorStop(0, nuance(dh, .35, clair + .1)); f.addColorStop(1, nuance(dh + .04, .25, clair - .14)); tracer(); p.lineTo(l + 9, h + 9); p.lineTo(-9, h + 9); p.closePath(); p.fillStyle = f; p.fill();
		tracer(); p.strokeStyle = nuance(dh, .4, Math.min(.95, clair + .26)); p.globalAlpha = .55; p.lineWidth = l * .004; p.stroke(); p.globalAlpha = 1;
	});
	const d = new Date(), police = getComputedStyle(document.documentElement).getPropertyValue('--titre') || 'system-ui, sans-serif'; p.fillStyle = '#fff'; p.textAlign = 'center';
	p.font = `500 ${l * .06}px ${police}`; p.fillText(d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }), l / 2, h * .135); p.font = `500 ${l * .27}px ${police}`; p.fillText(d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }), l / 2, h * .235);
	p.fillStyle = '#ffffffd0'; p.beginPath(); p.roundRect(l * .33, h * .982, l * .34, h * .0045, 9); p.fill();
	return c;
};
