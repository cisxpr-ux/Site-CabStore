/*
 * Le tunnel : une question à l'écran, ses réponses, « Continuer ». Fait pour quelqu'un qui n'a jamais vu l'outil : rien à deviner, tout est écrit, et l'on revient en arrière quand on veut (Clément, 28/12/2026, 2 h 22 : « des trucs simples, des tunnels »).
 *   const t = KoTunnel(boite, etapes, { change(i, avant), fin, haut, promesse })
 *   etapes   [{ titre, dit, corps (un élément), pret() → on peut continuer, suite : le mot du bouton }]
 *   fin      le bouton de la dernière étape, à la place de « Continuer »
 *   haut     ce qui remonte à l'écran quand la nouvelle question n'y est pas (un petit écran) ; sinon, le tunnel
 *   promesse ce que l'outil promet (« Quatre questions, un prix ») : en tête, avec le rang en face, en Pacifico, en vert comme un prix ; dessous, un trait par question (Clément, 28/12/2026, 13 h 04). À la dernière étape : « C'est prêt »
 *   t.i ; t.aller(i) ; t.regler() après chaque réponse
 */
window.KoTunnel = (boite, etapes, { change = () => {}, fin = null, haut = null, promesse = '' } = {}) => {
	const faire = (nom, reglages = {}, ...dedans) => { const e = Object.assign(document.createElement(nom), reglages); e.append(...dedans.filter(Boolean)); return e; };
	const trait = (d) => `<svg class="ko-icone" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
	const crans = etapes.slice(0, -1).map((e, n) => { const b = faire('button', { type: 'button', ariaLabel: `Étape ${n + 1} : ${e.titre}` }); b.addEventListener('click', () => aller(n)); return b; });
	const ou = faire('span', { className: 'tunnel__ou pas-dit' }), promis = faire('p', { className: 'tunnel__promesse', textContent: promesse }), titre = faire('h4', { tabIndex: -1 }), dit = faire('p', { className: 'tunnel__dit' }), page = faire('div', { className: 'tunnel__page' });
	const retour = faire('button', { type: 'button', className: 'tunnel__retour', ariaLabel: 'Question précédente', innerHTML: trait('m15 6-6 6 6 6') }), continuer = faire('button', { type: 'button', className: 'ko__bouton' });
	let i = 0;
	retour.addEventListener('click', () => aller(i - 1));
	continuer.addEventListener('click', () => aller(i + 1));
	boite.classList.add('tunnel');
	for (const e of etapes) e.corps.remove();
	boite.prepend(faire('div', { className: 'tunnel__tete' }, promis, ou, faire('div', { className: 'tunnel__fil' }, ...crans)), page);
	boite.append(faire('div', { className: 'tunnel__gestes' }, retour, continuer, fin));
	function regler() {
		const e = etapes[i], pret = !e.pret || e.pret();
		continuer.disabled = !pret;
		/* On ne saute jamais une question : un cran s'ouvre quand tout ce qui le précède a sa réponse. */
		crans.forEach((b, n) => { b.className = n < i ? 'est-fait' : n === i ? 'est-la' : ''; b.disabled = n === i || (n > i && !etapes.slice(0, n).every((x) => !x.pret || x.pret())); });
	}
	/* La question se voit toujours : « Continuer » est en bas, elle est en haut. */
	function montrer() {
		const { top } = titre.getBoundingClientRect(); if (top > 90 && top < innerHeight * .6) return;
		(haut ?? boite.firstElementChild).scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
	}
	function aller(vers, sans = false) {
		const avant = i; i = Math.max(0, Math.min(etapes.length - 1, vers));
		const e = etapes[i], derniere = i === etapes.length - 1;
		titre.textContent = e.titre; dit.textContent = e.dit ?? ''; dit.hidden = !e.dit;
		page.replaceChildren(titre, dit, e.corps);
		ou.textContent = derniere ? 'C\'est prêt' : `${i + 1} sur ${etapes.length - 1}`;
		retour.hidden = !i; continuer.hidden = derniere && Boolean(fin); if (fin) fin.hidden = !derniere;
		continuer.textContent = e.suite ?? 'Continuer';
		page.dataset.sens = i < avant ? 'avant' : 'apres'; page.style.animation = 'none'; if (!sans) { void page.offsetWidth; page.style.animation = ''; titre.focus({ preventScroll: true }); }
		if (!sans) montrer();
		regler(); change(i, avant);
	}
	aller(0, true);
	return { get i() { return i; }, get derniere() { return i === etapes.length - 1; }, aller, regler };
};
