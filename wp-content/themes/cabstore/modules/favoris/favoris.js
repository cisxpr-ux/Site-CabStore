/* Les cœurs. La liste vient du compte, ou du navigateur : la page peut sortir d'une mémoire, c'est donc ici qu'on allume chaque cœur. */
window.CabFavoris = (() => {
	const lire = () => (document.cookie.match(/(?:^|; )cab_favoris=([\d.]+)/)?.[1] ?? '').split('.').filter(Boolean).map(Number);
	const ecrire = (liste) => { document.cookie = `cab_favoris=${liste.join('.')}; path=/; max-age=${liste.length ? 31536000 : 0}; samesite=lax`; };
	let ids = CAB_FAVORIS.compte ? CAB_FAVORIS.ids.map(Number) : lire();

	/* Allume les cœurs de cette zone. apercu.js l'appelle pour la fiche qu'il ouvre. */
	const montrer = (zone = document) => zone.querySelectorAll('[data-coeur]').forEach((c) => c.setAttribute('aria-pressed', ids.includes(Number(c.dataset.coeur))));

	async function garder(id, garde) {
		const avant = ids;
		ids = garde ? [id, ...ids.filter((i) => i !== id)].slice(0, CAB_FAVORIS.max) : ids.filter((i) => i !== id);
		montrer();
		if (!CAB_FAVORIS.compte) ecrire(ids);
		else {
			const reponse = await fetch(CAB_FAVORIS.adresse, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-WP-Nonce': CAB_FAVORIS.jeton }, body: JSON.stringify({ id, garde }) }).catch(() => null);
			/* Pas gardé dans le compte : le cœur ne ment pas, il revient. */
			if (!reponse?.ok) { ids = avant; montrer(); return; }
		}
		document.dispatchEvent(new CustomEvent('cab:favoris', { detail: { id, garde, ids } }));
	}

	document.addEventListener('click', (e) => {
		const coeur = e.target.closest('[data-coeur]');
		if (!coeur) return;
		const garde = coeur.getAttribute('aria-pressed') !== 'true';
		garder(Number(coeur.dataset.coeur), garde);
		if (garde && !matchMedia('(prefers-reduced-motion: reduce)').matches) coeur.firstElementChild.animate([{ scale: 1 }, { scale: 1.14, offset: .5 }, { scale: 1 }], { duration: 260, easing: 'ease-out' });
	});
	montrer();
	/* ids : ce qui est gardé, le dernier d'abord (l'écran des rayons en fait une ligne). */
	return { montrer, get ids() { return ids; } };
})();
