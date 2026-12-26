/* Le budget sans recharger : quatre produits au plus, et le bouton mène à la boutique avec la même plage. */
document.querySelectorAll('[data-budget]').forEach((bloc) => {
	const cartes = [...bloc.querySelectorAll('.produit')];
	const suite = bloc.querySelector('[data-suite]');
	const trancher = (budget) => {
		const bonnes = cartes.filter((carte) => CabFiltre.convient(carte, { budget })).slice(0, 4);
		cartes.forEach((carte) => { carte.hidden = !bonnes.includes(carte); });
		if (budget) bonnes.forEach((carte) => CabFiltre.montrer(carte, CabFiltre.version(carte, { budget })));
		bloc.querySelector('.six').classList.add('est-pret');
		bloc.querySelector('[data-rien]').hidden = bonnes.length > 0;
		const adresse = new URL(suite.href);
		if (budget) adresse.searchParams.set('budget', budget);
		else adresse.searchParams.delete('budget');
		suite.href = adresse;
	};
	CabPrix(bloc.querySelector('[data-prix-choix]'), cartes, trancher).poser('');
	trancher('');
});

/* Une scène qui glisse d'un écran à l'autre : sa position décide de tout ; le doigt, les chevrons et le clavier ne font que la déplacer. */
function CabScene(scene, montrer) {
	const calme = matchMedia('(prefers-reduced-motion: reduce)');
	const dernier = scene.children.length - 1;
	let rang = 0;
	const aller = (n, net = calme.matches) => scene.scrollTo({ left: Math.min(dernier, Math.max(0, n)) * scene.clientWidth, behavior: net ? 'instant' : 'smooth' });
	scene.addEventListener('scroll', () => {
		const n = Math.round(scene.scrollLeft / scene.clientWidth);
		if (n === rang) return;
		rang = n;
		montrer(n);
	}, { passive: true });
	/* La largeur change : la scène garde son écran. */
	new ResizeObserver(() => aller(rang, true)).observe(scene);
	return { aller, avancer: (pas) => aller(rang + pas), dernier, calme, rang: () => rang };
}

/* Le héros : il tourne seul, une fois le trait rempli, jusqu'à ce qu'on y touche. */
document.querySelectorAll('[data-heros]').forEach((bloc) => {
	const boite = bloc.querySelector('.heros__scene');
	const tableaux = [...boite.children];
	const traits = [...bloc.querySelectorAll('.heros__traits i')];
	const outils = bloc.querySelector('.heros__outils');
	const scene = CabScene(boite, (n) => {
		tableaux.forEach((t, i) => { t.classList.toggle('est-la', i === n); t.inert = i !== n; });
		traits.forEach((t, i) => t.classList.toggle('est-la', i === n));
		outils.classList.toggle('est-nuit', tableaux[n].classList.contains('nuit'));
	});
	/* Du dernier au premier, il saute au lieu de tout rembobiner. */
	const tourner = (pas) => {
		const n = scene.rang() + pas;
		if (n < 0 || n > scene.dernier) scene.aller(n < 0 ? scene.dernier : 0, true);
		else scene.aller(n);
	};
	const tenir = () => bloc.classList.remove('est-seul');
	if (!scene.calme.matches) bloc.classList.add('est-seul');
	['pointerdown', 'wheel', 'keydown', 'focusin'].forEach((geste) => bloc.addEventListener(geste, tenir, { passive: true }));
	outils.addEventListener('animationend', () => tourner(1));
	outils.addEventListener('click', (e) => { const pas = e.target.closest('[data-pas]'); if (pas) tourner(Number(pas.dataset.pas)); });
	bloc.addEventListener('keydown', (e) => {
		const pas = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
		if (pas) { e.preventDefault(); tourner(pas); }
	});
	new IntersectionObserver(([vu]) => bloc.classList.toggle('est-hors', !vu.isIntersecting), { threshold: .4 }).observe(bloc);
});

/* Les vidéos, chargées seulement au toucher, et seulement avec l'accord donné aux cookies de TikTok. */
function lire(bouton) {
	const cadre = document.createElement('iframe');
	cadre.src = `https://www.tiktok.com/player/v1/${bouton.dataset.video}?autoplay=1`;
	cadre.allow = 'autoplay; fullscreen';
	cadre.title = 'Vidéo TikTok';
	const boite = document.createElement('div');
	boite.className = 'video';
	boite.append(cadre);
	bouton.replaceWith(boite);
}
document.querySelectorAll('[data-video]').forEach((bouton) => bouton.addEventListener('click', () => {
	if (CabCookies.permis('videos')) { lire(bouton); return; }
	CabCookies.demander();
	document.addEventListener('cab:cookies', (e) => { if (e.detail.videos) lire(bouton); }, { once: true });
}));
