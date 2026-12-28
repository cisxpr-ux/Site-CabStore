/** Une date écrite, partout pareille : le jour et le mois prennent la majuscule (Clément, 27/12/2026, 20 h 29). « Mardi 29 Décembre ». Côté serveur : socle/dates.php. */
window.CabDate = (date, options) => date.toLocaleString('fr-FR', options).replace(/(?<!\p{L})\p{Ll}(?=\p{L}{2})/gu, (l) => l.toUpperCase());

/** Un jour férié français : les huit dates fixes, puis le lundi de Pâques, l'Ascension et le lundi de Pentecôte (Pâques par le calcul de Meeus). La livraison et la venue au magasin le demandent. */
window.CabFerie = (jour) => {
	const an = jour.getFullYear(), a = an % 19, b = Math.floor(an / 100), c = an % 100, d = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30, e = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - d - c % 4) % 7, m = Math.floor((a + 11 * d + 22 * e) / 451), n = d + e - 7 * m + 114;
	const meme = (x) => x.getMonth() === jour.getMonth() && x.getDate() === jour.getDate();
	return ['1-1', '5-1', '5-8', '7-14', '8-15', '11-1', '11-11', '12-25'].includes(`${jour.getMonth() + 1}-${jour.getDate()}`) || [1, 39, 50].some((k) => meme(new Date(an, Math.floor(n / 31) - 1, n % 31 + 1 + k)));
};
