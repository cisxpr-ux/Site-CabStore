/*
 * Le geste de l'ordinateur, joué comme un film : son écran se vide, passe au noir, puis il se met droit de face et se ferme ; en remontant, à l'envers (Clément, 27/12/2026, 1 h 04 : « comme un vrai clip »).
 *   const geste = CabGeste(toile, fixe)     fixe : l'image du repos, avec ses cartes ; elle reste tant que les premières poses ne sont pas là
 *   geste.montrer(parti, nuit, k)           parti : ses cartes l'ont quitté ; nuit : de 0, l'écran violet, à 1, l'écran noir ; k : de 0, ouvert de biais, à 1, fermé de face
 * Les poses sont prises dans sa scène 3D (outils/ordinateur). Elles restent en fichiers : seules les quelques-unes qui viennent sont ouvertes d'avance, hors du fil de la page, et refermées après.
 */
window.CabGeste = (toile, fixe) => {
	const POSES = 54, AVANCE = 8, plume = toile.getContext('2d'), fichiers = [], ouvertes = new Map();
	const petit = toile.offsetWidth * Math.min(devicePixelRatio, 2) < 1000 ? '-petit' : '', nom = (n) => (typeof n === 'number' ? String(n).padStart(2, '0') : n);
	const lire = async (n) => (await fetch(`${toile.dataset.poses}${nom(n)}${petit}.webp?ver=${toile.dataset.version}`)).blob();
	let vide = null, noir = null, derniere = 0, vu = '', demande = [false, 0, 0];

	async function charger() {
		[vide, noir] = await Promise.all((await Promise.all(['vide', 0].map(lire))).map((b) => createImageBitmap(b)));
		toile.width = vide.width; toile.height = vide.height;
		peindre();
		for (let n = 1; n <= POSES; n += 6) await Promise.all(Array.from({ length: Math.min(6, POSES - n + 1) }, async (_, i) => { fichiers[n + i] = await lire(n + i); }));
		peindre();
	}
	/* Les poses qui viennent s'ouvrent, celles qui sont loin se referment. */
	function preparer(n, sens) {
		for (let i = 0; i <= AVANCE; i += 1) {
			const m = n + i * sens;
			if (m < 1 || m > POSES || !fichiers[m] || ouvertes.has(m)) continue;
			ouvertes.set(m, null);
			createImageBitmap(fichiers[m]).then((image) => { if (ouvertes.has(m)) { ouvertes.set(m, image); if (m === Math.round(demande[2] * POSES)) peindre(); } else image.close(); }, () => ouvertes.delete(m));
		}
		for (const [m, image] of ouvertes) if (Math.abs(m - n) > AVANCE + 2) { image?.close(); ouvertes.delete(m); }
	}
	const poser = (image, voile = 1) => { plume.globalAlpha = voile; plume.drawImage(image, 0, 0, toile.width, toile.height); };
	function peindre() {
		const [parti, nuit, k] = demande;
		toile.hidden = !parti || !vide;
		fixe.style.visibility = toile.hidden ? '' : 'hidden';
		if (!vide) return;
		const n = Math.round(k * POSES);
		preparer(n, n < derniere || n === POSES ? -1 : 1);
		derniere = n;
		const image = ouvertes.get(n), fait = n ? `${n}` : `n${nuit.toFixed(2)}`;
		if (toile.hidden || fait === vu || (n && !image)) return;
		vu = fait;
		plume.globalAlpha = 1;
		plume.clearRect(0, 0, toile.width, toile.height);
		if (n) { poser(image); return; }
		if (nuit < 1) poser(vide);
		if (nuit > 0) poser(noir, nuit);
	}
	const calme = () => (window.requestIdleCallback ?? ((f) => setTimeout(f, 300)))(() => charger().catch(() => {}), { timeout: 1500 });
	if (document.readyState === 'complete') calme(); else addEventListener('load', calme, { once: true });
	return { montrer(...quoi) { demande = quoi; peindre(); } };
};
