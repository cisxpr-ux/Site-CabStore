/* Note chaque fiche ouverte, sur sa page ou par-dessus une autre (modules/apercu), et montre les précédentes à l'accueil. Rien n'est gardé sans accord ; un accord retiré efface tout. */
(() => {
	const CLE = 'cab-vus';
	const lire = () => { try { return JSON.parse(localStorage.getItem(CLE)) ?? []; } catch { return []; } };
	/* Leurs noms d'adresse, le dernier d'abord ; rien sans accord (l'écran des rayons en fait une ligne). */
	window.CabVus = { get noms() { return CabCookies.permis('vus') ? lire() : []; } };
	function noter() {
		if (!CabCookies.permis('vus') || !location.href.startsWith(CAB_VUS.base)) return;
		const nom = location.href.slice(CAB_VUS.base.length).split(/[/?#]/)[0];
		if (nom) try { localStorage.setItem(CLE, JSON.stringify([nom, ...lire().filter((n) => n !== nom)].slice(0, CAB_VUS.max))); } catch { /* Navigation privée : rien n'est gardé. */ }
	}
	noter();
	addEventListener('popstate', noter);
	/* L'aperçu change l'adresse pendant le clic : on la lit juste après. */
	document.addEventListener('click', () => setTimeout(noter));
	document.addEventListener('cab:cookies', (e) => { if (e.detail.vus) noter(); else try { localStorage.removeItem(CLE); } catch { /* Rien n'y était. */ } });

	const zone = document.querySelector('[data-vus]'), noms = lire();
	if (!zone || !noms.length || !CabCookies.permis('vus')) return;
	fetch(`${CAB_VUS.adresse}${CAB_VUS.adresse.includes('?') ? '&' : '?'}noms=${noms.join(',')}`).then((r) => (r.ok ? r.json() : { html: '' })).then(({ html }) => {
		zone.querySelector('.bande').innerHTML = html ?? '';
		zone.hidden = !html;
	}).catch(() => {});
})();
