/*
 * La fenêtre « Livraison » : ses rails, et la frise de chaque transporteur. CabLivraison(zone), appelée par fiche.js.
 * Commandé aujourd'hui, le colis arrive entre « de » et « a » jours ouvrés : du lundi au vendredi, sans les jours fériés français.
 */
window.CabLivraison = (zone) => {
	zone.querySelectorAll('.rail').forEach((rail) => rail.addEventListener('click', (e) => { const mot = e.target.closest('button'); if (mot) CabRail(rail, mot); }));
	const plus = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n), cle = (d) => `${d.getMonth() + 1}-${d.getDate()}`;
	/* Pâques, par le calcul de Meeus : les trois lundis et jeudis fériés en dépendent. */
	function paques(an) {
		const a = an % 19, b = Math.floor(an / 100), c = an % 100, d = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30, e = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - d - c % 4) % 7, m = Math.floor((a + 11 * d + 22 * e) / 451), n = d + e - 7 * m + 114;
		return new Date(an, Math.floor(n / 31) - 1, n % 31 + 1);
	}
	const FERIES = ['1-1', '5-1', '5-8', '7-14', '8-15', '11-1', '11-11', '12-25'];
	const ouvre = (d) => d.getDay() % 6 !== 0 && !FERIES.includes(cle(d)) && ![1, 39, 50].some((n) => +plus(paques(d.getFullYear()), n) === +d);
	const apres = (d, n) => { let j = d; for (let r = n; r > 0;) { j = plus(j, 1); if (ouvre(j)) r -= 1; } return j; };
	const maintenant = new Date(), jour = plus(maintenant, 0), dire = (d) => CabDate(d, { day: 'numeric', month: 'long' });
	const cartes = [...zone.querySelectorAll('[data-de]')].map((el) => ({ el, de: apres(jour, Number(el.dataset.de)), a: apres(jour, Number(el.dataset.a)) }));
	const fin = Math.max(...cartes.map((c) => +c.a)), jours = [];
	for (let j = jour; +j <= fin; j = plus(j, 1)) jours.push(j);
	cartes.forEach(({ el, de, a }) => {
		const date = Object.assign(document.createElement('p'), { className: 'transporteurs__date', textContent: `Chez vous du ${de.getMonth() === a.getMonth() ? de.getDate() : dire(de)} au ${dire(a)}` });
		if (el.closest('.transporteurs--relais')) date.textContent = `À retirer du ${dire(de)} au ${dire(a)}`;
		const frise = Object.assign(document.createElement('ol'), { className: 'frise', ariaHidden: 'true' });
		frise.append(...jours.map((j) => {
			const li = document.createElement('li');
			li.className = !ouvre(j) ? 'est-ferme' : j >= de && j <= a ? 'est-arrive' : '';
			li.append(Object.assign(document.createElement('small'), { textContent: 'DLMMJVS'[j.getDay()] }), Object.assign(document.createElement('span'), { textContent: j.getDate() }));
			return li;
		}));
		el.querySelector('.transporteurs__delai').before(date, frise);
	});
};
