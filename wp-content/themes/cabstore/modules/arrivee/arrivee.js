/* Traduit un délai en jours ouvrés par ses dates : ni samedi, ni dimanche, ni jour férié en France. On compte à partir de demain. */
(() => {
	const jour = (annee, mois, n) => new Date(annee, mois, n);
	/* Pâques, par le calcul de Meeus. */
	function paques(a) {
		const g = a % 19, s = Math.floor(a / 100), h = (s - Math.floor(s / 4) - Math.floor((8 * s + 13) / 25) + 19 * g + 15) % 30;
		const i = h - Math.floor(h / 28) * (1 - Math.floor(29 / (h + 1)) * Math.floor((21 - g) / 11)), j = (a + Math.floor(a / 4) + i + 2 - s + Math.floor(s / 4)) % 7;
		const l = i - j, mois = 3 + Math.floor((l + 40) / 44);
		return [mois - 1, l + 28 - 31 * Math.floor(mois / 4)];
	}
	const FIXES = [[0, 1], [4, 1], [4, 8], [6, 14], [7, 15], [10, 1], [10, 11], [11, 25]];
	function chome(d) {
		if (d.getDay() % 6 === 0) return true;
		const a = d.getFullYear(), [mois, n] = paques(a), memes = (e) => e.getMonth() === d.getMonth() && e.getDate() === d.getDate();
		return FIXES.some(([m, q]) => memes(jour(a, m, q))) || [1, 39, 50].some((plus) => memes(jour(a, mois, n + plus)));
	}
	function apres(combien) {
		const d = new Date();
		while (combien > 0) { d.setDate(d.getDate() + 1); if (!chome(d)) combien--; }
		return CabDate(d, { day: 'numeric', month: 'long' });
	}
	function dater() {
		document.querySelectorAll('[data-arrivee]').forEach((bloc) => {
			const [, tot, tard] = bloc.dataset.arrivee.match(/(\d+)\s*(?:à|-|–)\s*(\d+)\s*jours? ouvrés/u) ?? [];
			bloc.querySelector('[data-quand]').textContent = tot ? `Du ${apres(Number(tot))} au ${apres(Number(tard))}` : bloc.dataset.arrivee;
		});
	}
	dater();
	/* WooCommerce refait ces morceaux à chaque changement ; la vitrine le dit par « cab:arrivee ». */
	window.jQuery?.(document.body).on('updated_cart_totals updated_checkout', dater);
	document.addEventListener('cab:arrivee', dater);
})();
