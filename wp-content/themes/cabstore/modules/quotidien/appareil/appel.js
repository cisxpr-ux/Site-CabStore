/*
 * Le téléphone simple : un nom, un gros bouton. On appelle, ça sonne, on répond, on raccroche. Rien ne sonne pour de vrai.
 * data-mots : ce qu'il dit, dans l'ordre : au repos, quand ça sonne, quand on a répondu (contenu/accueil.json).
 */
window.CabScenes = window.CabScenes || {};
CabScenes.appel = async (zone) => {
	const tel = zone.querySelector('.appel'), dit = tel.querySelector('output'), [repos, sonne, repond] = JSON.parse(tel.dataset.mots);
	let minuteur = 0;
	const passer = (etat, mot) => { tel.dataset.etat = etat; dit.textContent = mot; tel.setAttribute('aria-label', `${etat === 'repos' ? 'Appeler' : 'Raccrocher'} : ${mot}`); };
	function raccrocher() { clearTimeout(minuteur); passer('repos', repos); }
	function basculer() {
		if (tel.dataset.etat !== 'repos') { raccrocher(); return; }
		passer('sonne', sonne);
		minuteur = setTimeout(() => { passer('repond', repond); minuteur = setTimeout(raccrocher, 5000); }, 2400);
	}
	tel.addEventListener('click', basculer);
	return { vivre(oui) { if (!oui && tel.dataset.etat !== 'repos') raccrocher(); }, agir: basculer };
};
