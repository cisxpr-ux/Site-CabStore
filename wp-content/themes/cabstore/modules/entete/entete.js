/* Ouvre et ferme volets et fenêtres, fait défiler les bandes, propose des produits pendant la frappe. */
document.addEventListener('click', (e) => {
	const ouvre = e.target.closest('[data-ouvre]');
	if (ouvre) document.getElementById(ouvre.dataset.ouvre).showModal();
	if (e.target.closest('[data-ferme]') || e.target.matches('dialog')) e.target.closest('dialog').close();
});

/* Les flèches d'une bande : un écran à la fois, éteintes aux deux bouts. */
document.querySelectorAll('.fleches').forEach((fleches) => {
	const bande = document.getElementById(fleches.dataset.bande);
	const [avant, apres] = fleches.children;
	const regler = () => {
		avant.disabled = bande.scrollLeft < 4;
		apres.disabled = bande.scrollLeft + bande.clientWidth > bande.scrollWidth - 4;
		fleches.hidden = avant.disabled && apres.disabled;
	};
	avant.addEventListener('click', () => bande.scrollBy({ left: -bande.clientWidth * .8, behavior: 'smooth' }));
	apres.addEventListener('click', () => bande.scrollBy({ left: bande.clientWidth * .8, behavior: 'smooth' }));
	bande.addEventListener('scroll', regler, { passive: true });
	new ResizeObserver(regler).observe(bande);
});

const champ = document.querySelector('.chercheur__champ');
const liste = document.querySelector('.chercheur__liste');
let attente, demande;

const montant = (p) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: p.currency_code, minimumFractionDigits: 0 })
	.format(Number(p.price_range?.min_amount ?? p.price) / 10 ** p.currency_minor_unit);

champ.addEventListener('input', () => {
	clearTimeout(attente);
	demande?.abort();
	const mots = champ.value.trim();
	if (mots.length < 2) return liste.replaceChildren();
	attente = setTimeout(async () => {
		demande = new AbortController();
		const route = new URL(CAB_RECHERCHE.route);
		route.searchParams.set('search', mots);
		route.searchParams.set('per_page', 6);
		try {
			const produits = await (await fetch(route, { signal: demande.signal })).json();
			liste.replaceChildren(...produits.map((p) => {
				const li = document.createElement('li');
				const a = Object.assign(document.createElement('a'), { className: 'chercheur__ligne', href: p.permalink });
				const nom = document.createElement('span');
				nom.innerHTML = p.name;
				a.append(nom, Object.assign(document.createElement('span'), { textContent: montant(p.prices) }));
				li.append(a);
				return li;
			}));
		} catch (erreur) {
			if (erreur.name !== 'AbortError') liste.replaceChildren();
		}
	}, 220);
});
