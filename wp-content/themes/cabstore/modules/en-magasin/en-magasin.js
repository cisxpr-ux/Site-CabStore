/** En magasin : trier les étagères d'un toucher ou d'un mot, choisir un exemplaire, l'acheter ou le faire garder à son heure (modules/venue). */
document.querySelectorAll('[data-en-magasin]').forEach((page) => {
	const simple = (t) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim(), champ = page.querySelector('[type=search]'), articles = [...page.querySelectorAll('.article')], etageres = [...page.querySelectorAll('.etagere-magasin')], tri = { rayon: '', marque: '' };
	function trier() {
		const mots = simple(champ.value).split(/\s+/).filter(Boolean);
		articles.forEach((a) => { a.hidden = Boolean((tri.rayon && a.closest('.etagere-magasin').dataset.rayon !== tri.rayon) || (tri.marque && a.dataset.marque !== tri.marque) || !mots.every((m) => a.dataset.texte.includes(m))); });
		etageres.forEach((e) => {
			const places = e.querySelectorAll('.article:not([hidden])').length;
			e.hidden = !places;
			e.style.setProperty('--places', Math.min(5, places));
		});
		page.querySelector('.en-magasin__rien').hidden = etageres.some((e) => !e.hidden);
	}
	champ.addEventListener('input', trier);
	page.querySelectorAll('[data-tri]').forEach((rang) => rang.addEventListener('click', (e) => {
		const b = e.target.closest('button');
		if (!b) return;
		tri[rang.dataset.tri] = b.dataset.valeur;
		[...rang.children].forEach((x) => { x.ariaPressed = String(x === b); });
		trier();
	}));

	/* Un exemplaire choisi allume les deux gestes. */
	const garder = page.querySelector('#garder'), form = garder.querySelector('form'), erreur = garder.querySelector('.garder__erreur');
	let version = null, quand = '';
	page.querySelectorAll('.fenetre--article').forEach((f) => {
		const lignes = [...f.querySelectorAll('[data-version]')], reserver = f.querySelector('[data-garder]'), acheter = f.querySelector('[data-acheter]');
		const choisir = (l) => {
			lignes.forEach((x) => { x.ariaPressed = String(x === l); });
			version = { id: l.dataset.version, nom: f.querySelector('h2').textContent, dit: l.dataset.dit, prix: l.dataset.prix };
			reserver.disabled = false;
			acheter.classList.remove('disabled');
			acheter.href = l.dataset.lien;
		};
		lignes.forEach((l) => l.addEventListener('click', () => choisir(l)));
		if (lignes.length === 1) choisir(lignes[0]);
		reserver.addEventListener('click', () => {
			choisir(lignes.find((l) => l.ariaPressed === 'true'));
			f.close();
			form.hidden = false;
			garder.querySelector('.garder__fini')?.remove();
			garder.querySelector('.garder__quoi strong').textContent = version.nom;
			garder.querySelector('.garder__quoi span').textContent = [version.dit, version.prix].filter(Boolean).join(', ');
			quand = '';
			garder.querySelector('.garder__quand').replaceChildren(CabVenue({ horaires: page.dataset.horairesBruts, depart: 'jour', change: (v) => { quand = v; } }));
			garder.showModal();
		});
	});
	form.addEventListener('submit', async (e) => {
		e.preventDefault();
		if (!quand) { erreur.textContent = 'Choisissez votre heure.'; garder.querySelector('.garder__quand').scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
		const envoi = form.querySelector('.bouton');
		envoi.disabled = true;
		erreur.textContent = '';
		try {
			const recu = await fetch(page.dataset.enMagasin, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...Object.fromEntries(new FormData(form)), version: version.id, quand }) }), corps = await recu.json();
			if (!recu.ok) throw new Error(corps.message);
			const fini = document.createElement('div');
			fini.className = 'garder__fini';
			for (const [balise, texte] of [['strong', 'C\'est demandé.'], ['p', corps.quand ?? ''], ['p', corps.message ?? 'On vérifie, puis on vous confirme par téléphone.']]) if (texte) fini.append(Object.assign(document.createElement(balise), { textContent: texte }));
			form.hidden = true;
			garder.append(fini);
		} catch (panne) { erreur.textContent = panne.message || 'La demande n\'est pas partie. Réessayez.'; }
		envoi.disabled = false;
	});
});
