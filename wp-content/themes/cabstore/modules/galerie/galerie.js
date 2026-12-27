/*
 * La galerie d'une fiche (fiche.js l'appelle). Une vignette montre sa photo ou sa vidéo ; celle d'une couleur choisit la couleur.
 * Au doigt, on glisse. Toucher la photo ouvre la grande vue : chevrons, flèches du clavier, glisser, double appui ou pincement pour zoomer.
 */
window.CabGalerie = (page) => {
	const minis = [...page.querySelectorAll('.galerie__mini')];
	const vue = page.querySelector('.galerie__vue');
	const image = page.querySelector('.galerie__image');
	const liste = page.querySelector('.galerie__liste');
	const grande = page.querySelector('.grande');
	const calme = matchMedia('(prefers-reduced-motion: reduce)');
	const active = () => Math.max(0, minis.findIndex((m) => m.classList.contains('est-active')));
	const film = (adresse) => Object.assign(document.createElement('video'), { src: adresse, muted: true, loop: true, autoplay: true, playsInline: true });
	const entrer = (element, sens) => { if (!calme.matches) element.animate([{ opacity: 0, transform: sens ? `translateX(${sens * 24}px)` : 'none' }, { opacity: 1, transform: 'none' }], { duration: 200, easing: 'cubic-bezier(.23, 1, .32, 1)' }); };

	/* La vignette choisie reste en vue dans sa liste, sans faire bouger la page. */
	function suivre(boite, mini) {
		boite.scrollTo({ left: mini.offsetLeft - (boite.clientWidth - mini.offsetWidth) / 2, top: mini.offsetTop - (boite.clientHeight - mini.offsetHeight) / 2, behavior: calme.matches ? 'instant' : 'smooth' });
	}
	function poser(mini, sens = 0, net = false) {
		if (mini.classList.contains('est-active')) return;
		minis.forEach((m) => m.classList.toggle('est-active', m === mini));
		suivre(liste, mini);
		vue.querySelector('video')?.remove();
		image.hidden = Boolean(mini.dataset.video);
		if (mini.dataset.video) image.after(film(mini.dataset.video));
		else {
			/* La photo d'avant s'en va, l'autre arrive ; au doigt, elle suit le geste. */
			const cadre = image.parentElement, avant = !net && !sens && !image.hidden && image.currentSrc ? cadre.cloneNode(true) : null;
			[image, ...page.querySelectorAll('[data-recap-photo] img')].forEach((i) => { i.removeAttribute('srcset'); i.src = mini.dataset.image; });
			if (avant) {
				cadre.before(avant);
				image.decode().catch(() => {}).then(() => CabPassage(cadre, avant, () => avant.remove()));
				return;
			}
		}
		if (!net) entrer(image.parentElement, sens);
	}
	function prendre(mini, sens) {
		const choix = mini.dataset.pour && page.querySelector(`.choix[data-pour="${mini.dataset.pour}"] [data-valeur="${mini.dataset.choixPhoto}"]`);
		poser(mini, sens);
		if (choix && !choix.disabled) choix.click();
	}
	minis.forEach((mini) => mini.addEventListener('click', () => prendre(mini, 0)));
	if (liste) {
		let depart = null;
		const tirer = (x) => { vue.firstElementChild.style.translate = x ? `${x}px` : ''; };
		vue.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') depart = e.clientX; });
		vue.addEventListener('pointermove', (e) => { if (depart !== null) tirer((e.clientX - depart) * .6); });
		vue.addEventListener('pointerup', (e) => {
			if (depart === null) return;
			const ecart = e.clientX - depart;
			depart = null;
			tirer(0);
			if (Math.abs(ecart) < 40) return;
			const sens = ecart < 0 ? 1 : -1;
			if (minis[active() + sens]) prendre(minis[active() + sens], sens);
		});
		vue.addEventListener('pointercancel', () => { depart = null; tirer(0); });
	}

	if (grande) {
		const scene = grande.querySelector('.grande__scene');
		const petites = grande.querySelector('.grande__liste'), traits = grande.querySelector('.grande__traits');
		const chevrons = [...grande.querySelectorAll('.grande__chevron')];
		const doigts = new Map();
		let place = { z: 1, x: 0, y: 0 };
		let debut = null;
		let tape = null;

		function placer(z, x, y) {
			const bord = (taille) => (z - 1) * taille / 2;
			const borner = (n, max) => Math.min(max, Math.max(-max, n));
			place = z > 1 ? { z, x: borner(x, bord(scene.clientWidth)), y: borner(y, bord(scene.clientHeight)) } : { z: 1, x, y: 0 };
			scene.firstElementChild.style.transform = `translate(${place.x}px, ${place.y}px) scale(${place.z})`;
		}
		function dessiner(sens = 0) {
			const mini = minis[active()];
			const objet = mini?.dataset.video ? film(mini.dataset.video) : Object.assign(new Image(), { src: mini?.dataset.grande || image.currentSrc, alt: '', draggable: false });
			scene.replaceChildren(objet);
			placer(1, 0, 0);
			if (sens !== null) entrer(objet, sens);
			if (!petites) return;
			[...petites.children].forEach((p, i) => p.classList.toggle('est-active', i === active()));
			[...traits.children].forEach((t, i) => t.toggleAttribute('aria-current', i === active()));
			suivre(petites, petites.children[active()]);
			chevrons[0].disabled = active() === 0;
			chevrons[1].disabled = active() === minis.length - 1;
		}
		function aller(rang, sens) {
			if (!minis[rang] || rang === active()) return;
			prendre(minis[rang], sens);
			dessiner(sens);
		}
		page.querySelector('.galerie__ouvrir').addEventListener('click', () => {
			if (petites && !petites.children.length) { petites.append(...minis.map((m) => m.cloneNode(true))); traits.append(...minis.map((m) => { const t = Object.assign(document.createElement('button'), { type: 'button' }); t.setAttribute('aria-label', m.getAttribute('aria-label')); return t; })); }
			grande.showModal();
			dessiner(null);
		});
		/* Fermée, elle ne garde rien qui tourne. */
		grande.addEventListener('close', () => scene.replaceChildren());
		petites?.addEventListener('click', (e) => { const p = e.target.closest('.galerie__mini'); if (p) aller([...petites.children].indexOf(p), 0); });
		traits?.addEventListener('click', (e) => { const n = [...traits.children].indexOf(e.target.closest('button')); if (n >= 0) aller(n, Math.sign(n - active())); });
		chevrons.forEach((c) => c.addEventListener('click', () => aller(active() + Number(c.dataset.pas), Number(c.dataset.pas))));
		grande.addEventListener('keydown', (e) => {
			const pas = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
			if (pas) { e.preventDefault(); aller(active() + pas, pas); }
		});

		/* Un doigt déplace ou fait glisser, deux doigts zooment autour de leur milieu. Tout se compte depuis le centre de la scène. */
		function lire() {
			const { left, top, width, height } = scene.getBoundingClientRect();
			const points = [...doigts.values()].map(([x, y]) => [x - left - width / 2, y - top - height / 2]);
			const [a, b = a] = points;
			return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, loin: Math.hypot(a[0] - b[0], a[1] - b[1]), deux: points.length > 1 };
		}
		const reprendre = () => { debut = doigts.size ? { ...lire(), place } : null; };
		scene.addEventListener('pointerdown', (e) => {
			if (e.button) return;
			doigts.set(e.pointerId, [e.clientX, e.clientY]);
			scene.setPointerCapture(e.pointerId);
			scene.classList.add('est-tenue');
			reprendre();
		});
		scene.addEventListener('pointermove', (e) => {
			if (!doigts.has(e.pointerId)) return;
			doigts.set(e.pointerId, [e.clientX, e.clientY]);
			const ici = lire();
			const z = ici.deux ? Math.min(4, Math.max(1, debut.place.z * ici.loin / debut.loin)) : debut.place.z;
			if (z === 1 && !ici.deux) { if (petites) placer(1, (ici.x - debut.x) * .6, 0); return; }
			const part = z / debut.place.z;
			placer(z, ici.x - part * (debut.x - debut.place.x), ici.y - part * (debut.y - debut.place.y));
		});
		function lacher(e) {
			if (!doigts.has(e.pointerId)) return;
			const fin = lire();
			const parti = debut;
			doigts.delete(e.pointerId);
			reprendre();
			if (doigts.size) return;
			scene.classList.remove('est-tenue');
			if (e.type === 'pointercancel' || fin.deux) { if (place.z === 1) placer(1, 0, 0); return; }
			const ecart = fin.x - parti.x;
			if (Math.hypot(ecart, fin.y - parti.y) < 8) {
				/* Deux appuis au même endroit : on s'approche de ce point, ou on revient. */
				if (tape && e.timeStamp - tape.quand < 320 && Math.hypot(fin.x - tape.x, fin.y - tape.y) < 32) {
					tape = null;
					if (place.z > 1) placer(1, 0, 0); else placer(2.5, -1.5 * fin.x, -1.5 * fin.y);
				} else tape = { quand: e.timeStamp, x: fin.x, y: fin.y };
				return;
			}
			if (place.z > 1) return;
			placer(1, 0, 0);
			if (Math.abs(ecart) > 50) aller(active() - Math.sign(ecart), -Math.sign(ecart));
		}
		scene.addEventListener('pointerup', lacher);
		scene.addEventListener('pointercancel', lacher);
	}

	return {
		/* La photo d'une version. Hors de la liste, elle remplace seulement l'image. */
		montrer(adresse) {
			const mini = minis.find((m) => m.dataset.image === adresse);
			if (mini) poser(mini);
			else if (image && image.src !== adresse) { image.removeAttribute('srcset'); image.src = adresse; }
		},
		montrerChoix(nom, valeur) {
			const mini = minis.find((m) => m.dataset.pour === nom && m.dataset.choixPhoto === valeur);
			if (mini) poser(mini, 0, true);
		},
	};
};
