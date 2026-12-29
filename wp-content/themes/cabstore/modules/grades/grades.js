/* Un grade se touche (cab_sceau, « ouvre ») : la fenêtre des états s'ouvre (socle.js) sur le sien, montré par le repère de la maison.
   Depuis une fiche, chaque état dit aussi son prix, celui de la version qu'on regarde, et se choisit sur place ; ailleurs, la fenêtre explique seulement. */
(() => {
	const fenetre = document.getElementById('comprendre-etats');
	if (!fenetre) return;
	const etats = [...fenetre.querySelectorAll('[data-etat]')];
	/* Les réponses de la question « État » de la fiche d'où l'on vient : slug => son bouton. */
	let reponses = new Map();
	document.addEventListener('click', (e) => {
		const ouvre = e.target.closest('[data-ouvre=comprendre-etats]');
		if (!ouvre) return;
		reponses = new Map([...ouvre.closest('.fiche-page')?.querySelectorAll('.choix--etat [data-valeur]') ?? []].map((b) => [b.dataset.valeur, b]));
		etats.forEach((li) => {
			const reponse = reponses.get(li.dataset.etat), pied = li.querySelector('.grades__choisir');
			const lui = reponse ? reponse.getAttribute('aria-checked') === 'true' : li.dataset.etat === ouvre.dataset.etat;
			li.classList.toggle('est-pris', lui);
			li.hidden = reponses.size > 0 && !reponse;
			pied.hidden = !reponse;
			if (reponse) {
				pied.firstElementChild.textContent = reponse.querySelector('.choix__prix').textContent;
				pied.lastElementChild.disabled = reponse.disabled || reponse.classList.contains('est-absent');
				pied.lastElementChild.textContent = lui ? 'Garder' : 'Choisir';
				pied.lastElementChild.classList.toggle('bouton--doux', !lui);
			}
			if (lui) li.scrollIntoView({ block: 'nearest' });
		});
	});
	fenetre.addEventListener('click', (e) => {
		if (!e.target.closest('[data-choisir]')) return;
		reponses.get(e.target.closest('[data-etat]').dataset.etat).click();
		fenetre.close();
	});
})();
