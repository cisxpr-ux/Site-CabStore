/* Le méga menu : la souris s'arrête sur un rayon, ou le clavier y arrive, et il descend. Un court délai évite qu'il s'ouvre au passage. */
(() => {
	const barre = document.querySelector('.barre');
	const mega = barre.querySelector('.mega');
	let delai;
	function descendre(lien) {
		barre.querySelectorAll('[data-mega]').forEach((l) => l.setAttribute('aria-expanded', l === lien));
		if (lien) mega.querySelectorAll('.mega__rayon').forEach((r) => { r.hidden = r.id !== `mega-${lien.dataset.mega}`; });
		mega.classList.toggle('est-ouvert', Boolean(lien));
	}
	const bientot = (lien, temps) => { clearTimeout(delai); delai = setTimeout(() => descendre(lien), temps); };
	barre.addEventListener('pointerover', (e) => {
		if (e.pointerType !== 'mouse') return;
		const lien = e.target.closest('[data-mega]');
		if (lien) bientot(lien, mega.classList.contains('est-ouvert') ? 60 : 120);
		else if (e.target.closest('.mega')) clearTimeout(delai);
		else bientot(null, 200);
	});
	barre.addEventListener('pointerleave', () => bientot(null, 200));
	barre.addEventListener('focusin', (e) => { const lien = e.target.closest('[data-mega]'); if (lien?.matches(':focus-visible')) descendre(lien); else if (!e.target.closest('.mega')) descendre(null); });
	document.addEventListener('keydown', (e) => { if (e.key === 'Escape') descendre(null); });
})();
