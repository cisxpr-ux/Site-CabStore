/* La fenêtre « Livraison » s'ouvre sur le trajet de l'appareil qu'on regarde : en stock, ou sur commande. */
document.addEventListener('click', (e) => {
	const page = e.target.closest('[data-ouvre=detail-livraison]')?.closest('.fiche-page');
	if (page) page.querySelector(`[data-trajet=${page.querySelector('[data-commande]:not([hidden])') ? 'commande' : 'stock'}]`)?.click();
});
