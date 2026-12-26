/* Les gestes communs : ouvrir et fermer tiroirs et fenêtres, faire défiler les bandes, choisir sur un rail. */
document.addEventListener('click', (e) => {
	const ouvre = e.target.closest('[data-ouvre]');
	if (ouvre) { e.preventDefault(); document.getElementById(ouvre.dataset.ouvre).showModal(); }
	if (e.target.closest('[data-ferme]') || e.target.matches('dialog')) e.target.closest('dialog').close();
});

/* Une image ou un lien ne se détache jamais de la page. */
document.addEventListener('dragstart', (e) => e.preventDefault());

/* Les flèches d'une bande : un écran à la fois, éteintes aux deux bouts. */
document.querySelectorAll('.fleches').forEach((fleches) => {
	const bande = document.getElementById(fleches.dataset.bande);
	const [avant, apres] = fleches.children;
	const regler = () => {
		avant.disabled = bande.scrollLeft < 4;
		apres.disabled = bande.scrollLeft + bande.clientWidth > bande.scrollWidth - 4;
		fleches.hidden = avant.disabled && apres.disabled;
	};
	avant.addEventListener('click', () => bande.scrollBy({ left: -bande.clientWidth * .8, behavior: 'smooth' }));
	apres.addEventListener('click', () => bande.scrollBy({ left: bande.clientWidth * .8, behavior: 'smooth' }));
	bande.addEventListener('scroll', regler, { passive: true });
	new ResizeObserver(regler).observe(bande);
});

/* Un rail de choix : la pastille glisse sous le mot touché. */
window.CabRail = (rail, bouton) => {
	const mots = [...rail.children];
	mots.forEach((m) => m.setAttribute('aria-pressed', m === bouton));
	rail.style.setProperty('--rang', mots.indexOf(bouton));
};
