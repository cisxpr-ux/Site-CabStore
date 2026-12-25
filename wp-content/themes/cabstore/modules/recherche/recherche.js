/* La recherche : de vraies cartes pendant la frappe. */
(() => {
	const panneau = document.getElementById('recherche');
	const champ = panneau.querySelector('[type=search]');
	const liste = panneau.querySelector('.resultats');
	const phrase = panneau.querySelector('[data-phrase]');
	const euros = (n) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: n % 1 ? 2 : 0 }).format(n);
	const poser = (balise, classe, texte = '') => Object.assign(document.createElement(balise), { className: classe, textContent: texte });
	let attente;
	let demande;

	function carte(p) {
		const lien = Object.assign(poser('a', 'resultat'), { href: p.lien });
		const image = poser('span', 'resultat__visuel');
		image.innerHTML = p.visuel;
		const texte = poser('span', 'resultat__texte');
		const prix = poser('span', 'resultat__prix', p.stock ? 'Dès ' : 'Sur commande, dès ');
		prix.append(poser('strong', '', euros(p.prix)));
		texte.append(poser('strong', '', p.nom), prix);
		lien.append(image, texte);
		const li = document.createElement('li');
		li.append(lien);
		return li;
	}
	function basculer(cherche) {
		panneau.querySelector('[data-rapides]').hidden = cherche;
		panneau.querySelector('[data-resultats]').hidden = !cherche;
		panneau.querySelector('.recherche__vider').hidden = !champ.value;
	}
	panneau.querySelector('form').addEventListener('reset', () => { liste.replaceChildren(); setTimeout(() => { basculer(false); champ.focus(); }); });
	champ.addEventListener('input', () => {
		clearTimeout(attente);
		demande?.abort();
		const mots = champ.value.trim();
		basculer(mots.length > 1);
		if (mots.length < 2) return;
		attente = setTimeout(async () => {
			demande = new AbortController();
			const route = new URL(CAB_RECHERCHE.route);
			route.searchParams.set('mots', mots);
			try {
				const produits = await (await fetch(route, { signal: demande.signal })).json();
				phrase.textContent = produits.length ? `Résultats pour « ${mots} »` : `Rien pour « ${mots} ». Essayez un autre mot.`;
				liste.replaceChildren(...produits.map(carte));
			} catch (erreur) {
				if (erreur.name !== 'AbortError') phrase.textContent = 'La recherche ne répond pas. Réessayez.';
			}
		}, 180);
	});
})();
