/* Les avis d'une fiche. Tout s'écoute depuis la page : la fiche peut arriver plus tard, dans la fenêtre d'aperçu. */
(() => {
	const etats = new WeakMap();

	/* La fenêtre demande un paquet d'avis ; une réponse en retard sur un autre choix est jetée. */
	async function demander(fenetre, suite = false) {
		const etat = etats.get(fenetre);
		const liste = fenetre.querySelector('.avis-liste');
		const plus = fenetre.querySelector('[data-avis-plus]');
		const tour = ++etat.tour;
		etat.page = suite ? etat.page + 1 : 1;
		const adresse = new URL(fenetre.closest('[data-avis-route]').dataset.avisRoute);
		Object.entries({ ...etat.choix, page: etat.page }).forEach(([cle, valeur]) => { if (valeur) adresse.searchParams.set(cle, valeur); });
		liste.setAttribute('aria-busy', true);
		plus.hidden = true;
		try {
			const r = await fetch(adresse);
			if (!r.ok) throw new Error(r.status);
			const { html, reste } = await r.json();
			if (tour !== etat.tour) return;
			if (!suite) liste.replaceChildren();
			liste.insertAdjacentHTML('beforeend', html || '<p class="doux">Aucun avis avec ce choix.</p>');
			plus.textContent = 'Voir la suite';
			plus.hidden = !reste;
		} catch (erreur) {
			if (tour !== etat.tour) return;
			if (suite) etat.page -= 1;
			plus.textContent = 'Réessayer';
			plus.hidden = false;
		}
		liste.removeAttribute('aria-busy');
	}

	function marquer(fenetre) {
		const { choix } = etats.get(fenetre);
		fenetre.querySelectorAll('[data-avis-filtre]').forEach((b) => b.setAttribute('aria-pressed', String(choix[b.dataset.avisFiltre] ?? '') === b.dataset.valeur));
	}

	async function ouvrir(bouton) {
		const fenetre = bouton.closest('[data-avis-route]').querySelector('.avis-fenetre');
		const rail = fenetre.querySelector('.rail');
		etats.set(fenetre, { choix: { tri: 'recents', note: bouton.dataset.note }, page: 1, tour: etats.get(fenetre)?.tour ?? 0 });
		if (rail) CabRail(rail, rail.firstElementChild);
		marquer(fenetre);
		fenetre.showModal();
		fenetre.scrollTop = 0;
		await demander(fenetre);
		const carte = bouton.closest('.avis-carte');
		if (carte) fenetre.querySelector(`[data-avis="${carte.dataset.avis}"]`)?.scrollIntoView({ block: 'start' });
	}

	/* La photo en grand, au-dessus de tout, avec les autres du même avis. */
	function agrandir(bouton) {
		const photos = [...bouton.parentElement.children].map((b) => b.dataset.avisPhoto);
		let rang = photos.indexOf(bouton.dataset.avisPhoto);
		const fenetre = Object.assign(document.createElement('dialog'), { className: 'avis-photo' });
		fenetre.setAttribute('aria-label', 'Photo de l\'acheteur');
		const image = Object.assign(new Image(), { alt: '', src: photos[rang] });
		const croix = document.querySelector('.avis-fenetre .croix').cloneNode(true);
		image.addEventListener('click', () => { rang = (rang + 1) % photos.length; image.src = photos[rang]; });
		fenetre.append(image, croix);
		fenetre.addEventListener('close', () => fenetre.remove());
		document.body.append(fenetre);
		fenetre.showModal();
	}

	function regler(bande) {
		const [avant, apres] = bande.parentElement.querySelectorAll('[data-avis-glisse]');
		avant.disabled = bande.scrollLeft < 4;
		apres.disabled = bande.scrollLeft + bande.clientWidth > bande.scrollWidth - 4;
		avant.parentElement.hidden = avant.disabled && apres.disabled;
	}
	document.addEventListener('scroll', (e) => { if (e.target.classList?.contains('avis-bande')) regler(e.target); }, { capture: true, passive: true });
	document.querySelectorAll('.avis-bande').forEach(regler);

	document.addEventListener('click', (e) => {
		const sur = (quoi) => e.target.closest(quoi);
		const tous = sur('[data-avis-tous]');
		if (tous) { ouvrir(tous); return; }
		const photo = sur('[data-avis-photo]');
		if (photo) { agrandir(photo); return; }
		const glisse = sur('[data-avis-glisse]');
		if (glisse) {
			const bande = glisse.closest('.avis-fiche').querySelector('.avis-bande');
			bande.scrollBy({ left: glisse.dataset.avisGlisse * bande.clientWidth * .8, behavior: 'smooth' });
			return;
		}
		const fenetre = sur('.avis-fenetre');
		if (!fenetre || !etats.has(fenetre)) return;
		const { choix } = etats.get(fenetre);
		const tri = sur('[data-avis-tri]');
		const filtre = sur('[data-avis-filtre]');
		if (tri) { choix.tri = tri.dataset.avisTri; CabRail(tri.parentElement, tri); demander(fenetre); }
		if (filtre) {
			const { avisFiltre: sorte, valeur } = filtre.dataset;
			choix[sorte] = String(choix[sorte] ?? '') === valeur ? '' : valeur;
			marquer(fenetre);
			demander(fenetre);
		}
		if (sur('[data-avis-plus]')) demander(fenetre, fenetre.querySelector('.avis-carte') !== null);
	});
})();
