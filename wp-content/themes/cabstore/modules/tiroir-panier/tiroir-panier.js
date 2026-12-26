/* Dessine le panier depuis son état, l'ouvre à chaque ajout, change les quantités sans recharger. */
(() => {
	const tiroir = document.getElementById('panier');
	const trouver = (nom) => tiroir.querySelector(`[data-poche-${nom}]`);
	const euros = (n) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: n % 1 ? 2 : 0 }).format(n);

	function ligne(l) {
		const li = trouver('modele').content.firstElementChild.cloneNode(true);
		const [photo, nom] = li.querySelectorAll('a');
		photo.innerHTML = l.visuel;
		photo.href = l.lien;
		photo.setAttribute('aria-label', l.nom);
		nom.href = l.lien;
		nom.textContent = l.nom;
		li.querySelector('[data-details]').textContent = l.details;
		li.querySelector('[data-combien]').textContent = l.nombre;
		li.querySelector('[data-prix-ligne]').textContent = euros(l.prix);
		li.querySelector('[data-pas="-1"]').disabled = l.nombre < 2;
		li.querySelector('[data-pas="1"]').disabled = l.nombre >= l.max;
		li.addEventListener('click', (e) => {
			const pas = e.target.closest('[data-pas]');
			if (pas) demander({ cle: l.cle, nombre: l.nombre + Number(pas.dataset.pas) });
			if (e.target.closest('[data-retirer]')) demander({ cle: l.cle, nombre: 0 });
		});
		return li;
	}
	function dessiner({ lignes, nombre, total, erreur = '' }) {
		trouver('lignes').replaceChildren(...lignes.map(ligne));
		trouver('nombre').textContent = nombre || '';
		trouver('total').textContent = euros(total);
		trouver('vide').hidden = nombre > 0;
		trouver('pied').hidden = !nombre;
		trouver('erreur').hidden = !erreur;
		trouver('erreur').textContent = erreur;
		document.querySelectorAll('.barre__compteur').forEach((c) => { c.hidden = !nombre; c.textContent = nombre; });
	}
	async function demander(saisie) {
		const corps = saisie instanceof FormData ? saisie : new FormData();
		if (corps !== saisie) Object.entries(saisie).forEach(([cle, valeur]) => corps.append(cle, valeur));
		tiroir.classList.add('est-occupe');
		try {
			const reponse = await fetch(CAB_PANIER.route, { method: 'POST', body: corps });
			if (!reponse.ok) throw new Error(reponse.status);
			dessiner(await reponse.json());
		} catch {
			trouver('erreur').hidden = false;
			trouver('erreur').textContent = 'Le panier ne répond pas. Réessayez.';
		}
		tiroir.classList.remove('est-occupe');
	}

	document.addEventListener('submit', async (e) => {
		if (e.defaultPrevented || !e.target.matches('form.cart, [data-offre]')) return;
		e.preventDefault();
		const bouton = e.submitter;
		const saisie = new FormData(e.target, bouton?.name ? bouton : undefined);
		if (bouton) bouton.disabled = true;
		/* Pendant que le serveur répond, le produit se range dans sa boîte (modules/emballage). */
		const lieu = e.target.produit ?? e.target.closest('.fiche, .accord, .offre, .produit');
		const offre = JSON.parse(e.target.dataset.offre ?? '{}');
		const image = [...(lieu?.querySelectorAll('img') ?? [])].find((i) => i.offsetWidth > 40 && i.getBoundingClientRect().bottom > 0) ?? lieu?.querySelector('img');
		await Promise.all([demander(saisie), CabEmballer({ image, nom: offre.nom ?? lieu?.querySelector('h1')?.textContent.trim() })]);
		if (bouton) bouton.disabled = false;
		tiroir.showModal();
	});
	/* Au retour en arrière, la page revient telle qu'elle était : le panier se relit. */
	window.addEventListener('pageshow', (e) => { if (e.persisted) demander({}); });
	document.addEventListener('cab:panier', (e) => dessiner(e.detail));
	dessiner(CAB_PANIER.etat);
})();
