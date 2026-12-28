/* Les écrans des photos s'allument au calme : la page est finie, la grille approche, le navigateur a du temps. Les scènes se chargent alors, puis chaque tuile qui a un écran le dit (ecrans.js). */
document.querySelectorAll('.tuiles[data-pieces], .menu__rayons[data-pieces]').forEach((grille) => {
	const auCalme = window.requestIdleCallback || ((suite) => setTimeout(suite, 200));
	async function allumer() {
		for (const src of JSON.parse(grille.dataset.pieces)) await CabApporter(src);
		await Promise.all(['40px Pacifico', '500 40px "Funnel Display"'].map((p) => document.fonts.load(p)));
		grille.querySelectorAll('[data-ecrans]').forEach(CabEcrans);
	}
	/* Le menu est dans la page avant d'être ouvert : rien ne se charge tant qu'on ne le voit pas. */
	const guetter = () => new IntersectionObserver(([vu], moi) => {
		if (!vu.isIntersecting || !grille.checkVisibility({ visibilityProperty: true })) return;
		moi.disconnect();
		auCalme(allumer);
	}, { rootMargin: '600px' }).observe(grille);
	if (document.readyState === 'complete') guetter(); else addEventListener('load', guetter, { once: true });
});
