/* window.CabEmballer({ image, nom }) : joue l'emballage et rend une promesse, tenue quand la boîte est au panier.
   image : l'<img> d'où part le produit. Une seule horloge : chaque pièce a son heure de départ et sa durée. Rien ne bloque la page : un geste met fin au jeu. */
(() => {
	const emballage = document.getElementById('emballage');
	const vol = emballage.querySelector('.vol');
	const haut = emballage.querySelector('.vol__haut');
	const boite = emballage.querySelector('.boite');
	const pan = (nom) => emballage.querySelector(`.pan--${nom}`);
	const objet = emballage.querySelector('[data-boite-objet]');
	const couche = emballage.querySelector('.couche');
	const feuilles = [...emballage.querySelectorAll('.feuille')];
	const calme = matchMedia('(prefers-reduced-motion: reduce)');
	const DOUX = 'cubic-bezier(.45, 0, .2, 1)', POSE = 'cubic-bezier(.22, 1, .36, 1)';
	const BANDES = 9, MILIEU = 4;
	const envoi = emballage.querySelector('.emballage__envoi');
	let jeu = null, vu = false;

	/* Une feuille de soie : blanche, quelques longs plis à peine gris. */
	function plisser(l, h, graine) {
		const toile = Object.assign(document.createElement('canvas'), { width: l, height: h }), g = toile.getContext('2d');
		const hasard = () => { graine = (graine * 16807) % 2147483647; return graine / 2147483647; };
		g.fillStyle = '#ffffff'; g.fillRect(0, 0, l, h);
		for (let n = 0; n < 26; n += 1) {
			g.save();
			g.translate(hasard() * l, hasard() * h); g.rotate(hasard() * 6.3);
			const large = 24 + hasard() * 90, creux = g.createLinearGradient(0, 0, large, 0), force = .012 + hasard() * .03;
			creux.addColorStop(0, `rgb(70 66 96 / ${force})`); creux.addColorStop(1, 'rgb(70 66 96 / 0)');
			g.fillStyle = creux; g.fillRect(0, -l * (.2 + hasard() * .5), large, l * (.4 + hasard()));
			g.restore();
		}
		return toile;
	}
	/* Ses bandes : celle du milieu, puis chacune accrochée à la précédente, vers la gauche et vers la droite. Chacune a son papier et son côté sombre. */
	function couper(feuille, rang) {
		const papier = plisser(540, 380, 3 + rang * 4), large = papier.width / BANDES;
		const bande = (n, cote) => {
			const b = Object.assign(document.createElement('div'), { className: `bande-soie bande-soie--${cote}` }), c = Object.assign(document.createElement('canvas'), { width: large, height: papier.height });
			c.getContext('2d').drawImage(papier, -n * large, 0);
			b.append(c, document.createElement('i'));
			return b;
		};
		const milieu = bande(MILIEU, 'milieu');
		for (const [cote, sens] of [['gauche', -1], ['droite', 1]]) for (let k = 1, ou = milieu; k <= MILIEU; k += 1) { const b = bande(MILIEU + sens * k, cote); ou.append(b); ou = b; }
		feuille.append(milieu);
	}

	/* Une ligne : la pièce, ses étapes, quand elle part, combien de temps. Avant son heure, elle garde sa première étape ; après, sa dernière. */
	const jouer = (piece, etapes, depart, duree, courbe = DOUX) => piece.animate(etapes.map((e) => (typeof e === 'string' ? { transform: e } : e)), { delay: depart, duration: duree, easing: courbe, fill: 'both' });

	function ajuster(texte, place) {
		texte.style.fontSize = '';
		const taille = parseFloat(getComputedStyle(texte).fontSize), large = texte.scrollWidth;
		if (large > place) texte.style.fontSize = `${taille * place / large}px`;
	}

	/* Fermé, le carton attend : on le tourne au doigt, à la souris ou aux flèches, il garde son élan ; la promesse est tenue quand on l'envoie. */
	function regarder() {
		let x = -34, y = -24, vx = 0, vy = 0, main = null, image = 0, avant = 0;
		const poser = () => { boite.style.transform = `rotateX(${x.toFixed(2)}deg) rotateY(${y.toFixed(2)}deg)`; };
		const tourner = (dx, dy) => { y += dx * .4; x = Math.max(-90, Math.min(90, x - dy * .4)); poser(); };
		function filer(t) {
			const pas = Math.min(40, t - avant), f = Math.exp(-pas / 320);
			avant = t; tourner(vx * pas, vy * pas); vx *= f; vy *= f;
			image = Math.hypot(vx, vy) > .01 ? requestAnimationFrame(filer) : 0;
		}
		const fin = new AbortController(), ecouter = (quoi, faire) => emballage.addEventListener(quoi, faire, { signal: fin.signal });
		poser();
		emballage.classList.add('est-regarde'); emballage.removeAttribute('aria-hidden');
		envoi.hidden = false; envoi.focus({ preventScroll: true });
		ecouter('pointerdown', (e) => { if (e.button || e.target.closest('button')) return; cancelAnimationFrame(image); emballage.setPointerCapture(e.pointerId); main = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp }; vx = vy = 0; });
		ecouter('pointermove', (e) => {
			if (main?.id !== e.pointerId) return;
			const dx = e.clientX - main.x, dy = e.clientY - main.y, dt = Math.max(8, e.timeStamp - main.t);
			vx = vx * .5 + dx / dt * .5; vy = vy * .5 + dy / dt * .5;
			Object.assign(main, { x: e.clientX, y: e.clientY, t: e.timeStamp });
			tourner(dx, dy);
		});
		const lacher = (e) => { if (main?.id !== e.pointerId) return; const repos = e.timeStamp - main.t > 90; main = null; if (repos) return; avant = performance.now(); image = requestAnimationFrame(filer); };
		ecouter('pointerup', lacher); ecouter('pointercancel', lacher);
		return new Promise((envoyer) => {
			const partir = () => { cancelAnimationFrame(image); fin.abort(); envoi.hidden = true; emballage.classList.remove('est-regarde'); emballage.setAttribute('aria-hidden', 'true'); envoyer(); };
			envoi.addEventListener('click', partir, { signal: fin.signal });
			window.addEventListener('keydown', (e) => { const pas = { ArrowLeft: [-40, 0], ArrowRight: [40, 0], ArrowUp: [0, -40], ArrowDown: [0, 40] }[e.key]; if (pas) { e.preventDefault(); tourner(...pas); } else if (e.key === 'Escape') partir(); }, { signal: fin.signal });
		});
	}

	window.CabEmballer = async ({ image, nom = '' }) => {
		if (calme.matches || !emballage.showPopover || !image?.src || jeu) return;
		if (!feuilles[0].firstChild) feuilles.forEach(couper);
		const r = image.getBoundingClientRect();
		const copie = Object.assign(new Image(), { src: image.currentSrc || image.src, alt: '' });
		objet.replaceChildren(copie);
		await copie.decode().catch(() => {});
		emballage.showPopover();
		const nommer = emballage.querySelector('[data-boite-nom]');
		nommer.textContent = nom;
		ajuster(nommer, pan('avant').offsetWidth - 28);
		emballage.classList.add('est-la');

		/* L'objet tient dans la boîte avec de l'air de chaque côté, quelle que soit sa forme. */
		const H = pan('avant').offsetHeight, P = pan('fond').offsetHeight, L = pan('fond').offsetWidth;
		const forme = (copie.naturalWidth || 1) / (copie.naturalHeight || 1), h = Math.min(P * .78, L * .78 / forme), l = h * forme;
		objet.style.width = `${l}px`; objet.style.height = `${h}px`;
		const scene = emballage.querySelector('.vol__scene').getBoundingClientRect();
		/* D'où part l'objet, vu depuis la boîte : il quitte sa photo à sa taille, face à nous. */
		const taille = Math.max(.4, Math.min(2.4, Math.min(r.height / h, r.width / l) || 1)), dx = r.left + r.width / 2 - scene.left, dy = r.top + r.height / 2 - scene.top;
		const debout = (x, y, k) => `translateZ(${H / 2}px) rotateX(-90deg) rotateY(24deg) rotateX(34deg) translate3d(${x}px, ${y}px, 70px) scale(${k})`;
		const couchee = (z, penche) => `translateZ(${z}px) rotateX(${penche}deg) rotateY(0deg) rotateX(0deg) translate3d(0px, 0px, 0px) scale(1)`;

		const lignes = [
			haut.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 140, fill: 'both' }),
			/* 1. Le carton se monte. */
			jouer(boite, ['rotateX(-40deg) rotateY(-34deg) scale(.86)', 'rotateX(-34deg) rotateY(-24deg) scale(1)'], 0, 520, POSE),
			jouer(pan('avant'), ['rotateX(0deg)', 'rotateX(90deg)'], 40, 380),
			jouer(pan('arriere'), ['rotateX(0deg)', 'rotateX(-90deg)'], 40, 380),
			jouer(pan('gauche'), ['rotateY(0deg)', 'rotateY(90deg)'], 100, 380),
			jouer(pan('droite'), ['rotateY(0deg)', 'rotateY(-90deg)'], 100, 380),
			jouer(pan('bord-gauche'), ['rotateY(0deg)', 'rotateY(90deg)'], 180, 300),
			jouer(pan('bord-droite'), ['rotateY(0deg)', 'rotateY(-90deg)'], 180, 300),
			jouer(pan('bord-avant'), ['rotateX(0deg)', 'rotateX(-90deg)'], 180, 300),
			jouer(pan('couvercle'), ['rotateX(0deg)', { transform: 'rotateX(22deg)', offset: .4 }, { transform: 'rotateX(22deg)', offset: .78, easing: DOUX }, 'rotateX(-90deg)'], 60, 1540, 'linear'),
			/* 2. L'objet quitte sa photo, vient au-dessus, se couche et se pose au fond. */
			jouer(couche, [
				{ transform: debout(dx, dy, taille), easing: 'cubic-bezier(.4, 0, .4, 1)' },
				{ transform: debout(0, -H * 1.6, 1), offset: .42, easing: 'cubic-bezier(.4, 0, .7, .7)' },
				{ transform: couchee(H * 1.4, -24), offset: .72, easing: 'cubic-bezier(.3, .4, .3, 1)' },
				{ transform: couchee(H * .3, -4) },
			], 40, 860, 'linear'),
		];
		/* 3. Les feuilles, une à une : le milieu touche d'abord, les bords suivent et s'aplatissent. */
		feuilles.forEach((feuille, n) => {
			const depart = 640 + n * 140, duree = 520, z = H * (.6 + n * .04), biais = [-1.5, 1.5, 0][n], cote = [-1, 1, -.5][n];
			lignes.push(jouer(feuille, [`translate3d(${cote * L * .2}px, ${-P * .16}px, ${H * 2.5}px) rotateX(-16deg) rotateY(${cote * 12}deg) rotateZ(${biais * 5}deg)`, `translate3d(0px, 0px, ${z}px) rotateX(0deg) rotateY(0deg) rotateZ(${biais}deg)`], depart, duree, 'cubic-bezier(.35, .2, .2, 1)'));
			const poser = (b, k, sens) => {
				const [papier, sombre] = b.children, t = depart + k * 16;
				lignes.push(papier.animate([{ opacity: 0 }, { opacity: 1 }], { delay: depart, duration: 90, fill: 'both' }), sombre.animate([{ opacity: 0 }, { opacity: .03 + k * .03, offset: .2 }, { opacity: .03 + k * .03, offset: .5 }, { opacity: 0 }], { delay: t, duration: duree, fill: 'both' }));
				if (sens) lignes.push(jouer(b, [`rotateY(${sens * (6 + k * 2)}deg)`, { transform: `rotateY(${sens * (10 + k * 4)}deg)`, offset: .45 }, `rotateY(${sens * .5}deg)`], t, duree, 'cubic-bezier(.4, 0, .25, 1)'));
			};
			poser(feuille.firstChild, 0, 0);
			feuille.querySelectorAll('.bande-soie--gauche').forEach((b, k) => poser(b, k + 1, 1));
			feuille.querySelectorAll('.bande-soie--droite').forEach((b, k) => poser(b, k + 1, -1));
		});
		/* 4. La boîte fermée part au panier, d'une seule courbe. */
		const panier = [...document.querySelectorAll('.barre__bouton:has(.barre__compteur)')].find((b) => !b.closest('dialog')), but = panier?.getBoundingClientRect();
		const [bx, by] = but ? [but.left + but.width / 2 - innerWidth / 2, but.top + but.height / 2 - innerHeight * .54] : [innerWidth / 2, -innerHeight / 2];
		vol.style.transformOrigin = haut.style.transformOrigin = '50% 54%';
		const depart = envoi ? 0 : 1540, voler = () => [
			vol.animate([{ transform: 'translateX(0px)' }, { transform: `translateX(${bx}px)` }], { delay: depart, duration: 360, easing: 'cubic-bezier(.5, 0, .6, 1)', fill: 'forwards' }),
			haut.animate([{ transform: 'translateY(0px) scale(1)' }, { transform: `translateY(${by}px) scale(.06)` }], { delay: depart, duration: 360, easing: 'cubic-bezier(.5, 0, .3, 1)', fill: 'forwards' }),
		];
		if (!envoi) lignes.push(...voler());
		jeu = lignes;
		if (vu) lignes.forEach((a) => a.updatePlaybackRate(1.3));
		vu = true;
		const finir = () => lignes.forEach((a) => a.finish());
		const gestes = ['pointerdown', 'keydown', 'wheel'];
		gestes.forEach((g) => window.addEventListener(g, finir, { once: true, passive: true }));
		await Promise.all(lignes.map((a) => a.finished)).catch(() => {});
		gestes.forEach((g) => window.removeEventListener(g, finir));
		if (envoi) {
			/* L'angle de la boîte passe de son animation à la main. */
			boite.getAnimations().forEach((a) => a.cancel());
			await regarder();
			const vols = voler();
			lignes.push(...vols);
			await Promise.all(vols.map((a) => a.finished)).catch(() => {});
			boite.style.transform = '';
		}
		emballage.classList.remove('est-la');
		emballage.hidePopover();
		lignes.forEach((a) => a.cancel());
		jeu = null;
	};
	/* Pour l'essai (banc) : l'horloge arrêtée à cet instant. */
	window.CabEmballer.figer = (t) => jeu?.forEach((a) => { a.pause(); a.currentTime = t; });
})();
