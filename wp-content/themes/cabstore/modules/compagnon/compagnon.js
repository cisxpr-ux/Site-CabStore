/*
 * Le compagnon : la bulle de code du héros, en petit. Elle tourne avec la page ; touchée, elle ouvre les yeux et parle.
 * « cab:poste », envoyé par une scène : detail { hote, mot } : elle vient se poser au coin de l'hôte, y défile avec la page et écrit son mot, lettre à lettre ; la toucher lui envoie « cab:toucher ». Sans detail, elle retourne à son coin.
 * « cab:bulle », envoyé par heros.js : la bulle a fini sa course (detail.de : la carte où elle était), ou l'a reprise (detail nul). Hors de l'accueil, elle est là d'emblée.
 */
document.querySelectorAll('[data-compagnon]').forEach((zone) => {
	const bouton = zone.querySelector('button'), toile = zone.querySelector('canvas'), dit = zone.querySelector('output'), mots = JSON.parse(zone.dataset.compagnon), calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
	const bulle = CabBulle(toile);
	if (!bulle) return;
	/* Les couleurs du décor, en coulées. */
	const COULEURS = [[.43, .16, .66], [.15, .75, .82], [.98, .8, .1], [.95, .42, .3], [.55, .25, .8]], N = 300;
	bulle.remplir(Array.from({ length: N }, (_, n) => { const y = 1 - 2 * (n + .5) / N, r = Math.sqrt(1 - y * y), a = n * 2.399963, x = Math.cos(a) * r, z = Math.sin(a) * r, h = (Math.imul(n ^ 0x9e3779b9, 0x85ebca6b) >>> 0) / 4294967296; return [x, y, z, ...COULEURS[Math.floor((y * 1.1 + Math.sin(x * 2.4 + z) * .5 + 2 + h * .25) * 1.6) % 5], .55 + h * .44, h]; }).flat());
	const COTE = 56, LETTRE = 6.5;
	let tour = 0, elan = .5, image = 0, avant = 0, la = false, tours = 0;
	function battre(t) {
		image = 0;
		if (t - avant > 31) { const dt = Math.min(.05, (t - avant) / 1000); avant = t; tour += dt * elan; elan += (.5 - elan) * dt * 2; bulle.peindre(COTE + 20, COTE + 20, 0, tour, LETTRE); }
		if (la && !document.hidden && !calme) image = requestAnimationFrame(battre);
	}
	const reveiller = () => { if (la && !image) image = requestAnimationFrame(battre); };
	/* La page qui défile la fait rouler. */
	let vu = scrollY;
	addEventListener('scroll', () => { elan = Math.max(-7, Math.min(7, elan + (scrollY - vu) * .02)); vu = scrollY; }, { passive: true });
	document.addEventListener('visibilitychange', reveiller);

	/* Aller d'une place à l'autre : on la pose à l'arrivée, puis on joue le trajet. */
	let hote = null, frappe = 0;
	const lieu = () => { const r = bouton.getBoundingClientRect(); return [r.left, r.top]; };
	function placer() {
		if (!hote) { zone.style.cssText = ''; return; }
		const r = hote.getBoundingClientRect(), AIR = 8;
		zone.style.cssText = `position: absolute; bottom: auto; top: ${(r.bottom + scrollY - COTE - AIR).toFixed(1)}px; right: ${(document.documentElement.clientWidth - r.right + AIR).toFixed(1)}px`;
	}
	function poster(vers, mot) {
		const de = lieu(), bouge = vers !== hote;
		hote = vers; placer();
		if (!la) return;
		if (bouge) { dormir(); elan = 7; const a = lieu(); if (!calme) bouton.animate([{ translate: `${de[0] - a[0]}px ${de[1] - a[1]}px` }, { translate: '0 0' }], { duration: 900, easing: 'cubic-bezier(.4, 0, .2, 1)' }); }
		if (hote) ecrire(mot, bouge && !calme ? 800 : 0);
	}
	function ecrire(mot, delai) {
		clearTimeout(frappe); clearTimeout(sommeil);
		if (!mot) { dormir(); return; }
		let n = calme ? mot.length : 1;
		const lettre = () => { zone.classList.add('est-eveille'); tours = 1; dit.hidden = false; dit.textContent = mot.slice(0, n); if (n < mot.length) { n += 1; frappe = setTimeout(lettre, 90); } };
		frappe = setTimeout(lettre, delai);
	}
	addEventListener('cab:poste', (e) => { const { hote: h = null, mot = '' } = e.detail ?? {}; attend = mot; poster(h, mot); });
	addEventListener('resize', placer);
	let attend = '';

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
	function dormir() { clearTimeout(sommeil); clearTimeout(frappe); zone.classList.remove('est-eveille'); dit.hidden = true; tours = 0; }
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
