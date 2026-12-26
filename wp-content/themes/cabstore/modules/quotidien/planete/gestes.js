/*
 * La planète sous la main. Glisser la tourne et lui laisse son élan ; un appui, ou Entrée, fait sauter le cube ; les flèches le conduisent.
 * Une image seulement quand on la voit ; si l'appareil peine, elle se dessine un peu plus gros, puis retente une fois sa pleine finesse.
 */
window.CabScenes = window.CabScenes || {};
CabScenes.planete = async (zone) => {
	const s = await CabPlanete(), bouton = zone.querySelector('.planete');
	if (!s) return null;
	let vit = false, image = 0, avant = 0, lentes = 0, vives = 0, essais = 1, perdu = false, geste = null, glisse = false;
	function mesurer() { if (bouton.clientWidth) { s.cadrer(bouton.clientWidth, bouton.clientHeight); s.vivre(0); } }
	bouton.append(s.toile);
	zone.hidden = false;
	mesurer();
	new ResizeObserver(mesurer).observe(bouton);
	function battre(t) {
		image = 0;
		if (!vit) return;
		const dt = t - avant;
		avant = t;
		s.vivre(Math.min(.05, dt / 1000));
		invite.dire();
		lentes = Math.max(0, lentes + (dt > 26 ? 1 : -.5));
		if (lentes > 14 && s.part > .5) { lentes = vives = 0; s.finesse(Math.max(.5, s.part - .17)); }
		vives = dt < 20 ? vives + 1 : 0;
		if (vives > 240 && s.part < 1 && essais) { essais -= 1; vives = 0; s.finesse(1); }
		image = requestAnimationFrame(battre);
	}
	/* Le moteur perdu (mémoire, veille), la photo reprend sa place. */
	s.toile.addEventListener('webglcontextlost', () => { perdu = true; vit = false; zone.hidden = true; });
	bouton.addEventListener('pointerdown', (e) => { if (e.button) return; geste = { id: e.pointerId, x: e.clientX, y: e.clientY, loin: 0, t: e.timeStamp }; glisse = false; s.retenir(); });
	bouton.addEventListener('pointermove', (e) => {
		if (geste?.id !== e.pointerId) return;
		const dx = e.clientX - geste.x, dy = e.clientY - geste.y;
		geste.loin += Math.hypot(dx, dy);
		/* Sous six pixels, c'est encore un appui. */
		if (!glisse && geste.loin > 6) { glisse = true; bouton.setPointerCapture(e.pointerId); }
		Object.assign(geste, { x: e.clientX, y: e.clientY, t: e.timeStamp });
		if (glisse) s.tourner(dx, dy);
	});
	const lacher = (e) => { if (geste?.id !== e.pointerId) return; if (e.timeStamp - geste.t > 90) s.retenir(); geste = null; s.lacher(); };
	for (const quoi of ['pointerup', 'pointercancel']) bouton.addEventListener(quoi, lacher);
	bouton.addEventListener('click', (e) => { if (glisse && e.detail) { glisse = false; return; } s.sauter(); });
	const FLECHES = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
	bouton.addEventListener('keydown', (e) => { if (!FLECHES[e.key]) return; e.preventDefault(); if (!e.repeat) s.piloter(...FLECHES[e.key]); });
	bouton.addEventListener('keyup', (e) => { if (FLECHES[e.key]) s.piloter(0, 0); });
	bouton.addEventListener('blur', () => s.piloter(0, 0));
	const invite = CabTerminal(zone.querySelector('.terminal'), s);
	return (oui) => { vit = oui && !perdu; if (vit) invite.reveiller(); if (vit && !image) { avant = performance.now() - 16; lentes = 0; image = requestAnimationFrame(battre); } };
};
