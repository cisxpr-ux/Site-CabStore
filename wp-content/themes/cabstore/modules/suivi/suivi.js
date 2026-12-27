/* Ouvre un dossier avec son code et son contact, le garde ouvert dans cet onglet, le relit quand on y revient, et envoie la réponse au devis. */
document.querySelectorAll('[data-suivi]').forEach((page) => {
	const { suivi: route, jeton, dossier } = page.dataset;
	const form = page.querySelector('.suivi__form');
	const entree = page.querySelector('.suivi__entree');
	const place = page.querySelector('[data-dossier-ouvert]');
	const magasin = page.querySelector('[data-magasin-pret]');
	const MEMOIRE = 'cab-suivi';
	const memoire = { lire: () => { try { return JSON.parse(sessionStorage.getItem(MEMOIRE)); } catch { return null; } }, garder: (v) => { try { sessionStorage.setItem(MEMOIRE, JSON.stringify(v)); } catch { /* navigation privée : on s'en passe */ } }, vider: () => { try { sessionStorage.removeItem(MEMOIRE); } catch { /* idem */ } } };
	let cles = dossier ? { dossier } : null;

	async function demander(quoi, corps) {
		const retour = await fetch(route + quoi, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(jeton && { 'X-WP-Nonce': jeton }) }, body: JSON.stringify(corps) });
		const { html, message } = await retour.json();
		if (!retour.ok) throw Object.assign(new Error(message), { statut: retour.status });
		return html;
	}

	/* La carte du magasin, déjà vivante (modules/magasins), va à sa place, ou retourne attendre. */
	function poserMagasin() {
		const ici = place.querySelector('[data-place-magasin]');
		if (!magasin) return;
		magasin.hidden = !ici;
		(ici ?? page).append(magasin);
	}
	function vider() { page.append(...[magasin].filter(Boolean)); place.replaceChildren(); poserMagasin(); }
	function montrer(html) {
		vider();
		place.innerHTML = html;
		place.hidden = false;
		poserMagasin();
		if (dossier) return;
		entree.hidden = true;
		const autre = Object.assign(document.createElement('button'), { type: 'button', className: 'lien suivi__autre', textContent: 'Suivre un autre appareil' });
		autre.addEventListener('click', () => { memoire.vider(); cles = null; vider(); place.hidden = true; entree.hidden = false; form.reset(); form.elements.code.focus(); });
		place.append(autre);
	}
	if (dossier) poserMagasin();
	async function ouvrir(avec) {
		const html = await demander('', avec);
		cles = avec;
		memoire.garder(avec);
		montrer(html);
	}

	if (form) {
		const erreur = form.querySelector('.suivi__erreur');
		const bouton = form.querySelector('.bouton');
		const essayer = async (avec) => {
			bouton.disabled = true;
			erreur.textContent = '';
			try { await ouvrir(avec); scrollTo({ top: 0 }); place.focus({ preventScroll: true }); } catch (panne) { erreur.textContent = panne.statut ? panne.message : 'Pas de réponse. Réessayez.'; if (panne.statut) memoire.vider(); }
			bouton.disabled = false;
		};
		form.addEventListener('submit', (e) => { e.preventDefault(); essayer({ code: form.elements.code.value, contact: form.elements.contact.value }); });
		/* Le code venu d'un e-mail (« #CAB-… ») se pose dans le champ et quitte l'adresse. */
		const venu = location.hash.match(/^#(CAB-\w{4}-\w{4})$/i)?.[1];
		/* David scanne le QR code du client : son dossier s'ouvre dans l'atelier. */
		if (venu && page.dataset.atelier) { location.replace(page.dataset.atelier + venu); return; }
		if (venu) { history.replaceState(null, '', location.pathname); form.elements.code.value = venu; form.elements.contact.focus(); }
		addEventListener('hashchange', () => { if (location.hash.startsWith('#CAB-')) location.reload(); });
		const garde = memoire.lire();
		if (garde && (!venu || venu === garde.code)) essayer(garde);
	}

	/* La venue : on choisit une autre heure, ou on annule (modules/venue). */
	place.addEventListener('click', (e) => {
		const carte = e.target.closest('.carte-venue'), ouvrir = e.target.closest('[data-venue-changer]'), annuler = e.target.closest('[data-venue]');
		if (!carte || (!ouvrir && !annuler)) return;
		const envoyer = async (quand) => {
			try { montrer(await demander('/venue', { ...cles, quand })); } catch (panne) { carte.querySelector('.suivi__erreur').textContent = panne.statut ? panne.message : 'Pas de réponse. Réessayez.'; }
		};
		if (annuler) { envoyer(''); return; }
		const valider = Object.assign(document.createElement('button'), { type: 'button', className: 'bouton', textContent: 'Valider', disabled: true });
		let quand = '';
		const choix = CabVenue({ horaires: ouvrir.dataset.horaires, depart: 'jour', change: (v) => { quand = v; valider.disabled = !v; } });
		valider.addEventListener('click', () => { valider.disabled = true; envoyer(quand); });
		ouvrir.closest('.gestes').replaceWith(choix, valider);
	});

	place.addEventListener('click', async (e) => {
		const bouton = e.target.closest('[data-reponse]');
		if (!bouton) return;
		const fenetre = bouton.closest('dialog');
		bouton.disabled = true;
		try {
			const html = await demander('/reponse', { ...cles, reponse: bouton.dataset.reponse });
			fenetre.close();
			montrer(html);
			scrollTo({ top: 0, behavior: 'smooth' });
		} catch (panne) { fenetre.querySelector('.suivi__erreur').textContent = panne.statut ? panne.message : 'Pas de réponse. Réessayez.'; bouton.disabled = false; }
	});

	/* De retour sur l'onglet : on relit, sauf au milieu d'une réponse. */
	document.addEventListener('visibilitychange', async () => {
		if (document.hidden || !cles || page.querySelector('dialog[open]')) return;
		try { montrer(await demander('', cles)); } catch { /* hors ligne : ce qui est affiché reste */ }
	});
});
