/* Nos outils : l'éventail se passe au doigt, ou par la commande. Choisir verse la couleur de l'outil sur la carte (goutte.js) pendant que l'ordinateur
   se ferme, tourne et se rouvre sur son clip (scene.js, chargé à la première vue). */
const calme = matchMedia('(prefers-reduced-motion: reduce)');
const boites = [...document.querySelectorAll('[data-outils]')].map((boite) => {
	const main = boite.querySelector('.outils__main');
	const cartes = [...main.querySelectorAll('.outil')];
	const commande = boite.querySelector('.outils__choix');
	const noms = [...commande.querySelectorAll('button')];
	const glisser = CabGoutte.rail(commande);
	const place = boite.querySelector('.outils__pc');
	const nombre = cartes.length;
	const outil = () => (cartes[devant].querySelector('.outil__pc') ? cartes[devant].dataset.outil : null);
	/* Ce qui se verse, du dessous vers le dessus : { carte, p, sens, depart }. La carte du fond reste au centre tant qu'une couleur coule sur elle. */
	let devant = 0, fond = 0, versees = [], image = 0, avant = 0;

	function ranger() {
		const centre = [fond, ...versees.map((v) => v.carte)];
		cartes.forEach((carte, i) => {
			const ecart = (i - devant + nombre) % nombre, rang = centre.indexOf(i);
			const siege = rang < 0 ? (ecart === nombre - 1 ? -1 : ecart) : 0;
			const versee = versees[rang - 1];
			carte.dataset.place = siege;
			carte.style.setProperty('--place', siege);
			/* Celle qui arrive se glisse d'abord dessous, puis sa couleur s'ouvre par-dessus. */
			carte.style.zIndex = rang < 0 ? 2 - Math.abs(siege) : versee && versee.p <= 0 ? 2 : 3 + rang;
			carte.style.clipPath = versee && versee.p > 0 ? `path("${CabGoutte.verser(versee.p, versee.depart, carte.offsetWidth, carte.offsetHeight)}")` : '';
			carte.style.setProperty('--tire', '0px');
			carte.style.setProperty('--tourne', '0deg');
			carte.inert = i !== devant;
			carte.classList.toggle('est-au-centre', rang >= 0);
		});
		place.style.setProperty('--tire', '0px');
		place.style.setProperty('--tourne', '0deg');
	}
	function couler(maintenant) {
		const dt = avant ? Math.min(.04, (maintenant - avant) / 1000) : .008;
		avant = maintenant;
		versees.forEach((v) => { v.p += v.sens * dt / (v.sens > 0 ? .85 : .45); });
		const pleine = versees.findLastIndex((v) => v.p >= 1);
		if (pleine >= 0) { fond = versees[pleine].carte; versees = versees.slice(pleine + 1); }
		versees = versees.filter((v) => v.sens > 0 || v.p > 0);
		ranger();
		image = versees.length ? requestAnimationFrame(couler) : 0;
		if (!image) avant = 0;
	}
	function finir() { cancelAnimationFrame(image); image = avant = 0; versees = []; fond = devant; ranger(); }

	/* depart : le point d'où coule la couleur, dans la page. Sans lui, la carte change de place, comme au doigt. */
	function choisir(n, depart) {
		n = (n + nombre) % nombre;
		if (n === devant) { ranger(); return; }
		const sens = (n - devant + nombre) % nombre === nombre - 1 ? -1 : 1;
		devant = n;
		noms.forEach((b, i) => b.setAttribute('aria-pressed', i === n));
		glisser(n, calme.matches);
		if (!depart || calme.matches) finir();
		else {
			const { left, top } = main.getBoundingClientRect(), carte = cartes[n];
			/* On revient sur un choix qui coule encore : ce qui est au-dessus se retire. */
			const deja = [fond, ...versees.map((v) => v.carte)].indexOf(n);
			if (deja >= 0) versees.forEach((v, i) => { v.sens = i < deja ? 1 : -1; });
			else versees.push({ carte: n, p: -.2, sens: 1, depart: { x: depart.x - left - carte.offsetLeft, y: depart.y - top - carte.offsetTop } });
			ranger();
			if (!image && versees.length) image = requestAnimationFrame(couler);
		}
		CabOutils.scene?.toile.parentNode === place && CabOutils.scene.montrer(outil(), sens);
	}
	noms.forEach((b, i) => b.addEventListener('click', () => {
		const r = b.getBoundingClientRect(), c = main.getBoundingClientRect(), carte = cartes[devant];
		/* La goutte tombe du mot : elle entre par le bord de la carte, au plus près de lui. */
		const x = Math.max(carte.offsetLeft + 28, Math.min(carte.offsetLeft + carte.offsetWidth - 28, r.left + r.width / 2 - c.left));
		choisir(i, { x: c.left + x, y: c.top + carte.offsetTop + carte.offsetHeight + 6 });
	}));

	/* Le doigt emmène la carte du dessus et son ordinateur ; lâchée assez loin, ou lancée, la suivante passe devant. */
	let prise = null;
	const tirer = (loin) => [cartes[devant], place].forEach((e) => { e.style.setProperty('--tire', `${loin}px`); e.style.setProperty('--tourne', `${loin / 22}deg`); });
	main.addEventListener('pointerdown', (e) => { if (e.button === 0) prise = { x: e.clientX, quand: e.timeStamp, loin: 0 }; });
	main.addEventListener('pointermove', (e) => {
		if (!prise) {
			const r = main.getBoundingClientRect();
			if (e.pointerType === 'mouse') CabOutils.scene?.viser((e.clientX - r.left) / r.width * 2 - 1, (e.clientY - r.top) / r.height * 2 - 1);
			return;
		}
		prise.loin = e.clientX - prise.x;
		if (Math.abs(prise.loin) < 6 && !main.classList.contains('est-tire')) return;
		if (!main.classList.contains('est-tire')) { finir(); main.classList.add('est-tire'); main.setPointerCapture(e.pointerId); }
		tirer(prise.loin);
		CabOutils.scene?.viser(Math.max(-2.4, Math.min(2.4, prise.loin / 60)), 0);
	});
	main.addEventListener('pointerleave', () => CabOutils.scene?.viser(0, 0));
	const lacher = (e) => {
		if (!prise) return;
		const { loin, quand } = prise;
		const lance = Math.abs(loin) / (e.timeStamp - quand) > .45 && Math.abs(loin) > 24;
		const tire = main.classList.contains('est-tire');
		prise = null;
		main.classList.remove('est-tire');
		CabOutils.scene?.viser(0, 0);
		if (tire) { choisir(e.type === 'pointerup' && (lance || Math.abs(loin) > 70) ? devant - Math.sign(loin) : devant); return; }
		/* Une voisine touchée passe devant : elle est inerte, on la reconnaît à sa place. */
		if (e.type !== 'pointerup' || e.target.closest('.outil')) return;
		const { left, right } = cartes[devant].getBoundingClientRect();
		if (e.clientX < left) choisir(devant - 1);
		if (e.clientX > right) choisir(devant + 1);
	};
	main.addEventListener('pointerup', lacher);
	main.addEventListener('pointercancel', lacher);
	/* Un glissement n'ouvre pas le lien qui se trouvait sous le doigt, et une image ne se détache pas. */
	let glisse = false;
	main.addEventListener('pointerup', (e) => { glisse = main.hasPointerCapture(e.pointerId); }, true);
	main.addEventListener('click', (e) => { if (glisse) { e.preventDefault(); glisse = false; } }, true);
	main.addEventListener('dragstart', (e) => e.preventDefault());

	ranger();
	return { boite, main, place, outil, vue: 0 };
});

/* L'ordinateur en temps réel : un moteur pour la page, chargé à la première vue, posé dans l'éventail qu'on regarde. Mouvement réduit, ou pas de WebGL : les images fixes restent. */
const CabOutils = { scene: null };
if (boites.length) {
	const { scripts, clips } = JSON.parse(document.getElementById('modeles').dataset.scene);
	let demande = null;
	const charger = () => demande ??= Promise.all(scripts.map((src) => new Promise((fin, rate) => document.head.append(Object.assign(document.createElement('script'), { src, async: false, onload: fin, onerror: rate })))))
		.then(() => { CabOutils.scene = CabScene(clips, () => document.documentElement.classList.add('a-scene')); }).catch(() => {});
	const regler = async () => {
		if (calme.matches) return;
		/* Le tiroir ouvert passe avant la page qu'il couvre. */
		const vus = boites.filter((b) => b.vue > 0), ici = vus.find((b) => b.boite.closest('dialog[open]')) ?? vus.sort((a, b) => b.vue - a.vue)[0];
		if (!ici && !CabOutils.scene) return;
		await charger();
		if (!CabOutils.scene) return;
		const { scene } = CabOutils;
		if (!ici || document.hidden) { scene.dormir(); return; }
		boites.forEach((b) => b.boite.classList.toggle('est-vivant', b === ici));
		scene.poser(ici.place, ici.outil());
	};
	const guet = new IntersectionObserver((vues) => { vues.forEach((v) => { boites.find((b) => b.main === v.target).vue = v.intersectionRatio; }); regler(); }, { threshold: [0, .25, .6] });
	boites.forEach((b) => guet.observe(b.main));
	document.addEventListener('visibilitychange', regler);
}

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
		champ.placeholder = bouton.dataset.exemple;
		trier();
		tiroir.showModal();
		corps.scrollTop = 0;
	});
	champ.addEventListener('input', () => { trier(); corps.scrollTop = 0; });
	champ.addEventListener('keydown', (e) => { if (e.key === 'Enter') corps.querySelector('section:not([hidden]) a:not([hidden])')?.click(); });
})();
