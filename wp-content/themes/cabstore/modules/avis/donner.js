/* Donner son avis : les étoiles, les photos (réduites ici avant de partir), l'envoi, puis l'article suivant. */
(() => {
	const page = document.querySelector('.donner');
	if (!page) return;
	const MAX = Number(page.dataset.photos);
	const COTE = 1400;
	const photos = new WeakMap();

	page.addEventListener('change', (e) => {
		const carte = e.target.closest('.donner__carte');
		if (e.target.name === 'note') {
			const mot = carte.querySelector('.donner__mot');
			mot.textContent = e.target.dataset.mot;
			mot.classList.add('est-dit');
			carte.querySelector('.donner__suite').hidden = false;
		}
		if (e.target.type === 'file') ajouter(carte, e.target);
	});

	function dire(carte, texte) {
		const erreur = carte.querySelector('.donner__erreur');
		erreur.textContent = texte;
		erreur.hidden = !texte;
	}

	/* Redessinée ici, une photo de téléphone passe de plusieurs Mo à quelques centaines de Ko, et perd déjà sa position. */
	async function reduire(fichier) {
		const image = await createImageBitmap(fichier, { imageOrientation: 'from-image' });
		const taux = Math.min(1, COTE / Math.max(image.width, image.height));
		const toile = Object.assign(document.createElement('canvas'), { width: Math.round(image.width * taux), height: Math.round(image.height * taux) });
		const encre = toile.getContext('2d');
		encre.fillStyle = 'white';
		encre.fillRect(0, 0, toile.width, toile.height);
		encre.drawImage(image, 0, 0, toile.width, toile.height);
		image.close();
		return new Promise((fini, rate) => { toile.toBlob((b) => (b ? fini(b) : rate()), 'image/jpeg', .85); });
	}

	async function ajouter(carte, champ) {
		const gardees = photos.get(carte) ?? new Map();
		photos.set(carte, gardees);
		const choisies = [...champ.files];
		champ.value = '';
		dire(carte, '');
		for (const fichier of choisies.slice(0, MAX - gardees.size)) {
			try {
				const legere = await reduire(fichier);
				const adresse = URL.createObjectURL(legere);
				const vignette = Object.assign(document.createElement('button'), { type: 'button', className: 'donner__photo' });
				vignette.setAttribute('aria-label', 'Retirer cette photo');
				vignette.append(Object.assign(new Image(), { alt: '', src: adresse }), page.querySelector('template').content.cloneNode(true));
				vignette.addEventListener('click', () => { gardees.delete(vignette); URL.revokeObjectURL(adresse); vignette.remove(); champ.parentElement.hidden = false; });
				gardees.set(vignette, legere);
				champ.parentElement.before(vignette);
			} catch (erreur) {
				dire(carte, 'Cette photo ne se lit pas. Essayez en JPG ou en PNG.');
			}
		}
		champ.parentElement.hidden = gardees.size >= MAX;
	}

	page.addEventListener('submit', async (e) => {
		e.preventDefault();
		const carte = e.target;
		const bouton = carte.querySelector('.bouton');
		const envoi = new FormData(carte);
		envoi.append('cle', page.dataset.cle);
		envoi.append('ligne', carte.dataset.ligne);
		[...(photos.get(carte)?.values() ?? [])].forEach((p, n) => envoi.append('photos[]', p, `photo-${n + 1}.jpg`));
		bouton.disabled = true;
		dire(carte, '');
		try {
			const r = await fetch(page.dataset.envoi, { method: 'POST', body: envoi, headers: page.dataset.jeton ? { 'X-WP-Nonce': page.dataset.jeton } : {} });
			if (!r.ok) {
				const { message } = await r.json().catch(() => ({}));
				throw new Error(message || 'Votre avis n\'est pas parti. Réessayez.');
			}
			suivre(carte);
		} catch (erreur) {
			dire(carte, erreur instanceof TypeError ? 'Pas de réseau. Réessayez.' : erreur.message);
			bouton.disabled = false;
		}
	});

	/* L'article suivant de la commande, ou le merci. */
	function suivre(carte) {
		const suite = carte.nextElementSibling;
		carte.remove();
		suite.hidden = false;
		page.querySelector('.titre-1').hidden = !suite.matches('form');
		if (!suite.matches('form')) suite.focus({ preventScroll: true });
		scrollTo({ top: 0, behavior: 'smooth' });
	}
})();
