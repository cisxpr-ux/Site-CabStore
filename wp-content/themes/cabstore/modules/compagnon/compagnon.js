/*
 * Le compagnon : une petite sphère de SEA, la matière du héros. Elle tourne avec la page ; touchée, elle ouvre les yeux et parle.
 * « cab:poste », envoyé par une scène : detail { hote, mot, commande } : elle vient se poser au coin de l'hôte, y défile avec la page et écrit son mot, lettre à lettre, en ne tapant que ce qui change ; commande : comme dans un terminal, avec son invite et son curseur. La dernière lettre tapée, l'hôte reçoit « cab:ecrit » ; la toucher lui envoie « cab:toucher ». Sans detail, elle retourne à son coin. detail.dedans : elle entre dans l'hôte, à sa taille, et y disparaît (l'écran d'un ordinateur) ; le « cab:poste » suivant l'en fait ressortir.
 * « cab:bulle », envoyé par heros.js : SEA a posé toutes ses cartes (detail.de : la dernière), ou les reprend (detail nul). Hors de l'accueil, elle est là d'emblée.
 */
document.querySelectorAll('[data-compagnon]').forEach((zone) => {
	const bouton = zone.querySelector('button'), toile = zone.querySelector('canvas'), dit = zone.querySelector('output'), mots = JSON.parse(zone.dataset.compagnon), calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
	const bulle = CabBulle(toile);
	if (!bulle) return;
	bulle.sea();
	const COTE = 56, LETTRE = 6.5, doigt = CabDoigt(() => bouton.getBoundingClientRect());
	let tour = 0, elan = .5, image = 0, avant = 0, la = false, tours = 0;
	function battre(t) {
		image = 0;
		if (t - avant > 31) { const dt = Math.min(.05, (t - avant) / 1000); avant = t; tour += dt * elan; elan += (.5 - elan) * dt * 2; doigt.suivre(); bulle.peindre(COTE + 20, tour, LETTRE, { x: doigt.x / COTE * 2 - 1, y: 1 - doigt.y / COTE * 2, k: doigt.k }); }
		if (la && !document.hidden && !calme) image = requestAnimationFrame(battre);
	}
	const reveiller = () => { if (la && !image) image = requestAnimationFrame(battre); };
	/* La page qui défile la fait rouler. */
	let vu = scrollY;
	addEventListener('scroll', () => { elan = Math.max(-7, Math.min(7, elan + (scrollY - vu) * .02)); vu = scrollY; }, { passive: true });
	document.addEventListener('visibilitychange', reveiller);

	/* Aller d'une place à l'autre : on la pose à l'arrivée, puis on joue le trajet. */
	let hote = null, frappe = 0, dedans = false;
	const lieu = () => { const r = bouton.getBoundingClientRect(); return [r.left, r.top]; };
	function placer() {
		if (!hote) { zone.style.cssText = ''; return; }
		const r = hote.getBoundingClientRect(), AIR = dedans ? (r.width - COTE) / 2 : 8;
		zone.style.cssText = `position: absolute; bottom: auto; top: ${(r.bottom + scrollY - COTE - AIR).toFixed(1)}px; right: ${(document.documentElement.clientWidth - r.right + AIR).toFixed(1)}px`;
	}
	/* À son coin, elle s'écarte quand ce qui passe dessous se lit ou se touche jusqu'au bord (data-ecarte) ; elle revient dès que la place est libre. Posée sur un hôte, elle reste. */
	const dessous = new Set(), ecarter = () => zone.classList.toggle('est-ecarte', !hote && dessous.size > 0);
	const coin = new IntersectionObserver((vus) => { vus.forEach((v) => dessous[v.isIntersecting ? 'add' : 'delete'](v.target)); ecarter(); }, { rootMargin: '-88% 0px 0px -82%' });
	document.querySelectorAll('[data-ecarte]').forEach((e) => coin.observe(e));
	/* La taille qu'elle a dans son hôte, quand elle y entre. */
	const part = () => (dedans ? hote.getBoundingClientRect().width / COTE : 1);
	function poster(vers, mot, entre = false) {
		const de = lieu(), avant = part(), bouge = vers !== hote || entre !== dedans, sort = dedans && !entre;
		hote = vers; dedans = entre; placer(); ecarter();
		zone.classList.toggle('est-dedans', dedans);
		if (!la) return;
		if (bouge) {
			dormir(); elan = 7; const a = lieu(), k = part(), cache = (oui) => (oui ? 0 : 1);
			if (!calme) bouton.animate([{ translate: `${de[0] - a[0]}px ${de[1] - a[1]}px`, scale: avant, opacity: cache(sort) }, { opacity: 1, offset: sort ? .15 : .85 }, { translate: '0 0', scale: k, opacity: cache(dedans) }], { duration: 900, easing: 'cubic-bezier(.4, 0, .2, 1)' });
		}
		if (hote && !dedans) ecrire(mot, bouge && !calme ? 800 : 0);
	}
	function ecrire(mot, delai) {
		clearTimeout(frappe); clearTimeout(sommeil);
		if (!mot) { dormir(); return; }
		const deja = [...mot].findIndex((l, i) => l !== dit.textContent[i]);
		zone.classList.toggle('est-commande', commande);
		let n = calme ? mot.length : dit.hidden || deja < 0 ? 1 : deja + 1;
		const lettre = () => { zone.classList.add('est-eveille'); tours = 1; dit.hidden = false; dit.textContent = mot.slice(0, n); if (n < mot.length) { n += 1; frappe = setTimeout(lettre, commande ? 130 : 90); } else hote?.dispatchEvent(new Event('cab:ecrit')); };
		frappe = setTimeout(lettre, delai);
	}
	addEventListener('cab:poste', (e) => { const { hote: h = null, mot = '', commande: c = false, dedans: entre } = e.detail ?? {}; attend = mot; commande = c; poster(h, mot, entre); });
	addEventListener('resize', placer);
	let attend = '', commande = false;

	function venir(de) {
		if (la) return;
		la = true; zone.hidden = false; avant = 0; reveiller(); if (hote) ecrire(attend, 1300);
		if (calme) return;
		const r = bouton.getBoundingClientRect(), x = de ? de.left + de.width / 2 - r.left - r.width / 2 : 0, y = de ? de.top + de.height / 2 - r.top - r.height / 2 : 0;
		bouton.animate([{ translate: `${x}px ${y}px`, scale: de ? de.width / r.width : 0, opacity: de ? .4 : 0 }, { translate: `${x * .4}px ${y * .75}px`, scale: 1.1, opacity: 1, offset: .5 }, { translate: '0 0', scale: 1, opacity: 1 }], { duration: de ? 1300 : 500, easing: 'cubic-bezier(.5, 0, .2, 1)' });
	}
	function repartir() { if (!la) return; la = false; dormir(); zone.hidden = true; }
	addEventListener('cab:bulle', (e) => (e.detail ? venir(e.detail.de) : repartir()));
	if (!document.querySelector('[data-heros]') || calme) setTimeout(venir, 900);

	let sommeil = 0;
	function dormir() { clearTimeout(sommeil); clearTimeout(frappe); zone.classList.remove('est-eveille', 'est-commande'); dit.hidden = true; tours = 0; }
	bouton.addEventListener('click', () => {
		if (hote) { hote.dispatchEvent(new Event('cab:toucher')); return; }
		if (tours === mots.length) { dormir(); document.querySelector('[data-ouvre=recherche]')?.click(); return; }
		zone.classList.add('est-eveille');
		dit.textContent = mots[tours]; dit.hidden = false; tours += 1; elan = 6;
		if (!calme) dit.animate({ opacity: [0, 1], translate: ['8px 0', '0 0'] }, { duration: 250, easing: 'ease-out' });
		clearTimeout(sommeil); sommeil = setTimeout(dormir, 6000);
	});
	/* Ses yeux suivent le doigt, et clignent. */
	addEventListener('pointermove', (e) => { if (!tours) return; const r = bouton.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2, d = Math.hypot(x, y) || 1, k = Math.min(1, d / 200) * 5; zone.style.setProperty('--x', `${(x / d * k).toFixed(1)}px`); zone.style.setProperty('--y', `${(y / d * k).toFixed(1)}px`); }, { passive: true });
	setInterval(() => { if (!tours || calme) return; zone.classList.add('est-clin'); setTimeout(() => zone.classList.remove('est-clin'), 130); }, 2700);
});
