/* Le budget sans recharger : quatre téléphones au plus, et le bouton mène au rayon avec la même plage. */
document.querySelectorAll('[data-budget]').forEach((bloc) => {
	const cartes = [...bloc.querySelectorAll('.produit')];
	const suite = bloc.querySelector('[data-suite]');
	const trancher = (budget) => {
		const bonnes = cartes.filter((carte) => CabFiltre.convient(carte, { budget })).slice(0, 4);
		cartes.forEach((carte) => { carte.hidden = !bonnes.includes(carte); });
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
