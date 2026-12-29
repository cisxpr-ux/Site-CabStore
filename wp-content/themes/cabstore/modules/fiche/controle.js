/*
 * « Contrôlé en magasin » : le téléphone s'ouvre, la pièce dont on parle sort du rang, et l'on lit ce qu'on y vérifie. Ça avance tout seul tant que personne n'y touche ; un doigt dessus, et c'est lui qui mène.
 * Ce qui s'essaie se fait dans l'écran même : le téléphone se met droit, de face (essayer.js).
 * Le téléphone est celui de nos outils (extension/scene/reparation.js), au modèle et à la couleur de la fiche ; un appareil sans modèle 3D garde ses photos.
 */
window.CabControle = (ici) => {
	const onglets = [...ici.querySelectorAll('[role=tab]')], dits = [...ici.querySelectorAll('[role=tabpanel]')], photos = [...ici.querySelectorAll('.controle__photo')], bande = ici.querySelector('.controle__noms'), scene = ici.querySelector('.ko');
	const calme = matchMedia('(prefers-reduced-motion: reduce)'), connu = window.KoMoteur?.donnees.modeles.find((m) => m.nom === ici.dataset.controle), suivis = [];
	/* Le téléphone prend la couleur choisie sur la fiche. */
	const teintes = JSON.parse(ici.dataset.teintes), couleur = ici.closest('.fiche-page, main').querySelector('[name=attribute_pa_couleur]'), teindre = () => { const teinte = teintes[couleur?.value]; return connu && (teinte ? { ...connu, allure: { ...connu.allure, teinte } } : connu); };
	let modele = teindre();
	const etat = (n) => { const piece = onglets[n].dataset.piece, face = Boolean(essai && lanceurs[n].length); return { modele, face, pieces: piece && !face ? [piece] : [], ouvert: Boolean(piece) && !face, essais: {} }; };
	/* Les essais d'un contrôle : ses boutons « Essayer », dans la liste. Le premier commence de lui-même. */
	const lanceurs = dits.map((d) => [...d.querySelectorAll('[data-essai]')]), essai = modele && window.CabEssai ? CabEssai(scene.querySelector('.ko__scene'), { marque: modele.marque, haut: modele.allure.haut }) : null;
	const jouer = (nom, neuf) => { dire(nom); if (nom) essai[neuf ? 'reprendre' : 'jouer'](nom); else essai?.quitter(); };
	let i = 0, minuteur = 0, vu = false, mene = false, leve = false;
	const o = { racine: scene, doigt: matchMedia('(pointer: coarse)').matches, milieu: true, libre: .05, surEcran: (ou, pose) => essai?.placer(ou, pose), get modele() { return modele; }, choix: {}, sur: (f) => suivis.push(f), basculer(piece) { const n = onglets.findIndex((b) => b.dataset.piece === piece); if (n >= 0) { mene = true; montrer(n); } } };
	function montrer(n) {
		i = (n + onglets.length) % onglets.length;
		onglets.forEach((b, x) => { b.setAttribute('aria-selected', x === i); b.tabIndex = x === i ? 0 : -1; });
		dits.forEach((d, x) => { d.classList.toggle('est-la', x === i); d.inert = x !== i; });
		photos.forEach((p, x) => p.classList.toggle('est-la', x === i));
		/* Sur un téléphone, le nom pris vient dans la bande ; la page, elle, ne bouge pas. */
		const b = onglets[i]; bande.scrollTo({ left: b.offsetLeft - (bande.clientWidth - b.offsetWidth) / 2, behavior: calme.matches ? 'auto' : 'smooth' });
		if (modele) { const avant = o.choix; o.choix = etat(i); suivis.forEach((f) => f(o.choix, avant, '')); }
		if (essai && scene.querySelector('canvas')) jouer(lanceurs[i][0]?.dataset.essai ?? '');
		clearTimeout(minuteur); if (vu && !mene && !calme.matches) minuteur = setTimeout(() => montrer(i + 1), 4200);
	}
	couleur?.form.addEventListener('change', () => { const neuf = teindre(); if (neuf?.allure.teinte === modele?.allure.teinte) return; modele = neuf; montrer(i); });
	onglets.forEach((b, n) => {
		b.addEventListener('click', () => { mene = true; montrer(n); });
		b.addEventListener('keydown', (e) => { const pas = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!pas) return; e.preventDefault(); mene = true; montrer(i + pas); onglets[i].focus({ preventScroll: true }); });
	});
	const dire = (nom) => lanceurs.flat().forEach((b) => b.setAttribute('aria-pressed', b.dataset.essai === nom));
	if (essai) { essai.surJeu = dire; essai.surPrise = () => { mene = true; clearTimeout(minuteur); }; lanceurs.flat().forEach((b) => b.addEventListener('click', () => { mene = true; clearTimeout(minuteur); jouer(b.dataset.essai, true); if (matchMedia('(max-width: 899px)').matches) scene.scrollIntoView({ block: 'center', behavior: calme.matches ? 'auto' : 'smooth' }); })); }
	else lanceurs.flat().forEach((b) => { b.hidden = true; });
	async function lever() {
		if (leve || !modele) return; leve = true;
		try { o.choix = etat(i); await KoMoteur(); KoSceneReparation(o); if (scene.querySelector('canvas')) { ici.classList.add('est-3d'); montrer(i); } } catch (rate) { console.warn('Contrôle : sans 3D.', rate); }
	}
	new IntersectionObserver((l) => { vu = l.at(-1).isIntersecting; if (vu) { lever(); montrer(i); } else clearTimeout(minuteur); }, { threshold: .35 }).observe(ici);
};
/* La page d'un produit ; la fiche ouverte par-dessus un rayon les appelle elle-même (modules/apercu). */
document.querySelectorAll('[data-controle]').forEach(CabControle);
