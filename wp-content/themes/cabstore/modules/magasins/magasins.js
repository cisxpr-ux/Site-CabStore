/* Dit si chaque magasin est ouvert, à l'heure de Paris, et filtre la page des magasins. */
(() => {
	const JOURS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
	const ici = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Paris' }));
	const minutes = (h) => { const [a, b] = h.split(':').map(Number); return a * 60 + (b || 0); };
	const heure = (h) => { const [a, b] = h.split(':'); return `${Number(a)} h${Number(b) ? ` ${b}` : ''}`; };

	function etat(texte) {
		const semaine = Object.fromEntries(texte.split('\n').map((l) => [l.split(':')[0].trim().toLowerCase(), l.match(/\d{1,2}:\d{2}/g) ?? []]));
		const maintenant = ici.getHours() * 60 + ici.getMinutes();
		for (let n = 0; n < 8; n += 1) {
			const heures = semaine[JOURS[(ici.getDay() + n) % 7].toLowerCase()] ?? [];
			for (let i = 0; i + 1 < heures.length; i += 2) {
				if (n === 0 && maintenant >= minutes(heures[i]) && maintenant < minutes(heures[i + 1])) return { ouvert: true, phrase: `Ouvert jusqu'à ${heure(heures[i + 1])}` };
				if (n > 0 || maintenant < minutes(heures[i])) return { ouvert: false, phrase: `Fermé, ouvre ${n === 0 ? '' : n === 1 ? 'demain ' : `${JOURS[(ici.getDay() + n) % 7]} `}à ${heure(heures[i])}` };
			}
		}
		return { ouvert: false, phrase: 'Fermé' };
	}
	document.querySelectorAll('[data-horaires]').forEach((ligne) => {
		const { ouvert, phrase } = etat(ligne.dataset.horaires);
		ligne.textContent = phrase;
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
