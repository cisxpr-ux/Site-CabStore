/* La recherche : les produits pendant la frappe, à la place des plus vendus et des rayons. Les flèches descendent dans la liste. */
(() => {
	const panneau = document.getElementById('recherche');
	const formulaire = panneau.querySelector('form');
	const champ = formulaire.querySelector('[type=search]');
	const phrase = panneau.querySelector('.volet__titre');
	const vendus = panneau.querySelector('.rangs');
	const liste = panneau.querySelector('.resultats');
	const tous = panneau.querySelector('[data-tous]');
	const accueil = phrase.textContent;
	phrase.setAttribute('aria-live', 'polite');
	const euros = (n) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: n % 1 ? 2 : 0 }).format(n);
	const poser = (balise, classe, texte = '') => Object.assign(document.createElement(balise), { className: classe, textContent: texte });
	let attente;
	let demande;

	/* La même ligne que cab_rang (module.php). */
	function rang(p) {
		const lien = Object.assign(poser('a', 'rang'), { href: p.lien });
		const texte = poser('span', 'rang__texte');
		texte.append(poser('strong', '', p.nom), Object.assign(poser('span', ''), { innerHTML: p.version }));
		const image = document.createElement('i');
		image.innerHTML = p.visuel;
		lien.append(texte, poser('strong', 'prix-etiquette', euros(p.prix)), image);
		const li = document.createElement('li');
		li.append(lien);
		return li;
	}
	/* Sans produit trouvé, les plus vendus restent là : une piste vaut mieux qu'un vide. */
	function montrer(mot, produits = []) {
		phrase.textContent = mot;
		liste.replaceChildren(...produits.map(rang));
		liste.hidden = !produits.length;
		tous.hidden = produits.length < 2;
		vendus.hidden = produits.length > 0;
		panneau.classList.toggle('est-cherche', produits.length > 0);
	}
	async function chercher(mots) {
		demande = new AbortController();
		const route = new URL(CAB_RECHERCHE.route);
		route.searchParams.set('mots', mots);
		try {
			const reponse = await fetch(route, { signal: demande.signal });
			if (!reponse.ok) throw new Error(reponse.status);
			const produits = await reponse.json();
			montrer(produits.length ? `${produits.length} produit${produits.length > 1 ? 's' : ''}` : `Rien pour « ${mots} ». Essayez un autre mot.`, produits);
		} catch (erreur) {
			if (erreur.name !== 'AbortError') montrer('La recherche ne répond pas. Réessayez.');
		}
	}
	champ.addEventListener('input', () => {
		clearTimeout(attente);
		demande?.abort();
		const mots = champ.value.trim();
		formulaire.querySelector('[type=reset]').hidden = !champ.value;
		if (mots.length < 2) montrer(accueil);
		else attente = setTimeout(chercher, 150, mots);
	});
	formulaire.addEventListener('reset', () => setTimeout(() => { champ.dispatchEvent(new Event('input')); champ.focus(); }));
	tous.addEventListener('click', () => formulaire.requestSubmit());

	panneau.addEventListener('keydown', (e) => {
		const pas = { ArrowDown: 1, ArrowUp: -1 }[e.key];
		if (!pas) return;
		const lignes = [champ, ...panneau.querySelectorAll('.recherche__produits :is(a, button)')].filter((l) => l.offsetParent);
		const suivante = lignes[lignes.indexOf(document.activeElement) + pas];
		if (!suivante || !lignes.includes(document.activeElement)) return;
		e.preventDefault();
		suivante.focus();
	});
})();
