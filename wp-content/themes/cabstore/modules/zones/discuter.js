/*
 * Discuter dans une zone ouverte. On dit ce qu'on veut changer ; le viseur part sur la pièce dont on parle pendant qu'on écrit ou qu'on parle, et s'y tient.
 *   ce que la page sait faire seule (remplacer un texte, cacher, monter, descendre, revenir)   se fait tout de suite, dans le brouillon
 *   tout le reste                                                                              part à l'IA avec la zone et la pièce exactes : David, par « Demander un changement » (modules/demander) ; les autres le copient pour Claude
 * La réponse de l'IA arrive ici. Avant, après et le oui restent au même endroit : la page de la demande, dans l'espace vendeur.
 *   default({ porte, creer, bouton, signe, viseur, gestes })   gestes : motDe(p), ecrire(mot, texte), sait(z), cacher(z), bouger(z, sens), annuler(), copier(texte), degager(e) : le livre ne cache pas ce qu'on vise, montrerFil()
 *   ouvrir(z)   fermer()   fil, pied   : les deux morceaux que le livre pose
 */
import { plat } from './viseur.js';
const UN = { Titre: ['un titre', 'des titres'], Texte: ['un texte', 'des textes'], Bouton: ['un bouton', 'des boutons'], Lien: ['un lien', 'des liens'], Carte: ['une carte', 'des cartes'], Champ: ['un champ', 'des champs'], Image: ['une image', 'des images'], Dessin: ['un dessin', 'des dessins'], Animation: ['une animation', 'des animations'] };
const LE = { Titre: 'le titre', Texte: 'le texte', Bouton: 'le bouton', Lien: 'le lien', Carte: 'la carte', Champ: 'le champ', Image: 'l\'image', Dessin: 'le dessin', Animation: 'l\'animation' };
const ZONE = /\b(zone|section|partie|bloc|tout|ca)\b/;

export default function ({ porte, creer, bouton, signe, viseur, gestes }) {
	const fils = new Map(); let zone = null, veille = 0;
	const fil = creer('div', { className: 'zones-fil', role: 'log' });
	const saisie = creer('textarea', { className: 'saisie', rows: 1, maxLength: 2000, placeholder: 'Dites-le ici', ariaLabel: 'Que voulez-vous changer ?' });
	const cible = creer('div', { className: 'zones-cible' });
	const envoyer = bouton('Envoyer', () => dire(), { dessin: 'envoyer', classe: 'bouton zones-envoyer' }), micro = window.CabEcoute && bouton('Parler', () => window.CabEcoute(saisie, micro, { fini: () => dire(), mot: (m) => repondre(m) }), { dessin: 'micro', classe: 'bouton bouton--doux zones-micro' });
	const pied = creer('div', { className: 'zones-dire', hidden: true }, cible, creer('div', { className: `zones-dire__ligne${micro ? '' : ' est-muette'}` }, saisie, micro, envoyer));
	const la = () => fils.get(zone.cle);

	function peindre() {
		fil.replaceChildren(...la().dits.map(({ moi, texte, suites = [] }) => creer('div', { className: `zones-dit${moi ? ' est-de-moi' : ''}` }, ...texte.split(/(?<=[.?!]) (?=\p{Lu})/u).map((t) => creer('p', { textContent: t })), suites.length > 0 && creer('div', { className: 'zones-suites' }, ...suites.map((s) => { if (s.vers) return creer('a', { className: 'bouton bouton--doux', href: s.vers, target: '_blank', rel: 'noopener', textContent: s.mot }); const b = bouton(s.mot, s.faire); if (s.vise) { b.addEventListener('pointerenter', () => viseur.approcher(s.vise)); b.addEventListener('pointerleave', () => viseur.approcher(null)); } return b; })))));
		fil.parentElement?.scrollTo(0, fil.parentElement.scrollHeight);
	}
	/* Une réponse peut arriver après qu'on a quitté la zone : elle attend dans son fil. */
	const poser = (d, ici = la()) => { ici.dits.push(d); if (zone && la() === ici) peindre(); }, repondre = (texte, suites, ici) => poser({ texte, suites }, ici);
	function montrerCible() {
		const p = viseur.tenue;
		cible.replaceChildren(creer('p', {}, creer('strong', { textContent: p ? p.quoi : 'Toute la zone' }), (p?.nom || p?.pres) && creer('span', { textContent: p.nom || p.pres })), ...(p ? [bouton('Lâcher la cible', () => { viseur.tenir(null); la().main = false; montrerCible(); }, { dessin: 'croix', classe: 'croix' })] : []));
	}
	/** Une cible prise à la main ne bouge plus toute seule. */
	const tenir = (p) => { viseur.tenir(p); if (p) gestes.degager(p.e); montrerCible(); }, viser = (p) => { la().main = true; tenir(p); };
	saisie.addEventListener('input', () => { if (la().main) return; const l = viseur.trouver(saisie.value); tenir(l.length === 1 ? l[0] : null); });
	saisie.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); dire(); } });

	/** Ce que la page sait faire seule. Rend sa réponse, ou rien. */
	function seul(mots, p) {
		const dit = plat(mots).trim(), brouillon = porte.route ? 'Vous seul le voyez, jusqu\'à « Mettre en ligne ».' : 'C\'est sur cet écran seulement.';
		const neuf = (/^(remplace|change|met|ecri|modifie|corrige)/.test(dit) && (mots.match(/[«"“]\s*([^«»"“”]+?)\s*[»"”][.\s]*$/) ?? mots.match(/(?:\bpar\b|:)\s+(.+)$/i) ?? (p && mots.match(/^[ée]cri(?:s|re|vez)?\s+(.+)$/i))))?.[1];
		if (neuf && p) {
			const mot = gestes.motDe(p);
			if (!mot) return null;
			gestes.ecrire(mot, neuf.replace(/^./u, (c) => c.toUpperCase()));
			return `C'est écrit. ${brouillon}`;
		}
		if (/^(annule|reviens|retour)/.test(dit)) return gestes.annuler() ? 'C\'est comme avant.' : 'Il n\'y a rien à annuler.';
		if (p || !gestes.sait(zone)) return null;
		if (/^(cache|masque|enleve|retire|supprime)/.test(dit) && ZONE.test(dit)) { gestes.cacher(zone); return `C'est caché. ${brouillon}`; }
		if (/^(re)?monte/.test(dit)) { gestes.bouger(zone, -1); return `C'est monté. ${brouillon}`; }
		if (/^(re)?descend/.test(dit)) { gestes.bouger(zone, 1); return `C'est descendu. ${brouillon}`; }
		return null;
	}
	async function dire(mots = saisie.value.trim(), boutique = false) {
		if (mots.length < 3) return;
		if (saisie.value.trim() === mots) saisie.value = '';
		gestes.montrerFil();
		if (!boutique) poser({ moi: true, texte: mots });
		const l = la().main || viseur.tenue ? [viseur.tenue].filter(Boolean) : viseur.trouver(mots);
		if (l.length > 1) return repondre('Lequel ?', l.map((p) => ({ mot: p.nom || p.pres || p.quoi, vise: p, faire: () => { viser(p); finir(mots); } })));
		if (l[0]) tenir(l[0]);
		await finir(mots, boutique);
	}
	async function finir(mots, boutique) {
		const p = viseur.tenue, fait = !la().demande && seul(mots, p);
		if (fait) return repondre(fait);
		const f = p && viseur.fiche(p);
		if (!porte.demander) return repondre('Ça, c\'est pour Claude. Votre demande est prête, avec la cible exacte.', [{ mot: 'Copier pour Claude', faire: () => gestes.copier(lettre(mots, f)) }]);
		const ici = la(), r = ici.demande ? await appeler(`/${ici.demande}/redire`, { texte: mots, boutique }) : await appeler('', { texte: mots, zone: Number(zone.n) || 0, cible: f, boutique });
		if (r.champ === 'numero') return repondre('Il y a un numéro ou une adresse e-mail. Celui d\'un client ne doit pas partir.', [{ mot: 'C\'est à la boutique', faire: () => dire(mots, true) }], ici);
		if (!r.id) return repondre(r.message ?? 'Pas de connexion. Réessayez.', [], ici);
		ici.demande = r.id; ici.lus = r.fil.length;
		repondre(r.partie ? 'C\'est parti. La réponse arrive ici.' : 'C\'est gardé. Ça partira dès que le site sera relié.', [{ mot: 'Ouvrir la demande', vers: `${porte.demandes}/${r.id}` }], ici);
		if (r.partie && zone && la() === ici) guetter();
	}
	const lettre = (mots, f) => [`Zone ${zone.n}, ${zone.nom} (${zone.cle})`, `Page : ${location.pathname}`, f ? `Cible : ${f.quoi}${f.nom ? ` « ${f.nom} »` : ''}` : 'Cible : toute la zone', f && `Où : ${f.chemin}`, ...Object.entries(f?.details ?? {}).map(([k, v]) => `${k} : ${v}`), `Code : ${(zone.code ?? []).join(', ')}`, zone.contenu && `Textes : ${zone.contenu}`, '', `Je veux : ${mots}`].filter((x) => x || x === '').join('\n');
	const appeler = (chemin, corps, methode = 'POST') => fetch(porte.demander + chemin, { method: methode, headers: { 'X-WP-Nonce': porte.jeton, ...(corps && { 'Content-Type': 'application/json' }) }, body: corps && JSON.stringify(corps) }).then(async (r) => { const d = await r.json(); return r.ok ? d : { message: d.message, champ: d.data?.champ }; }).catch(() => ({}));

	/* La réponse de l'IA : on relit tant que la zone est ouverte et la page regardée. */
	function guetter() {
		clearInterval(veille); const z = zone;
		veille = setInterval(async () => {
			if (document.hidden) return;
			await appeler('/regarder', {}); const d = await appeler(`/${fils.get(z.cle).demande}`, null, 'GET');
			if (zone !== z || !d.fil) return;
			const neufs = d.fil.slice(la().lus).filter((m) => !m.moi); la().lus = d.fil.length;
			if (d.raison && d.raison !== la().raison) { la().raison = d.raison; repondre('La réponse est à refaire. Redites-le avec d\'autres mots.'); }
			for (const m of neufs) repondre(m.texte, d.etat === 'proposee' ? [{ mot: 'Voir avant et après', vers: `${porte.demandes}/${d.id}` }] : []);
			if (!['attente', 'proposee'].includes(d.etat)) { clearInterval(veille); la().demande = 0; }
		}, 20000);
	}

	/** « Vous êtes dans l'ouverture. Elle contient un titre, un texte et un bouton. Que voulez-vous changer ? » */
	function accueillir() {
		const sortes = Map.groupBy(viseur.pieces, (p) => p.quoi), l = Object.keys(UN).filter((s) => sortes.has(s)).map((s) => UN[s][sortes.get(s).length > 1 ? 1 : 0]);
		const unique = (s) => sortes.get(s)?.length === 1, propose = [unique('Titre') && gestes.motDe(sortes.get('Titre')[0]) && `Remplace ${LE.Titre} par `, unique('Bouton') && `Change la couleur du bouton en `, gestes.sait(zone) && 'Cache cette zone'].filter(Boolean);
		return { texte: `Vous êtes dans « ${zone.nom} ». ${l.length ? `Elle contient ${l.length > 1 ? `${l.slice(0, -1).join(', ')} et ${l.at(-1)}` : l[0]}. ` : ''}Que voulez-vous changer ?`, suites: propose.map((mot) => ({ mot: mot.trim().replace(/ (par|en)$/, ''), faire: () => { saisie.value = mot; saisie.dispatchEvent(new Event('input')); saisie.focus(); } })) };
	}
	return {
		fil, pied, viser,
		ouvrir(z) { zone = z; clearInterval(veille); pied.hidden = false; if (!fils.has(z.cle)) fils.set(z.cle, { dits: [accueillir()], main: false, demande: 0, lus: 0 }); la().main = false; montrerCible(); peindre(); if (la().demande) guetter(); },
		rafraichir: () => { montrerCible(); },
		fermer() { zone = null; clearInterval(veille); pied.hidden = true; },
	};
}
