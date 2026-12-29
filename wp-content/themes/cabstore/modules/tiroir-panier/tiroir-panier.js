/* Dessine le panier depuis son état, l'ouvre à chaque ajout, change les quantités sans recharger. */
(() => {
	const tiroir = document.getElementById('panier');
	const trouver = (nom) => tiroir.querySelector(`[data-poche-${nom}]`);
	const euros = (n) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: n % 1 ? 2 : 0 }).format(n);

	function ligne(l) {
		const li = trouver('modele').content.firstElementChild.cloneNode(true);
		const morceau = (quoi) => li.querySelector(`.ligne__${quoi}`);
		morceau('photo').innerHTML = l.visuel;
		morceau('photo').href = morceau('nom').href = l.lien;
		morceau('nom').textContent = l.nom;
		morceau('details').textContent = l.details;
		morceau('prix').textContent = euros(l.prix);
		li.querySelector('[data-combien]').textContent = l.nombre;
		li.querySelector('[data-pas="-1"]').disabled = l.nombre < 2;
		li.querySelector('[data-pas="1"]').disabled = l.nombre >= l.max;
		li.addEventListener('click', (e) => {
			const pas = e.target.closest('[data-pas]');
			if (pas) demander({ cle: l.cle, nombre: l.nombre + Number(pas.dataset.pas) });
			if (e.target.closest('[data-retirer]')) demander({ cle: l.cle, nombre: 0 });
		});
		return li;
	}
	/* Les articles d'avant l'ajout : celui qui est neuf, ou dont le nombre a monté, passe en tête. */
	let connus = new Map(), ajoute = '';
	function dessiner({ lignes, nombre, total, gain = 0, accords, erreur = '' }, ajout = false) {
		if (ajout) ajoute = lignes.find((l) => l.nombre > (connus.get(l.cle) ?? 0))?.cle ?? ajoute;
		connus = new Map(lignes.map((l) => [l.cle, l.nombre]));
		trouver('lignes').replaceChildren(...lignes.toSorted((a, b) => (b.cle === ajoute) - (a.cle === ajoute)).map(ligne));
		if (accords !== undefined) trouver('accords').innerHTML = accords;
		trouver('accords').hidden = trouver('ancien').hidden = !nombre;
		const bloc = tiroir.querySelector('[data-gain]');
		bloc.hidden = !(gain > 0);
		bloc.lastElementChild.textContent = euros(gain);
		trouver('nombre').textContent = nombre || '';
		trouver('total').textContent = euros(total);
		trouver('vide').hidden = nombre > 0;
		trouver('pied').hidden = !nombre;
		trouver('erreur').hidden = !erreur;
		trouver('erreur').textContent = erreur;
		document.querySelectorAll('.barre__compteur').forEach((c) => { c.hidden = !nombre; c.textContent = nombre; });
	}
	async function demander(saisie, ajout = false) {
		const corps = saisie instanceof FormData ? saisie : new FormData();
		if (corps !== saisie) Object.entries(saisie).forEach(([cle, valeur]) => corps.append(cle, valeur));
		tiroir.classList.add('est-occupe');
		try {
			const reponse = await fetch(CAB_PANIER.route, { method: 'POST', body: corps });
			if (!reponse.ok) throw new Error(reponse.status);
			dessiner(await reponse.json(), ajout);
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
		/* Une pièce prise dans le tiroir s'y ajoute sur place. */
		if (tiroir.contains(e.target)) { await demander(saisie, true); trouver('lignes').scrollIntoView({ block: 'start', behavior: 'smooth' }); return; }
		/* Pendant que le serveur répond, le produit se range dans sa boîte (modules/emballage). */
		const lieu = e.target.closest('.accord, .fiche');
		/* Une fiche a d'autres images que le produit (l'état de près, un plan) : on part de sa galerie, ou de la photo de sa barre. */
		const photos = lieu?.matches('.fiche') ? '.galerie__image, .recap__photo img' : 'img';
		const image = [...(lieu?.querySelectorAll(photos) ?? [])].find((i) => i.offsetWidth > 40 && i.getBoundingClientRect().bottom > 0) ?? lieu?.querySelector(photos);
		await Promise.all([demander(saisie, true), CabEmballer({ image, rayon: lieu?.dataset.carton })]);
		if (bouton) bouton.disabled = false;
		/* Sur la page Panier, l'article ajouté se voit dans la page elle-même. */
		if (document.body.matches('.woocommerce-cart')) return location.reload();
		trouver('titre').textContent = trouver('erreur').hidden ? 'Ajouté au panier' : 'Votre panier';
		tiroir.querySelector('.tiroir__corps').scrollTop = 0;
		tiroir.showModal();
	});
	tiroir.addEventListener('close', () => { trouver('titre').textContent = 'Votre panier'; });
	/* Au retour en arrière, la page revient telle qu'elle était : le panier se relit. */
	window.addEventListener('pageshow', (e) => { if (e.persisted) demander({}); });
	document.addEventListener('cab:panier', (e) => dessiner(e.detail));
	dessiner(CAB_PANIER.etat);
})();
