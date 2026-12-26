/* Mon compte : chaque formulaire « data-geste » part vers la route du compte ; sa réponse dit quoi montrer. */
(() => {
	/* La rubrique ouverte est à l'écran, sans faire bouger la page. */
	const barre = document.querySelector('.rubriques');
	const ouverte = barre?.querySelector('[aria-current]');
	if (ouverte) barre.scrollLeft = ouverte.offsetLeft - (barre.clientWidth - ouverte.offsetWidth) / 2;

	const page = document.querySelector('[data-profil]');
	const mot = document.querySelector('[data-dit]');
	const dire = (texte) => {
		mot.textContent = texte;
		mot.hidden = !texte;
		if (texte && mot.getBoundingClientRect().top < 0) mot.scrollIntoView({ block: 'center' });
	};
	const fenetre = (id) => document.getElementById(id);
	const fermer = () => page.querySelectorAll('dialog[open]').forEach((d) => d.close());
	/* Un geste sensible attend la preuve : on le garde, et il repart dès qu'elle est donnée. */
	let attente = null;

	async function envoyer(geste, corps, form) {
		const r = await fetch(CAB_COMPTE.gestes + geste, { method: 'POST', headers: { 'X-WP-Nonce': CAB_COMPTE.jeton }, body: corps });
		const dit = await r.json();
		if (!r.ok) throw new Error(dit.message);
		if (dit.preuve) {
			attente = { geste, corps };
			fermer();
			const la = fenetre(`profil-preuve-${dit.preuve}`);
			la.querySelector('[name=pour]').value = dit.pour;
			la.showModal();
			return;
		}
		if (dit.prouve) {
			const suite = attente;
			attente = null;
			if (suite) await envoyer(suite.geste, suite.corps, form);
			return;
		}
		if (dit.vers) { location.href = dit.vers; return; }
		page.innerHTML = dit.html;
		dire(dit.dit ?? '');
		if (dit.ouvre) fenetre(dit.ouvre).showModal();
		if (dit.codes) {
			fenetre('profil-codes').querySelector('[data-codes]').replaceChildren(...dit.codes.map((c) => Object.assign(document.createElement('li'), { textContent: c })));
			fenetre('profil-codes').showModal();
		}
	}

	page?.addEventListener('submit', async (e) => {
		const form = e.target;
		if (!form.dataset.geste) return;
		e.preventDefault();
		if (form.dataset.parti) return;
		form.dataset.parti = '1';
		const erreur = form.querySelector('[role=alert]');
		if (erreur) erreur.textContent = '';
		try { await envoyer(form.dataset.geste, new FormData(form), form); } catch (rate) {
			const texte = rate instanceof TypeError || !rate.message ? 'Le site ne répond pas. Réessayez.' : rate.message;
			/* Un geste repris après la preuve parle dans sa propre fenêtre, qui est fermée : la page le dit. */
			if (erreur && form.closest('dialog').open && attente === null && form.dataset.geste !== 'preuve') erreur.textContent = texte;
			else if (erreur && form.dataset.geste === 'preuve' && attente) erreur.textContent = texte;
			else { fermer(); dire(texte); }
			form.querySelectorAll('[data-part-seul]').forEach((c) => { c.checked = c.defaultChecked; });
			form.querySelectorAll('[data-code]').forEach((c) => { c.value = ''; });
		}
		delete form.dataset.parti;
	});
	/* Un interrupteur part tout seul. S'il faut une preuve et qu'elle ne vient pas, il revient où il était. */
	page?.addEventListener('change', (e) => { if (e.target.matches('[data-part-seul]')) e.target.form.requestSubmit(); });
	page?.addEventListener('close', (e) => {
		if (!e.target.id.startsWith('profil-preuve')) return;
		page.querySelectorAll('[data-part-seul]').forEach((c) => { c.checked = c.defaultChecked; });
	}, true);

	document.addEventListener('click', async (e) => {
		const bouton = e.target.closest('[data-copier=codes], [data-copier=lien]');
		if (!bouton) return;
		const texte = bouton.dataset.copier === 'lien' ? bouton.previousElementSibling.value : [...document.querySelectorAll('[data-codes] li')].map((l) => l.textContent).join('\n');
		await navigator.clipboard.writeText(texte);
		bouton.textContent = 'Copié';
	});
})();
