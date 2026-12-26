/*
 * Le jeu de Cab : le seul fichier que la page charge. Tout le reste (styles, moteur, images) n'arrive qu'au premier « Jouer ».
 *   window.CabJeu({ wokp })   ouvre la fenêtre ; wokp : « rush », « mvleon », « domi », « kord », « riese » ou « purple » pour partir tout de suite avec lui, sinon l'accueil
 *   <button data-jouer>        fait pareil ; data-jouer="rush" part tout de suite
 */
(() => {
	const fenetre = document.getElementById('cab-jeu'); if (!fenetre) return;
	const donnees = JSON.parse(fenetre.dataset.jeu), dire = (mot) => { fenetre.querySelector('[data-jeu-attente]').textContent = mot; };
	let monter = null, partie = null;
	const image = (src) => new Promise((fini, rate) => { const im = new Image(); im.onload = () => im.decode().then(() => fini(im), () => fini(im)); im.onerror = rate; im.src = src; });
	const fiche = async (src) => { const r = await fetch(src); if (!r.ok) throw new Error(src); return r.json(); };
	/* Les pièces d'un WoKp : une seule fois, quand on en a besoin. */
	const pantins = {}, attendus = {}, apporter = (cle) => attendus[cle] ??= Promise.all([image(donnees.pantins[cle].image), fiche(donnees.pantins[cle].fiche)]).then(([im, f]) => { pantins[cle] = { image: im, fiche: f }; }, (e) => { delete attendus[cle]; throw e; });
	const tout = async (liste, faire) => Object.fromEntries(await Promise.all(Object.entries(liste).map(async ([nom, src]) => [nom, await faire(src)])));
	async function charger() {
		const [images, objets] = await Promise.all([tout(donnees.images, image), fiche(donnees.objets), ...donnees.wokps.filter((w) => !w.photo).map((w) => apporter(w.cle)), (async () => { for (const src of donnees.scripts) await window.CabApporter(src); })()]);
		partie = window.CabJeuPartie(fenetre, donnees, images, objets, pantins, apporter); window.CabJeu.partie = partie;
	}
	const style = () => new Promise((fini) => { document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: donnees.style, onload: fini, onerror: fini })); });
	window.CabJeu = async ({ wokp = '' } = {}) => {
		if (fenetre.open) return;
		await (style.fait ??= style());
		fenetre.showModal(); dire(donnees.textes.attente);
		try { await (monter ??= charger()); } catch { monter = null; dire(donnees.textes.rate); return; }
		dire(''); if (fenetre.open) partie.ouvrir(wokp);
	};
	fenetre.addEventListener('close', () => { fenetre.querySelectorAll('.cab-fiche').forEach((f) => f.remove()); partie?.arreter(); });
	document.addEventListener('click', (e) => { const b = e.target.closest('[data-jouer]'); if (b) { e.preventDefault(); window.CabJeu({ wokp: b.dataset.jouer }); } });
})();
