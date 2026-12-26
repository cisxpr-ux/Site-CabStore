/* Nos outils : l'éventail se passe au doigt, au clavier ou par son nom . */
document.querySelectorAll('[data-outils]').forEach((boite) => {
	const main = boite.querySelector('.outils__main');
	const cartes = [...main.children];
	const noms = [...boite.querySelectorAll('.outils__noms button')];
	let devant = 0;

	function poser(n) {
		devant = (n + cartes.length) % cartes.length;
		cartes.forEach((carte, i) => {
			const ecart = (i - devant + cartes.length) % cartes.length;
			carte.style.setProperty('--place', ecart === cartes.length - 1 ? -1 : ecart);
			carte.style.setProperty('--tire', '0px');
			carte.style.setProperty('--tourne', '0deg');
			carte.inert = ecart > 0;
		});
		noms.forEach((b, i) => b.setAttribute('aria-pressed', i === devant));
	}
	noms.forEach((b, i) => b.addEventListener('click', () => poser(i)));

	/* Le doigt emmène la carte du dessus ; lâchée assez loin, ou lancée, la suivante passe devant. */
	let depart = null;
	main.addEventListener('pointerdown', (e) => { if (e.button === 0) depart = { x: e.clientX, quand: e.timeStamp, loin: 0 }; });
	main.addEventListener('pointermove', (e) => {
		if (!depart) return;
		depart.loin = e.clientX - depart.x;
		if (Math.abs(depart.loin) < 6 && !main.classList.contains('est-tire')) return;
		if (!main.classList.contains('est-tire')) { main.classList.add('est-tire'); main.setPointerCapture(e.pointerId); }
		cartes[devant].style.setProperty('--tire', `${depart.loin}px`);
		cartes[devant].style.setProperty('--tourne', `${depart.loin / 22}deg`);
	});
	const lacher = (e) => {
		if (!depart) return;
		const { loin, quand } = depart;
		const lance = Math.abs(loin) / (e.timeStamp - quand) > .45 && Math.abs(loin) > 24;
		const tire = main.classList.contains('est-tire');
		depart = null;
		main.classList.remove('est-tire');
		if (tire) { poser(e.type === 'pointerup' && (lance || Math.abs(loin) > 70) ? devant - Math.sign(loin) : devant); return; }
		/* Une voisine touchée passe devant : elle est inerte, on la reconnaît à sa place. */
		if (e.type !== 'pointerup' || e.target.closest('.outil')) return;
		const { left, right } = cartes[devant].getBoundingClientRect();
		if (e.clientX < left) poser(devant - 1);
		if (e.clientX > right) poser(devant + 1);
	};
	main.addEventListener('pointerup', lacher);
	main.addEventListener('pointercancel', lacher);
	/* Un glissement n'ouvre pas le lien qui se trouvait sous le doigt, et une image ne se détache pas. */
	let glisse = false;
	main.addEventListener('pointerup', (e) => { glisse = Boolean(e.target.closest) && main.hasPointerCapture(e.pointerId); }, true);
	main.addEventListener('click', (e) => { if (glisse) { e.preventDefault(); glisse = false; } }, true);
	main.addEventListener('dragstart', (e) => e.preventDefault());

	poser(0);
});

/* Le tiroir des modèles : tout est là dès l'ouverture, le champ ne fait que trier. */
(() => {
	const tiroir = document.getElementById('modeles');
	const { modeles, tarifs, pages } = JSON.parse(tiroir.dataset.donnees);
	const champ = tiroir.querySelector('input');
	const corps = tiroir.querySelector('[data-liste]');
	const DIRE = { reprise: [(n) => `Jusqu'à ${n} €`, () => 'À estimer'], reparation: [(n) => `Dès ${n} €`, () => 'Sur devis'] };
	const creer = (balise, reglages, ...enfants) => { const e = Object.assign(document.createElement(balise), reglages); e.append(...enfants); return e; };
	const ligne = (outil, nom, choix = {}) => {
		const adresse = new URL(pages[outil]);
		Object.entries(choix).forEach(([cle, valeur]) => adresse.searchParams.set(cle, valeur));
		const prix = tarifs[outil][nom.toLowerCase()];
		return creer('a', { className: 'modele-ligne', href: adresse }, creer('strong', { textContent: nom }), creer('span', { className: prix ? '' : 'doux petit', textContent: DIRE[outil][prix ? 0 : 1](prix) }));
	};
	let autre;

	function trier() {
		const mots = champ.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
		let reste = 0;
		corps.querySelectorAll('section').forEach((groupe) => {
			const lignes = [...groupe.querySelectorAll('a')];
			lignes.forEach((l) => { l.hidden = !mots.every((m) => `${groupe.dataset.marque} ${l.firstChild.textContent}`.toLowerCase().includes(m)); });
			const vues = lignes.filter((l) => !l.hidden).length;
			groupe.hidden = !vues;
			reste += vues;
		});
		autre.hidden = reste > 0;
	}
	document.addEventListener('click', (e) => {
		const bouton = e.target.closest('[data-modeles]');
		if (!bouton) return;
		const outil = bouton.dataset.modeles;
		autre = creer('div', { className: 'colle' }, ligne(outil, 'Un autre appareil'));
		corps.replaceChildren(...Object.entries(modeles).flatMap(([appareil, marques]) => Object.entries(marques).filter(([, liste]) => liste.length).map(([marque, liste]) => {
			const groupe = creer('section', {}, creer('h3', { className: 'apercu__titre', textContent: `${marque} · ${appareil}` }), creer('div', { className: 'colle' }, ...liste.map((modele) => ligne(outil, modele, { appareil, marque, modele }))));
			groupe.dataset.marque = `${marque} ${appareil}`;
			return groupe;
		})), autre);
		champ.value = '';
		champ.placeholder = bouton.textContent;
		trier();
		tiroir.showModal();
		corps.scrollTop = 0;
	});
	champ.addEventListener('input', () => { trier(); corps.scrollTop = 0; });
	champ.addEventListener('keydown', (e) => { if (e.key === 'Enter') corps.querySelector('section:not([hidden]) a:not([hidden])')?.click(); });
})();
