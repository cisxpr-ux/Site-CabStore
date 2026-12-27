/** Une date écrite, partout pareille : le jour et le mois prennent la majuscule (Clément, 27/12/2026, 20 h 29). « Mardi 29 Décembre ». Côté serveur : socle/dates.php. */
window.CabDate = (date, options) => date.toLocaleString('fr-FR', options).replace(/(?<!\p{L})\p{Ll}(?=\p{L}{2})/gu, (l) => l.toUpperCase());
