/* L'inscription à la lettre, sans quitter la page. */
document.querySelector('[data-lettre]')?.addEventListener('submit', async (e) => {
	e.preventDefault();
	const form = e.target;
	const reponse = form.querySelector('[data-reponse]');
	const bouton = form.querySelector('button');
	const saisie = new FormData(form);
	saisie.append('type', 'lettre');
	bouton.disabled = true;
	form.classList.remove('est-notee');
	try {
		const retour = await fetch(form.dataset.lettre, { method: 'POST', body: saisie });
		const corps = await retour.json();
		if (!retour.ok) throw new Error(corps.message);
		reponse.textContent = corps.message || 'C\'est noté, à bientôt.';
		form.reset();
		form.classList.add('est-notee');
	} catch (panne) {
		reponse.textContent = panne.message || 'L\'inscription n\'est pas partie. Réessayez.';
	}
	bouton.disabled = false;
});

/* La langue : le site est écrit en français ; « English » ouvre la même page traduite par Google. */
document.querySelector('[data-langue]')?.addEventListener('change', (e) => {
	if (e.target.value !== 'fr') location.href = `https://translate.google.com/translate?sl=fr&tl=${e.target.value}&u=${encodeURIComponent(location.href)}`;
});
addEventListener('pageshow', () => { const langue = document.querySelector('[data-langue]'); if (langue) langue.value = 'fr'; });
