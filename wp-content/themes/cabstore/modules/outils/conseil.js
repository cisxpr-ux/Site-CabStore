/* Choisir : les réponses classent les téléphones en stock, les trois meilleurs se font face, celui qu'on touche passe à droite. Tout ce qui se lit vient de leur fiche (conseil.php). */
document.querySelectorAll('[data-conseiller]').forEach((ici) => {
	const { telephones, usages, criteres, questions, catalogue } = JSON.parse(ici.dataset.conseiller), carte = ici.closest('.outil'), $ = (q) => carte.querySelector(q);
	if (!telephones.length) return;
	const calme = matchMedia('(prefers-reduced-motion: reduce)'), budget = ici.querySelector('input'), face = ici.querySelector('[data-face]'), reponses = { usage: 'photo', systeme: '', place: '0' };
	/* La reprise qu'on vient d'estimer se déduit. Seulement si la personne a touché l'outil : c'est bien son appareil. */
	let estimee = null, montres = [], pris = null, tunnel = null, vu = '', touche = '';
	const dits = new Set(), morceaux = Object.fromEntries([...ici.querySelectorAll('[data-tunnel] > *')].map((e) => [e.dataset.corps ?? e.dataset.cle, e])), piste = ici.querySelector('.outil__budget'), combien = piste.querySelector('output');
	const creer = (balise, reglages, ...enfants) => { const e = Object.assign(document.createElement(balise), reglages); e.append(...enfants); return e; };

	/* La version qu'il faut : la moins chère qui a assez de place. */
	const version = (t) => t.versions.filter((v) => v.go >= +reponses.place).sort((a, b) => a.prix - b.prix)[0];
	const valeur = (t, c) => (c === 'prix' ? t.v.prix : t.chiffres[c]);
	const moins = (c) => c === 'prix' || criteres[c].moins;
	/* Le meilleur de la liste sur ce critère, ou l'un des meilleurs à égalité. Seul à donner son chiffre, il n'est le meilleur de rien. */
	function meilleur(t, c, liste) {
		const lus = liste.map((x) => valeur(x, c)).filter((n) => n !== undefined);
		return valeur(t, c) !== undefined && lus.length > 1 && Math.min(...lus) !== Math.max(...lus) && valeur(t, c) === (moins(c) ? Math.min(...lus) : Math.max(...lus));
	}
	/* La note d'un téléphone pour cet usage : sa place entre le moins bon et le meilleur, critère par critère, et un point si le magasin l'a étiqueté pour ça. */
	function noter(liste) {
		const { compte, etiquette } = usages[reponses.usage];
		for (const t of liste) t.note = etiquette && t.usages.includes(etiquette) ? 1 : 0;
		for (const [c, poids] of Object.entries(compte)) {
			const lus = liste.map((t) => valeur(t, c)).filter((n) => n !== undefined), bas = Math.min(...lus), haut = Math.max(...lus);
			for (const t of liste) if (valeur(t, c) !== undefined && haut > bas) { const n = (valeur(t, c) - bas) / (haut - bas); t.note += poids * (moins(c) ? 1 - n : n); }
		}
		return liste.sort((a, b) => b.note - a.note || a.v.prix - b.v.prix);
	}
	function raison(t) {
		const { compte } = usages[reponses.usage], ordre = [...Object.keys(compte), 'prix', ...Object.keys(criteres)];
		const c = ordre.find((x) => (x === 'prix' || criteres[x].raison) && meilleur(t, x, montres));
		if (t.v.prix > budget.value) return 'Le plus proche de votre budget.';
		return c ? (c === 'prix' ? 'Le moins cher des trois.' : criteres[c].raison) : '';
	}

	/* Un prix qui change compte jusqu'au nouveau. */
	function afficher(lieu, prix) {
		cancelAnimationFrame(lieu.image);
		const depart = lieu.prix ?? prix, debut = performance.now();
		lieu.prix = prix;
		(function compter(t) {
			const k = calme.matches ? 1 : Math.min(1, Math.max(0, t - debut) / 350);
			lieu.textContent = `${Math.round(depart + (prix - depart) * (1 - (1 - k) ** 3))} €`;
			if (k < 1) lieu.image = requestAnimationFrame(compter);
		})(debut);
	}
	function montrer(t) {
		pris = t;
		face.querySelectorAll('.conseil__tetes button').forEach((b, n) => b.setAttribute('aria-pressed', montres[n] === t));
		face.querySelectorAll('dd').forEach((d) => d.classList.toggle('est-lui', montres[d.dataset.n] === t));
		$('[data-image]').src = t.image; $('[data-marque]').textContent = t.marque; $('[data-nom]').textContent = t.nom;
		const dit = raison(t); $('[data-raison]').textContent = dit; $('[data-raison]').hidden = !dit;
		const lignes = [['Version', t.v.mots], t.v.garantie && ['Garantie', `${t.v.garantie} mois`], estimee && ['Son prix', `${t.v.prix} €`], estimee && [`Votre ${estimee.nom}`, `− ${estimee.total} €`]].filter(Boolean);
		$('[data-lignes]').replaceChildren(...lignes.map(([quoi, combien]) => creer('div', {}, creer('dt', { textContent: quoi }), creer('dd', { textContent: combien }))));
		carte.style.setProperty('--part', estimee ? Math.min(100, Math.round(estimee.total / t.v.prix * 100)) : 0);
		$('.outil__prix > span').textContent = estimee ? 'Reste à payer' : 'Prix';
		afficher($('[data-prix]'), estimee ? Math.max(0, t.v.prix - estimee.total) : t.v.prix);
		const deduire = $('[data-conseil]'); deduire.hidden = Boolean(estimee) || !document.querySelector('[data-ko=reprise]'); deduire.firstChild.textContent = 'Déduire mon ancien appareil';
		$('[data-suite]').href = t.v.lien;
	}
	/* À gauche des trois : tous les autres. */
	const tout = () => creer('a', { className: 'conseil__tout', href: catalogue }, creer('strong', { textContent: 'Catalogue' }), creer('span', { className: 'doux', textContent: 'Tout voir' }));
	/* Le face à face : leurs têtes, puis un critère par ligne, ceux de l'usage d'abord. Une barre dit la part du meilleur. */
	function comparer() {
		/* Les trois mêmes, dans le même ordre : rien ne se redessine, donc rien ne clignote. */
		const signe = JSON.stringify([reponses.usage, montres.map((t) => [t.nom, t.v.go, t.v.prix])]);
		if (signe === vu) return;
		vu = signe;
		const ordre = [...new Set([...Object.keys(usages[reponses.usage].compte), ...Object.keys(criteres)])].filter((c) => criteres[c] && !criteres[c].cache && montres.some((t) => valeur(t, c) !== undefined));
		face.style.setProperty('--combien', montres.length);
		face.replaceChildren(creer('div', { className: 'conseil__tetes reperes' }, tout(), ...montres.map((t) => {
			const b = creer('button', { type: 'button' }, creer('img', { src: t.image, alt: '' }), creer('strong', { textContent: t.nom }));
			b.insertAdjacentHTML('beforeend', t.v.etiquette); b.addEventListener('click', () => { touche = t.nom; montrer(t); }); return b;
		})), creer('dl', {}, ...ordre.map((c) => {
			const lus = montres.map((t) => valeur(t, c)).filter((n) => n !== undefined);
			return creer('div', {}, creer('dt', { textContent: criteres[c].nom }), ...montres.map((t, n) => {
				const v = valeur(t, c), d = creer('dd', { textContent: v === undefined ? 'Non donné' : `${v} ${criteres[c].unite}`.trim() });
				d.dataset.n = n; d.classList.toggle('est-mieux', meilleur(t, c, montres)); d.classList.toggle('est-vide', v === undefined);
				if (v !== undefined && criteres[c].unite) d.style.setProperty('--jauge', `${Math.round((moins(c) ? Math.min(...lus) / v : v / Math.max(...lus)) * 100)}%`);
				return d;
			}));
		})));
	}
	function chercher() {
		combien.textContent = `${budget.value} €`;
		budget.style.setProperty('--plein', `${(budget.value - budget.min) / (budget.max - budget.min || 1) * 100}%`);
		morceaux.budget.querySelectorAll('[data-somme]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.somme === budget.value));
		const possibles = telephones.map((t) => ({ ...t, v: version(t) })).filter((t) => t.v && (!reponses.systeme || (reponses.systeme === 'iphone') === (t.marque === 'Apple')));
		const dedans = possibles.filter((t) => t.v.prix <= budget.value);
		/* Rien à ce prix : le moins cher, et on le dit. */
		montres = (dedans.length ? noter(dedans) : possibles.sort((a, b) => a.v.prix - b.v.prix).slice(0, 1)).slice(0, 3);
		if (!montres.length) montres = noter(telephones.map((t) => ({ ...t, v: t.versions.at(-1) }))).slice(0, 3);
		/* Celui qu'on a touché reste pris tant qu'il est dans les trois. */
		comparer(); montrer(montres.find((t) => touche && t.nom === touche) ?? montres[0]);
	}

	ici.querySelectorAll('.conseil__reponses').forEach((groupe) => groupe.addEventListener('click', (e) => {
		const b = e.target.closest('button'); if (!b) return;
		reponses[groupe.dataset.cle] = b.dataset.valeur; dits.add(groupe.dataset.cle); touche = '';
		groupe.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b));
		chercher(); tunnel.regler();
	}));
	const tous = telephones.flatMap((t) => t.versions.map((v) => v.prix));
	budget.min = Math.ceil(Math.min(...tous) / 10) * 10; budget.max = Math.ceil(Math.max(...tous) / 10) * 10; budget.value = budget.max;
	budget.addEventListener('input', chercher);
	/* Des sommes rondes à toucher, pour qui n'aime pas glisser ; la dernière prend tout. */
	const sommes = morceaux.budget.querySelector('.conseil__sommes'), rondes = [...new Set([1, 2, 3].map((q) => Math.round((+budget.min + (budget.max - budget.min) * q / 4) / 50) * 50))].filter((n) => n > +budget.min && n < +budget.max);
	sommes.append(...[...rondes, +budget.max].map((n, x, l) => { const b = creer('button', { type: 'button', textContent: x === l.length - 1 ? 'Peu importe' : `${n} €` }); b.dataset.somme = n; b.addEventListener('click', () => { budget.value = n; chercher(); }); return b; }));
	$('[data-conseil]').addEventListener('click', () => carte.closest('.bureau').querySelector('[role=tab][aria-controls="outil-reprise"]').click());
	addEventListener('ko:prix', ({ detail: { outil, modele, prix, touche } }) => { if (outil !== 'reprise' || !touche) return; estimee = prix ? { nom: modele, total: prix } : null; if (pris) montrer(pris); });
	/* Au bout : les trois sont là, il ne reste qu'à en changer. */
	const refaire = creer('button', { type: 'button', className: 'ko__bouton ko__bouton--doux', textContent: 'Refaire les questions' }); refaire.addEventListener('click', () => tunnel.aller(0));
	const cles = ['usage', 'systeme', 'place', 'budget', 'face'];
	tunnel = KoTunnel(ici.querySelector('[data-tunnel]'), cles.map((cle, n) => ({ titre: questions[n][0], dit: questions[n][1], corps: morceaux[cle], pret: n < 3 ? () => dits.has(cle) : null, suite: n === 3 ? 'Voir les téléphones' : undefined })), {
		/* Le budget se règle encore devant les trois téléphones : la même piste, déplacée. */
		change: (i) => { if (i >= 3) morceaux[cles[i]].prepend(piste); ici.classList.toggle('est-au-bout', i === 4); carte.classList.toggle('est-au-bout', i === 4); },
		fin: refaire,
	});
	chercher();
});
