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

/* Le menu : chaque rayon ouvre son étage. Sur ordinateur, il suffit de passer dessus. */
const menu = document.getElementById('menu');
const large = matchMedia('(min-width: 861px)');
function monter(bouton) {
	menu.querySelectorAll('[data-etage]').forEach((b) => b.setAttribute('aria-expanded', b === bouton));
	menu.querySelectorAll('.menu__etage').forEach((e) => e.classList.toggle('est-la', e.id === `etage-${bouton.dataset.etage}`));
}
menu.addEventListener('click', (e) => {
	const bouton = e.target.closest('[data-etage]');
	if (bouton) { monter(bouton); menu.classList.add('est-monte'); }
	if (e.target.closest('[data-retour]')) menu.classList.remove('est-monte');
});
menu.addEventListener('pointerover', (e) => { const bouton = e.target.closest('[data-etage]'); if (bouton && large.matches && e.pointerType === 'mouse') monter(bouton); });
menu.addEventListener('close', () => menu.classList.remove('est-monte'));

/* La recherche. */
const panneau = document.getElementById('recherche');
const champ = panneau.querySelector('[type=search]');
const liste = panneau.querySelector('.resultats');
const phrase = panneau.querySelector('[data-phrase]');
const euros = (n) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: n % 1 ? 2 : 0 }).format(n);
const poser = (balise, classe, texte = '') => Object.assign(document.createElement(balise), { className: classe, textContent: texte });
let attente;
let demande;

function carte(p) {
	const lien = Object.assign(poser('a', 'resultat'), { href: p.lien });
	const image = poser('span', 'resultat__visuel');
	image.innerHTML = p.visuel;
	const texte = poser('span', 'resultat__texte');
	const prix = poser('span', 'resultat__prix');
	prix.append(poser('span', 'doux', 'Dès '), poser('strong', '', euros(p.prix)));
	texte.append(poser('span', p.stock ? 'resultat__stock' : 'resultat__stock est-vide', p.stock ? 'En stock' : 'Sur commande'), poser('strong', 'resultat__nom', p.nom), prix);
	if (p.neuf > p.prix) texte.append(poser('span', 'economie', `${euros(p.neuf - p.prix)} d'économie`));
	const points = poser('span', 'produit__couleurs');
	p.couleurs.forEach((c) => { const i = document.createElement('i'); i.style.setProperty('--teinte-point', c); points.append(i); });
	texte.append(points);
	lien.append(image, texte);
	const li = document.createElement('li');
	li.append(lien);
	return li;
}
function basculer(cherche) {
	panneau.querySelector('[data-rapides]').hidden = cherche;
	panneau.querySelector('[data-resultats]').hidden = !cherche;
	panneau.querySelector('.recherche__vider').hidden = !champ.value;
}
panneau.querySelector('form').addEventListener('reset', () => { liste.replaceChildren(); setTimeout(() => { basculer(false); champ.focus(); }); });
champ.addEventListener('input', () => {
	clearTimeout(attente);
	demande?.abort();
	const mots = champ.value.trim();
	basculer(mots.length > 1);
	if (mots.length < 2) return;
	attente = setTimeout(async () => {
		demande = new AbortController();
		const route = new URL(CAB_RECHERCHE.route);
		route.searchParams.set('mots', mots);
		try {
			const produits = await (await fetch(route, { signal: demande.signal })).json();
			phrase.textContent = produits.length ? `Résultats pour « ${mots} »` : `Rien pour « ${mots} ». Essayez un autre mot.`;
			liste.replaceChildren(...produits.map(carte));
		} catch (erreur) {
			if (erreur.name !== 'AbortError') phrase.textContent = 'La recherche ne répond pas. Réessayez.';
		}
	}, 180);
});
