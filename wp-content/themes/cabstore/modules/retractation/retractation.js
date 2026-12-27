/* Renoncer au contrat, en trois temps : retrouver la commande, dire ce qu'on rend, confirmer. Rien n'est envoyé avant « Confirmer la rétractation ». Une commande introuvable ne bloque pas : on déclare quand même. */
document.querySelectorAll('[data-renoncer]').forEach((page) => {
	const { renoncer: route, jeton } = page.dataset, temps = Object.fromEntries([...page.querySelectorAll('[data-temps]')].map((t) => [t.dataset.temps, t]));
	const { commande, choix, fait } = temps, liste = choix.querySelector('.renoncer__liste'), articles = choix.querySelector('[data-articles]'), sans = commande.querySelector('[data-sans]');
	const faire = (nom, reglages = {}, ...dedans) => { const e = Object.assign(document.createElement(nom), reglages); e.append(...dedans); return e; };
	const dire = (form, mot = '') => { form.querySelector('.renoncer__erreur').textContent = mot; };

	async function envoyer(quoi, corps) {
		let retour;
		try { retour = await fetch(route + quoi, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(jeton && { 'X-WP-Nonce': jeton }) }, body: JSON.stringify(corps) }); }
		catch { throw new Error('Pas de réseau. Réessayez, ou écrivez-nous.'); }
		const rendu = await retour.json().catch(() => ({}));
		if (!retour.ok) throw Object.assign(new Error(rendu.message ?? 'Ça n\'a pas marché. Écrivez-nous : votre message suffit.'), { statut: retour.status });
		return rendu;
	}
	/* Un envoi à la fois : le bouton attend la réponse. */
	const pendant = async (form, geste) => { const bouton = form.querySelector('.bouton:not([type=button])'); dire(form); bouton.disabled = true; try { await geste(); } catch (e) { dire(form, e.message); return e; } finally { bouton.disabled = false; } };
	const aller = (nom) => { Object.entries(temps).forEach(([n, t]) => { t.hidden = n !== nom; }); page.scrollIntoView({ block: 'start' }); };

	function choisir(c) {
		choix.elements.nom.value ||= c.nom ?? '';
		choix.elements.courriel.value = c.courriel ?? commande.elements.courriel.value;
		articles.hidden = !c.articles?.length;
		liste.replaceChildren(...(c.articles ?? []).map((a) => {
			const image = faire('i', { innerHTML: a.image || '' }), b = faire('button', { type: 'button', className: 'renoncer__article', value: a.id }, image, faire('span', {}, faire('strong', { textContent: a.nom }), ...(a.details ? [faire('small', { textContent: a.details })] : [])));
			b.setAttribute('aria-pressed', 'true');
			b.addEventListener('click', () => { b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); dire(choix); });
			return b;
		}));
		aller('choix');
	}

	commande.addEventListener('submit', async (e) => {
		e.preventDefault();
		const rate = await pendant(commande, async () => choisir(await envoyer('/commande', { commande: commande.elements.commande.value, courriel: commande.elements.courriel.value })));
		sans.hidden = ![404, 429].includes(rate?.statut);
	});
	sans.addEventListener('click', () => choisir({}));
	choix.querySelector('[data-retour]').addEventListener('click', () => aller('commande'));

	choix.addEventListener('submit', async (e) => {
		e.preventDefault();
		const pris = [...liste.querySelectorAll('[aria-pressed=true]')].map((b) => Number(b.value));
		if (liste.children.length && !pris.length) { dire(choix, 'Choisissez au moins un article.'); return; }
		await pendant(choix, async () => {
			const r = await envoyer('', { commande: commande.elements.commande.value, acces: commande.elements.courriel.value, nom: choix.elements.nom.value, courriel: choix.elements.courriel.value, articles: pris });
			const imprimer = faire('button', { type: 'button', className: 'bouton bouton--doux', textContent: 'Imprimer' });
			imprimer.addEventListener('click', () => print());
			fait.replaceChildren(faire('h2', { className: 'titre-2', textContent: 'C\'est enregistré.' }), faire('p', { textContent: `Commande ${r.reference}, le ${r.quand}.` }), ...r.articles.map((a) => faire('p', { textContent: a })),
				faire('p', { textContent: r.parti ? `L'accusé de réception est parti à ${r.courriel}.` : 'L\'e-mail n\'a pas pu partir : imprimez cette page, elle vaut accusé de réception.' }),
				faire('p', { className: 'doux', textContent: r.adresse ? `Renvoyez l'appareil complet dans les 14 jours : ${r.adresse}.` : 'On vous écrit pour le retour. Vous avez 14 jours pour renvoyer l\'appareil.' }), faire('div', { className: 'renoncer__gestes' }, imprimer));
			aller('fait');
			fait.focus({ preventScroll: true });
		});
	});
});
