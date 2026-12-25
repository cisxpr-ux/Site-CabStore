/* La pause de la scène, le budget sans recharger, et les vidéos chargées seulement au toucher. */
const pause = document.querySelector('.heros__pause');
pause.addEventListener('click', () => {
	const calme = document.querySelector('.heros').classList.toggle('est-calme');
	pause.setAttribute('aria-pressed', calme);
});

function trancher(bloc, budget) {
	const cartes = [...bloc.querySelectorAll('.produit')];
	const bonnes = cartes.filter((carte) => CabFiltre.convient(carte, { budget })).slice(0, 6);
	cartes.forEach((carte) => { carte.hidden = !bonnes.includes(carte); });
	bloc.querySelector('.six').classList.add('est-pret');
	bloc.querySelector('[data-rien]').hidden = bonnes.length > 0;
}
document.querySelectorAll('[data-budget]').forEach((bloc) => trancher(bloc, ''));
document.querySelectorAll('[data-budget]').forEach((bloc) => bloc.addEventListener('click', (e) => {
	const bouton = e.target.closest('[data-tranche]');
	if (!bouton) return;
	bloc.querySelector('.est-active').classList.remove('est-active');
	bouton.classList.add('est-active');
	trancher(bloc, bouton.dataset.tranche);
}));

document.querySelectorAll('[data-video]').forEach((bouton) => bouton.addEventListener('click', () => {
	const cadre = document.createElement('iframe');
	cadre.src = `https://www.tiktok.com/player/v1/${bouton.dataset.video}?autoplay=1`;
	cadre.allow = 'autoplay; fullscreen';
	cadre.title = 'Vidéo TikTok';
	const boite = document.createElement('div');
	boite.className = 'video';
	boite.append(cadre);
	bouton.replaceWith(boite);
}));
