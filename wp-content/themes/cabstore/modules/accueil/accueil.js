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
