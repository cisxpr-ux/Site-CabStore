/* La recherche : les produits pendant la frappe. */
(() => {
	const panneau = document.getElementById('recherche');
	const champ = panneau.querySelector('[type=search]');
	const liste = panneau.querySelector('.resultats');
	const phrase = panneau.querySelector('[data-phrase]');
	const euros = (n) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: n % 1 ? 2 : 0 }).format(n);
	const poser = (balise, classe, texte = '') => Object.assign(document.createElement(balise), { className: classe, textContent: texte });
	let attente;
	let demande;

	/* La même ligne que cab_une (modules/rayons). */
	function ligne(p) {
		const lien = Object.assign(poser('a', 'une'), { href: p.lien });
		lien.style.cssText = p.zone;
		const image = document.createElement('i');
		image.innerHTML = p.visuel;
		const texte = poser('span', 'une__texte');
		texte.append(poser('strong', '', p.nom), poser('span', 'doux petit', p.version));
		lien.append(image, texte, poser('strong', 'prix-etiquette', euros(p.prix)));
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
				/* Les produits se voient ; leur nombre se dit seulement à l'oreille. */
				phrase.classList.toggle('cache', produits.length > 0);
				phrase.textContent = produits.length ? `${produits.length} résultats pour « ${mots} »` : `Rien pour « ${mots} ». Essayez un autre mot.`;
				liste.replaceChildren(...produits.map(ligne));
			} catch (erreur) {
				if (erreur.name === 'AbortError') return;
				liste.replaceChildren();
				phrase.classList.remove('cache');
				phrase.textContent = 'La recherche ne répond pas. Réessayez.';
			}
		}, 180);
	});
})();
