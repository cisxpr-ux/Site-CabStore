/* Dit si chaque magasin est ouvert, à l'heure de Paris, et filtre la page des magasins. */
(() => {
	const JOURS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
	const minutes = (h) => { const [a, b] = h.split(':').map(Number); return a * 60 + (b || 0); };
	const heure = (h) => { const [a, b] = h.split(':'); return `${Number(a)} h${Number(b) ? ` ${b}` : ''}`; };
	const semaine = (texte) => Object.fromEntries(texte.split('\n').map((l) => [l.split(':')[0].trim().toLowerCase(), l.match(/\d{1,2}:\d{2}/g) ?? []]));
	/* Pour qui prépare une venue (modules/outils/lieu.js) : l'heure du magasin, et ses plages d'ouverture en minutes, par jour, dimanche d'abord. */
	window.CabHoraires = {
		maintenant: () => new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Paris' })),
		lire(texte) { const jours = semaine(texte); return JOURS.map((j) => { const h = jours[j.toLowerCase()] ?? [], p = []; for (let i = 0; i + 1 < h.length; i += 2) p.push([minutes(h[i]), minutes(h[i + 1])]); return p; }); },
	};
	const ici = CabHoraires.maintenant();

	function etat(texte) {
		const jours = semaine(texte);
		const maintenant = ici.getHours() * 60 + ici.getMinutes();
		for (let n = 0; n < 8; n += 1) {
			const heures = jours[JOURS[(ici.getDay() + n) % 7].toLowerCase()] ?? [];
			for (let i = 0; i + 1 < heures.length; i += 2) {
				if (n === 0 && maintenant >= minutes(heures[i]) && maintenant < minutes(heures[i + 1])) return { ouvert: true, phrase: 'Ouvert', suite: `Jusqu'à ${heure(heures[i + 1])}` };
				if (n > 0 || maintenant < minutes(heures[i])) return { ouvert: false, phrase: 'Fermé', suite: `Ouvre ${n === 0 ? '' : n === 1 ? 'demain ' : `${JOURS[(ici.getDay() + n) % 7]} `}à ${heure(heures[i])}` };
			}
		}
		return { ouvert: false, phrase: 'Fermé', suite: '' };
	}
	document.querySelectorAll('[data-horaires]').forEach((ligne) => {
		const { ouvert, phrase, suite } = etat(ligne.dataset.horaires);
		ligne.replaceChildren(...[phrase, suite].filter(Boolean).map((mots) => Object.assign(document.createElement('span'), { textContent: mots })));
		ligne.classList.toggle('est-ouvert', ouvert);
	});

	document.querySelectorAll(`.semaine [data-jour=${JOURS[ici.getDay()].toLowerCase()}]`).forEach((j) => { j.classList.add('est-ce-jour'); j.ariaCurrent = 'date'; });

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
