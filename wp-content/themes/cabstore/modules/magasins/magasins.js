/* Pose la pancarte de chaque magasin, « Ouvert », « Fermé » ou « Absent », à l'heure de Paris, et filtre la page des magasins. */
(() => {
	const JOURS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
	const minutes = (h) => { const [a, b] = h.split(':').map(Number); return a * 60 + (b || 0); };
	const semaine = (texte) => Object.fromEntries(texte.split('\n').map((l) => [l.split(':')[0].trim().toLowerCase(), l.match(/\d{1,2}:\d{2}/g) ?? []]));
	/* Pour qui prépare une venue (modules/outils/lieu.js) : l'heure du magasin, et ses plages d'ouverture en minutes, par jour, dimanche d'abord. */
	window.CabHoraires = {
		maintenant: () => new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Paris' })),
		lire(texte) { const jours = semaine(texte); return JOURS.map((j) => { const h = jours[j.toLowerCase()] ?? [], p = []; for (let i = 0; i + 1 < h.length; i += 2) p.push([minutes(h[i]), minutes(h[i + 1])]); return p; }); },
	};
	const ici = CabHoraires.maintenant();

	const maintenant = ici.getHours() * 60 + ici.getMinutes();
	document.querySelectorAll('.pancarte').forEach((p) => {
		const ouvert = CabHoraires.lire(p.dataset.horaires)[ici.getDay()].some(([de, a]) => maintenant >= de && maintenant < a);
		const [mot, image] = 'absent' in p.dataset ? ['Absent', p.dataset.parti] : ouvert ? ['Ouvert', p.dataset.ouvert] : ['Fermé', p.dataset.ferme];
		p.replaceChildren(Object.assign(new Image(960, 874), { src: image, alt: mot }));
	});

	/* Les horaires partent d'aujourd'hui, chaque jour à sa date ; un jour férié, on appelle avant de venir. */
	document.querySelectorAll('.semaine').forEach((liste) => {
		for (let n = 0; n < 7; n += 1) {
			const jour = new Date(ici.getFullYear(), ici.getMonth(), ici.getDate() + n), l = liste.querySelector(`[data-jour=${JOURS[jour.getDay()].toLowerCase()}]`);
			if (!l) continue;
			liste.append(l);
			l.querySelector('time').textContent = `${jour.getDate()} ${CabDate(jour, { month: 'short' }).replace('.', '')}`;
			if (!n) { l.classList.add('est-ce-jour'); l.ariaCurrent = 'date'; l.firstElementChild.textContent = 'Aujourd\'hui'; }
			if (CabFerie(jour) && l.querySelector('i')) { l.querySelectorAll(':scope > span').forEach((s) => s.remove()); l.append(Object.assign(document.createElement('span'), { className: 'doux', textContent: 'Férié, appelez' })); }
		}
	});

	const page = document.querySelector('[data-magasins]');
	const mots = page?.querySelector('[type=search]');
	if (!mots) return;
	const cartes = [...page.querySelectorAll('.magasin')];
	let zone = '';
	function trier() {
		cartes.forEach((c) => { c.hidden = (zone && c.dataset.ville !== zone) || !c.dataset.texte.includes(mots.value.trim().toLowerCase()); });
		page.querySelector('[data-rien]').hidden = cartes.some((c) => !c.hidden);
	}
	mots.addEventListener('input', trier);
	page.addEventListener('click', (e) => {
		const bouton = e.target.closest('[data-zone]');
		if (!bouton) return;
		zone = bouton.dataset.zone;
		CabRail(bouton.parentElement, bouton);
		trier();
	});
})();
