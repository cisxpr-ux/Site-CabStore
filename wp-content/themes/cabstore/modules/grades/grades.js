/* Un grade se touche (cab_sceau, « ouvre ») : la fenêtre des états s'ouvre (socle.js) sur le sien, montré par le repère de la maison. Ouverte par « Comparer », elle n'en montre aucun. */
document.addEventListener('click', (e) => {
	const ouvre = e.target.closest('[data-ouvre=comprendre-etats]');
	if (!ouvre) return;
	document.querySelectorAll('#comprendre-etats [data-etat]').forEach((li) => {
		const lui = li.dataset.etat === ouvre.dataset.etat;
		li.lastElementChild.classList.toggle('est-pris', lui);
		if (lui) li.scrollIntoView({ block: 'nearest' });
	});
});
