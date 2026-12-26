/* window.CabEmballer({ image, nom }) : joue l'emballage et rend une promesse, tenue quand la boîte est dans le panier.
   image : l'<img> d'où part le produit. Une seule horloge : chaque pièce a son heure de départ et sa durée ; toucher l'écran accélère l'horloge, sans rien couper. */
(() => {
	const emballage = document.getElementById('emballage');
	const vol = emballage.querySelector('.vol');
	const haut = emballage.querySelector('.vol__haut');
	const boite = emballage.querySelector('.boite');
	const pan = (nom) => emballage.querySelector(`.pan--${nom}`);
	const objet = emballage.querySelector('[data-boite-objet]');
	const couche = emballage.querySelector('.couche');
	const calme = matchMedia('(prefers-reduced-motion: reduce)');
	const DOUX = 'cubic-bezier(.45, 0, .2, 1)', POSE = 'cubic-bezier(.22, 1, .36, 1)', TOMBE = 'cubic-bezier(.5, 0, .75, .3)';
	let jeu = null, fois = 0;

	/* Un papier froissé : des facettes gris clair, un bord déchiré. Dessiné une fois. */
	function froisser(toile, retourne) {
		const g = toile.getContext('2d'), { width: l, height: h } = toile;
		let graine = retourne ? 7 : 3;
		const hasard = () => { graine = (graine * 16807) % 2147483647; return graine / 2147483647; };
		const bord = (y, force) => { const p = []; for (let x = 0; x <= l; x += 11) p.push([x, y + (hasard() - .5) * force + Math.sin(x / 37) * force * .4]); return p; };
		g.save();
		if (retourne) { g.translate(0, h); g.scale(1, -1); }
		g.beginPath();
		g.moveTo(0, 0); g.lineTo(l, 0);
		bord(h - 22, 22).reverse().forEach(([x, y]) => g.lineTo(x, y));
		g.closePath(); g.fillStyle = '#ffffff'; g.fill(); g.clip();
		for (let n = 0; n < 150; n += 1) {
			const x = hasard() * l, y = hasard() * h, a = 20 + hasard() * 60, t = hasard() * 6.3;
			g.fillStyle = `rgb(60 60 74 / ${(.02 + hasard() * .075).toFixed(3)})`;
			g.beginPath(); g.moveTo(x, y); g.lineTo(x + a * Math.cos(t), y + a * .5 * Math.sin(t)); g.lineTo(x + a * .7 * Math.cos(t + .7), y + a * .6 * Math.sin(t + .7)); g.fill();
		}
		g.restore();
	}

	/* Une ligne : la pièce, ses étapes, quand elle part, combien de temps. Avant son heure, elle garde sa première étape ; après, sa dernière. */
	const jouer = (piece, etapes, depart, duree, courbe = DOUX) => piece.animate(etapes.map((e) => (typeof e === 'string' ? { transform: e } : e)), { delay: depart, duration: duree, easing: courbe, fill: 'both' });

	function ajuster(texte, place) {
		texte.style.fontSize = '';
		const taille = parseFloat(getComputedStyle(texte).fontSize), large = texte.scrollWidth;
		if (large > place) texte.style.fontSize = `${taille * place / large}px`;
	}

	window.CabEmballer = async ({ image, nom = '' }) => {
		if (calme.matches || !emballage.showPopover || !image?.src || jeu) return;
		if (!fois) emballage.querySelectorAll('.soie').forEach((t) => froisser(t, t.matches('.soie--arriere')));
		const r = image.getBoundingClientRect();
		const copie = Object.assign(new Image(), { src: image.currentSrc || image.src, alt: '' });
		objet.replaceChildren(copie);
		await copie.decode().catch(() => {});
		emballage.showPopover();
		const nommer = emballage.querySelector('[data-boite-nom]');
		nommer.textContent = nom;
		ajuster(nommer, pan('avant').offsetWidth - 28);
		emballage.classList.add('est-la');

		const H = pan('avant').offsetHeight, P = pan('fond').offsetHeight, L = pan('fond').offsetWidth;
		const scene = emballage.querySelector('.vol__scene').getBoundingClientRect();
		/* D'où part l'objet, vu depuis la boîte : il quitte sa photo à sa taille, face à nous. */
		const taille = Math.max(.4, Math.min(2.4, r.height / P)), dx = r.left + r.width / 2 - scene.left, dy = r.top + r.height / 2 - scene.top;
		const debout = (x, y, k) => `translateZ(${H / 2}px) rotateX(-90deg) rotateY(24deg) rotateX(34deg) translate3d(${x}px, ${y}px, 70px) scale(${k})`;
		const couchee = (z, penche, k = 1.06) => `translateZ(${z}px) rotateX(${penche}deg) rotateY(0deg) rotateX(0deg) translate3d(0px, ${-H * .17}px, 0) scale(${k})`;

		const lignes = [
			/* 1. La feuille arrive à plat, et se plie : les grands côtés d'abord. */
			jouer(boite, ['rotateX(-52deg) rotateY(-54deg) scale(.55)', 'rotateX(-34deg) rotateY(-24deg) scale(1)'], 0, 900, POSE),
			haut.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, fill: 'both' }),
			jouer(pan('avant'), ['rotateX(0deg)', 'rotateX(94deg)', 'rotateX(90deg)'], 260, 520),
			jouer(pan('arriere'), ['rotateX(0deg)', 'rotateX(-94deg)', 'rotateX(-90deg)'], 320, 520),
			jouer(pan('gauche'), ['rotateY(0deg)', 'rotateY(94deg)', 'rotateY(90deg)'], 460, 480),
			jouer(pan('droite'), ['rotateY(0deg)', 'rotateY(-94deg)', 'rotateY(-90deg)'], 520, 480),
			jouer(pan('bord-gauche'), ['rotateY(0deg)', 'rotateY(90deg)'], 620, 380),
			jouer(pan('bord-droite'), ['rotateY(0deg)', 'rotateY(-90deg)'], 660, 380),
			jouer(pan('bord-avant'), ['rotateX(0deg)', 'rotateX(-90deg)'], 700, 380),
			/* 2. Le papier déborde de chaque côté. */
			jouer(emballage.querySelector('.soie--arriere'), [`translateZ(${H * .5}px) rotateX(-60deg) scaleY(0)`, `translateZ(${H - 6}px) rotateX(-74deg) scaleY(.5)`], 860, 420, POSE),
			jouer(emballage.querySelector('.soie--avant'), [`translateZ(${H * .5}px) rotateX(60deg) scaleY(0)`, `translateZ(${H + 1}px) translateY(2px) rotateX(-80deg) scaleY(.2)`], 920, 420, POSE),
			/* 3. L'objet quitte sa photo, vient au-dessus, se couche, descend, s'enfonce un peu dans le papier et se pose. */
			jouer(couche, [
				{ transform: debout(dx, dy, taille), easing: DOUX },
				{ transform: debout(0, -H * 1.75, 1.02), offset: .4, easing: 'cubic-bezier(.4, 0, .5, 1)' },
				{ transform: couchee(H * 1.55, -44), offset: .64, easing: 'cubic-bezier(.45, .05, .7, .6)' },
				{ transform: couchee(H * .5, -27), offset: .84, easing: 'cubic-bezier(.2, .6, .4, 1)' },
				{ transform: couchee(H * .6, -32), offset: .92, easing: 'cubic-bezier(.4, 0, .4, 1)' },
				{ transform: couchee(H * .57, -31) },
			], 120, 1560, 'linear'),
			/* La boîte encaisse le poids. */
			jouer(haut, ['translateY(0)', { transform: 'translateY(7px)', offset: .35, easing: POSE }, 'translateY(0)'], 1400, 360, 'ease-out'),
		];
		/* 4. Le papier se rabat, le couvercle tombe, la boîte se tasse. */
		lignes.push(
			emballage.querySelector('.soie--avant').animate([{ transform: `translateZ(${H + 1}px) translateY(2px) rotateX(-80deg) scaleY(.2)` }, { transform: `translateZ(${H * 1.02}px) rotateX(50deg) scaleY(.6)`, offset: .45 }, { transform: `translateZ(${H * .97}px) rotateX(179deg) scaleY(.78)` }], { delay: 1760, duration: 440, easing: DOUX, fill: 'forwards' }),
			emballage.querySelector('.soie--arriere').animate([{ transform: `translateZ(${H - 6}px) rotateX(-74deg) scaleY(.5)` }, { transform: `translateZ(${H * .95}px) rotateX(-179deg) scaleY(.8)` }], { delay: 1700, duration: 440, easing: DOUX, fill: 'forwards' }),
			jouer(pan('couvercle'), ['rotateX(0deg)', 'rotateX(27deg)'], 320, 620, POSE),
			pan('couvercle').animate([{ transform: 'rotateX(27deg)' }, { transform: 'rotateX(33deg)', offset: .2, easing: TOMBE }, { transform: 'rotateX(-90deg)', offset: .8 }, { transform: 'rotateX(-86deg)', offset: .9 }, { transform: 'rotateX(-90deg)' }], { delay: 2090, duration: 520, easing: 'ease-out', fill: 'forwards' }),
			boite.animate([{ scale: '1 1 1' }, { scale: '1.03 .94 1.03', offset: .35 }, { scale: '1 1 1' }], { delay: 2500, duration: 300, easing: 'ease-out' }),
		);
		/* 5. Elle s'élance et file d'une seule courbe dans le panier. */
		const panier = [...document.querySelectorAll('.barre__bouton:has(.barre__compteur)')].find((b) => !b.closest('dialog')), but = panier?.getBoundingClientRect();
		const [bx, by] = but ? [but.left + but.width / 2 - innerWidth / 2, but.top + but.height / 2 - innerHeight * .54] : [innerWidth / 2, -innerHeight / 2];
		vol.style.transformOrigin = haut.style.transformOrigin = '50% 54%';
		lignes.push(
			vol.animate([{ transform: 'translateX(0) scale(1)' }, { transform: `translateX(${bx}px) scale(1)` }], { delay: 2860, duration: 620, easing: 'cubic-bezier(.5, 0, .6, 1)', fill: 'forwards' }),
			haut.animate([{ transform: 'translateY(0) scale(1)', easing: 'ease-out' }, { transform: 'translateY(26px) scale(.98)', offset: .2, easing: 'cubic-bezier(.4, 0, .3, 1)' }, { transform: `translateY(${by}px) scale(.07)` }], { delay: 2780, duration: 700, fill: 'forwards' }),
			boite.animate([{ rotate: 'y 0deg' }, { rotate: 'y 200deg' }], { delay: 2860, duration: 620, easing: 'ease-in' }),
		);
		jeu = lignes;
		/* On a déjà vu la boîte : elle va un peu plus vite. */
		const allure = (v) => lignes.forEach((l) => l.updatePlaybackRate(v));
		allure(fois ? 1.6 : 1.1);
		fois += 1;
		const presser = () => allure(3.2);
		emballage.addEventListener('pointerdown', presser);
		window.addEventListener('keydown', presser, { once: true });
		await Promise.all(lignes.map((l) => l.finished)).catch(() => {});
		emballage.removeEventListener('pointerdown', presser);
		window.removeEventListener('keydown', presser);
		panier?.querySelector('.icone').animate([{ scale: 1 }, { scale: 1.28 }, { scale: 1 }], { duration: 320, easing: 'ease-out' });
		emballage.classList.remove('est-la');
		emballage.hidePopover();
		lignes.forEach((l) => l.cancel());
		jeu = null;
	};
	/* Pour l'essai (banc) : l'horloge arrêtée à cet instant. */
	window.CabEmballer.figer = (t) => jeu?.forEach((l) => { l.pause(); l.currentTime = t; });
})();
