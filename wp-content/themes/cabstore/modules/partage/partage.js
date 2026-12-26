/* La capsule de partage : posée sous le bouton touché, dans le tiroir où il se trouve s'il y en a un. */
(() => {
	const capsule = document.getElementById('partage');
	const copier = capsule.querySelector('[data-copier]');
	const doigt = matchMedia('(pointer: coarse)').matches;
	const ADRESSES = {
		whatsapp: (a, t) => `https://wa.me/?text=${encodeURIComponent(`${t} ${a}`)}`,
		facebook: (a) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(a)}`,
		x: (a, t) => `https://x.com/intent/tweet?text=${encodeURIComponent(t)}&url=${encodeURIComponent(a)}`,
		instagram: () => '#',
	};
	const titre = (bouton) => bouton.closest('dialog, main')?.querySelector('h1, h2')?.textContent.trim() || document.title;

	/* Sans partage du téléphone, Instagram ne peut rien recevoir. */
	if (!navigator.share || !doigt) capsule.querySelector('[data-reseau=instagram]').remove();

	document.addEventListener('click', (e) => {
		const bouton = e.target.closest('[data-partage]');
		if (!bouton) return;
		const nom = titre(bouton);
		capsule.dataset.titre = nom;
		capsule.querySelectorAll('[data-reseau]').forEach((lien) => { lien.href = ADRESSES[lien.dataset.reseau](location.href, nom); });
		(bouton.closest('dialog') ?? document.body).append(capsule);
		capsule.showPopover();
		/* Collée sous le dessin du bouton, du même bord gauche, sans jamais sortir de l'écran. */
		const place = bouton.getBoundingClientRect();
		const gauche = Math.min(place.left + 6, innerWidth - capsule.offsetWidth - 12);
		Object.assign(capsule.style, { left: `${gauche}px`, top: `${place.bottom - 4}px` });
	});
	/* Elle est posée sur l'écran, pas dans la page : dès que celle-ci défile, elle se range. */
	document.addEventListener('scroll', () => { if (capsule.matches(':popover-open')) capsule.hidePopover(); }, { capture: true, passive: true });
	capsule.addEventListener('click', async (e) => {
		const lien = e.target.closest('[data-reseau]');
		if (lien?.dataset.reseau === 'instagram') { e.preventDefault(); navigator.share({ title: capsule.dataset.titre, url: location.href }).catch(() => {}); }
		if (lien) capsule.hidePopover();
		if (!e.target.closest('[data-copier]')) return;
		await navigator.clipboard.writeText(location.href);
		copier.classList.add('est-copie');
		copier.setAttribute('aria-label', 'Lien copié');
		setTimeout(() => { capsule.hidePopover(); copier.classList.remove('est-copie'); copier.setAttribute('aria-label', 'Copier le lien'); }, 1000);
	});
})();
