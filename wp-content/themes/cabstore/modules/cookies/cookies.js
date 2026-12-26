/* Demande une fois, garde six mois, et prévient ceux qui attendent un accord. */
window.CabCookies = (() => {
	const CLE = 'cab-cookies';
	const SIX_MOIS = 182 * 864e5;
	const fenetre = document.getElementById('cookies');
	const detail = fenetre.querySelector('[data-cookies-detail]');
	const cases = [...fenetre.querySelectorAll('[role=switch]')];
	const [refuser, accepter] = fenetre.querySelectorAll('.bicapsule button');
	const suite = fenetre.querySelector('.cookies__suite');
	let choix = null;
	try { choix = JSON.parse(localStorage.getItem(CLE)); } catch { /* Navigation privée : on redemande. */ }
	if (choix && Date.now() - choix.date > SIX_MOIS) choix = null;

	function garder(oui) {
		choix = { date: Date.now(), ...Object.fromEntries(cases.map((c) => [c.name, oui(c)])) };
		try { localStorage.setItem(CLE, JSON.stringify(choix)); } catch { /* Le choix vaut pour cette page. */ }
		fenetre.hidden = true;
		document.dispatchEvent(new CustomEvent('cab:cookies', { detail: choix }));
	}
	function ouvrir(enDetail) {
		cases.forEach((c) => { c.checked = Boolean(choix?.[c.name]); });
		detail.hidden = !enDetail;
		suite.hidden = enDetail;
		refuser.textContent = enDetail ? 'Tout refuser' : 'Refuser';
		accepter.textContent = enDetail ? 'Garder' : 'Accepter';
		fenetre.hidden = false;
	}
	document.addEventListener('click', (e) => {
		const geste = e.target.closest('[data-cookies]')?.dataset.cookies;
		if (geste === 'refuser') garder(() => false);
		if (geste === 'accepter') garder((c) => detail.hidden || c.checked);
		if (geste === 'choisir' || geste === 'rouvrir') ouvrir(true);
	});
	if (!choix) ouvrir(false);
	return { permis: (nom) => Boolean(choix?.[nom]), demander: () => ouvrir(true) };
})();
