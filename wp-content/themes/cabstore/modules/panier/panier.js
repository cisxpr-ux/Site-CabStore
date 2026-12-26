/* La page Panier : les touches - et + écrivent dans le champ de WooCommerce, puis lui demandent de recalculer. Quelques touches à la suite ne font qu'un envoi. */
(() => {
	let attente;
	document.addEventListener('click', (e) => {
		const touche = e.target.closest('.woocommerce-cart-form [data-pas]');
		if (!touche) return;
		const champ = touche.parentElement.querySelector('.qty'), max = Number(champ.max) || 99;
		champ.value = Math.min(max, Math.max(1, Number(champ.value) + Number(touche.dataset.pas)));
		touche.parentElement.querySelector('[data-pas="-1"]').disabled = Number(champ.value) < 2;
		touche.parentElement.querySelector('[data-pas="1"]').disabled = Number(champ.value) >= max;
		recalculer();
	});
	document.addEventListener('change', (e) => { if (e.target.matches('.woocommerce-cart-form .qty')) recalculer(); });
	function recalculer() {
		clearTimeout(attente);
		attente = setTimeout(() => {
			const bouton = document.querySelector('.woocommerce-cart-form [name=update_cart]');
			bouton.disabled = false;
			bouton.click();
		}, 450);
	}
})();
