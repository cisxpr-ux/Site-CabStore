/* La flèche ouvre l'étiquette. Sa fenêtre attend dans le gabarit qui la suit : l'image officielle ne se charge qu'au toucher. */
document.addEventListener('click', (e) => {
	const fleche = e.target.closest('[data-energie]');
	if (!fleche) return;
	e.preventDefault();
	const fenetre = fleche.nextElementSibling.content.firstElementChild.cloneNode(true);
	document.body.append(fenetre);
	fenetre.addEventListener('close', () => { fenetre.remove(); fleche.focus({ preventScroll: true }); });
	fenetre.showModal();
});
