/*
 * Un objet est à une place p sur le rail : 0 devant, 1 à sa droite, -1 à sa gauche. Plus il est loin, plus il est petit et haut vers la droite.
 * Le rail est fixe, les socles glissent dessus ; il fait une boucle dès trois objets. Un geste s'interrompt à tout moment ; la boucle dort dès que rien ne bouge.
 */
document.querySelectorAll('[data-defile]').forEach((zone) => {
	const scene = zone.querySelector('.defile__scene'), geants = zone.querySelector('.defile__geants'), fil = zone.querySelector('.defile__fil');
	const infos = zone.querySelector('.defile__pied .defile__infos'), tout = zone.querySelector('.defile__tout'), rayons = zone.querySelector('.defile__rayons');
	const cartes = [...rayons.querySelectorAll('[data-file]')];
	const form = zone.querySelector('form'), voir = form.querySelector('a'), graduations = zone.querySelector('.defile__graduations');
	const calme = matchMedia('(prefers-reduced-motion: reduce)');
	const VUS = 3.2, CRAN = 56;
	const borner = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
	const doux = (t) => t * t * (3 - 2 * t);

	const files = [...zone.querySelectorAll('.defile__file')].map((boite, n) => ({
		boite, n, tete: 0, cible: 0, devant: -1,
		objets: [...boite.children].map((el) => ({ el, photo: el.querySelector('i'), plan: null })),
	}));
	const L = { pas: 0, objet: 0, unite: 1 };
	const matiere = new Image();
	let ici = null, visible = false, image = 0, avant = 0, main = null, cran = null;

	/* La place sur la boucle, ramenée au plus court. */
	const place = (f, i) => {
		const n = f.objets.length, p = i - f.tete;
		return n < 3 ? p : p - n * Math.round(p / n);
	};
	const rang = (f) => { const n = f.objets.length; return ((Math.round(f.tete) % n) + n) % n; };
	const limiter = (f, v) => (f.objets.length < 3 ? borner(v, 0, f.objets.length - 1) : v);

	/* Un point du rail : il part bas à gauche, passe devant, et remonte à droite en s'éloignant. */
	const point = (p) => {
		const loin = 1 - Math.cos(borner(p * .54, -1.75, 1.75)), pres = doux(borner(1 - Math.abs(p)));
		return {
			x: L.pas * p * (1 - .04 * Math.min(4, Math.abs(p))),
			y: (1 - pres) * L.objet * -.07 - Math.max(0, p) ** 1.4 * L.objet * .13 - loin * L.objet * .05,
			grand: (.56 + .44 * pres) / (1 + loin * .55),
		};
	};
	function poser(f) {
		const bord = f.objets.length < 3 ? VUS : Math.min(VUS, f.objets.length / 2);
		f.objets.forEach((o, i) => {
			const p = place(f, i), la = point(p), voile = borner((bord - Math.abs(p)) * 2.5);
			o.el.style.transform = `translate3d(${la.x.toFixed(1)}px, ${la.y.toFixed(1)}px, 0) scale(${la.grand.toFixed(4)})`;
			o.el.style.opacity = voile.toFixed(2);
			o.el.style.pointerEvents = voile < .5 ? 'none' : '';
			const plan = 100 - Math.round(Math.abs(p) * 10);
			if (plan !== o.plan) { o.plan = plan; o.el.style.zIndex = plan; }
		});
		graduations.firstElementChild.style.transform = `translateX(${(-CRAN * (f.tete - Math.floor(f.tete))).toFixed(1)}px)`;
	}
	/* Le vide sous l'objet dans sa photo, pour qu'il touche son socle. */
	function asseoir({ photo }) {
		const im = photo.querySelector('img');
		im?.decode().then(() => {
			const N = 80, g = Object.assign(document.createElement('canvas'), { width: N, height: N }).getContext('2d', { willReadFrequently: true });
			const k = Math.min(N / im.naturalWidth, N / im.naturalHeight), l = im.naturalWidth * k, h = im.naturalHeight * k;
			g.drawImage(im, (N - l) / 2, (N - h) / 2, l, h);
			const { data } = g.getImageData(0, 0, N, N);
			let fin = data.length - 1;
			while (fin > 0 && data[fin] < 60) fin -= 4;
			photo.style.transform = `translateY(${(1 - Math.ceil(fin / 4 / N) / N) * 100}%)`;
		}).catch(() => {});
	}

	/* Un autre objet passe devant : son grand nom, son prix, ses gestes. */
	function dire(f) {
		f.devant = rang(f);
		const { el } = f.objets[f.devant], nom = el.querySelector('h3').textContent, fondu = { duration: calme.matches ? 1 : 260, easing: 'ease-out' };
		if (geants.lastElementChild?.textContent !== nom) {
			[...geants.children].forEach((g) => { g.animate({ opacity: 0 }, { ...fondu, fill: 'forwards' }).finished.then(() => g.remove(), () => {}); });
			const neuf = Object.assign(document.createElement('span'), { textContent: nom });
			neuf.style.setProperty('--lettres', Math.max(4, [...nom].length));
			geants.append(neuf);
			neuf.animate({ opacity: [0, 1] }, fondu);
		}
		infos.replaceChildren(...[...el.querySelector('.defile__infos').children].map((e) => e.cloneNode(true)));
		voir.href = el.href;
		const ajout = el.dataset.ajout ? JSON.parse(el.dataset.ajout) : null;
		form.classList.toggle('est-seul', !ajout);
		form.querySelectorAll('input').forEach((c) => c.remove());
		if (!ajout) return;
		form.dataset.offre = JSON.stringify(ajout.offre);
		/* Le tiroir du panier emballe cet objet-là (modules/tiroir-panier). */
		form.produit = el;
		form.prepend(...Object.entries(ajout.champs).map(([name, value]) => Object.assign(document.createElement('input'), { type: 'hidden', name, value })));
	}

	function battre(maintenant) {
		const dt = borner((maintenant - avant) / 1000, 0, .05), tenu = main?.glisse || cran;
		avant = maintenant;
		if (calme.matches || Math.abs(ici.cible - ici.tete) < .001) ici.tete = ici.cible;
		else if (!main?.glisse) ici.tete = ici.cible + (ici.tete - ici.cible) * Math.exp(-8 * dt);
		if (rang(ici) !== ici.devant) dire(ici);
		poser(ici);
		image = visible && (tenu || ici.tete !== ici.cible) ? requestAnimationFrame(battre) : 0;
	}
	function reveiller() {
		if (image || !visible || !ici) return;
		avant = performance.now() - 16;
		image = requestAnimationFrame(battre);
	}

	const charger = (f) => {
		if (!f || f.charge) return;
		f.charge = true;
		f.boite.querySelectorAll('[loading=lazy]').forEach((im) => { im.loading = 'eager'; });
		f.objets.forEach(asseoir);
	};
	/* Un rayon prend la place d'un autre. */
	function entrer(f) {
		if (f === ici) return;
		if (ici) ici.boite.hidden = true;
		ici = f;
		charger(f); charger(files[f.n + 1]);
		f.boite.hidden = false;
		if (!calme.matches) f.boite.animate({ opacity: [0, 1] }, { duration: 300, easing: 'ease-out' });
		cartes.forEach((c, n) => { if (n === f.n) c.setAttribute('aria-current', 'true'); else c.removeAttribute('aria-current'); });
		tout.href = cartes[f.n].href;
		tout.setAttribute('aria-label', `${tout.textContent.trim()} ${cartes[f.n].textContent.trim()}`);
		dire(f);
		poser(f);
	}
	const avancer = (pas) => { ici.cible = limiter(ici, Math.round(ici.cible) + pas); reveiller(); };

	/* Une carte choisit son rayon ; déjà choisie, elle y mène, comme « Tout le rayon ». */
	rayons.addEventListener('click', (e) => {
		const n = cartes.indexOf(e.target.closest('a'));
		if (n < 0 || files[n] === ici || e.metaKey || e.ctrlKey || e.shiftKey) return;
		e.preventDefault();
		entrer(files[n]);
	});
	zone.addEventListener('click', (e) => { const b = e.target.closest('[data-pas]'); if (b) avancer(Number(b.dataset.pas)); });
	zone.addEventListener('keydown', (e) => {
		const pas = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
		if (!pas) return;
		e.preventDefault();
		if (!rayons.contains(e.target)) { avancer(pas); return; }
		const liens = [...rayons.children], suivante = liens[(liens.indexOf(document.activeElement) + pas + liens.length) % liens.length];
		suivante.focus({ preventScroll: true });
		if (cartes.includes(suivante)) entrer(files[cartes.indexOf(suivante)]);
	});
	/* Le bouton ouvre l'objet de devant : c'est lui qui a la photo que la fiche montre en attendant. */
	voir.addEventListener('click', (e) => {
		if (e.metaKey || e.ctrlKey || e.shiftKey) return;
		e.preventDefault();
		ici.objets[ici.devant].el.click();
	});
	/* Ajouter : l'emballage (modules/emballage) prend la première photo visible ; celle de devant passe en tête. */
	zone.addEventListener('submit', () => { ici.boite.prepend(ici.objets[ici.devant].el); });

	/* Glisser : le rail suit le doigt, l'élan choisit où il s'arrête. Le défilement de la page reste au doigt (touch-action). */
	let glissait = false;
	scene.addEventListener('pointerdown', (e) => {
		if (e.button) return;
		glissait = false;
		main = { id: e.pointerId, x: e.clientX, tete: 0, glisse: false, passe: [[e.timeStamp, e.clientX]] };
	});
	scene.addEventListener('pointermove', (e) => {
		if (e.pointerId !== main?.id) return;
		if (!main.glisse) {
			if (Math.abs(e.clientX - main.x) < 7) return;
			main.glisse = glissait = true;
			main.x = e.clientX;
			main.tete = ici.tete;
			scene.setPointerCapture(main.id);
		}
		main.passe.push([e.timeStamp, e.clientX]);
		if (main.passe.length > 5) main.passe.shift();
		ici.tete = ici.cible = limiter(ici, main.tete - (e.clientX - main.x) / L.unite);
		reveiller();
	});
	['pointerup', 'pointercancel'].forEach((geste) => scene.addEventListener(geste, (e) => {
		if (e.pointerId !== main?.id) return;
		if (main.glisse) {
			const [t0, x0] = main.passe[0];
			const elan = e.timeStamp - t0 < 160 ? (e.clientX - x0) / Math.max(16, e.timeStamp - t0) : 0;
			ici.cible = limiter(ici, Math.round(ici.tete - borner(elan * 190 / L.unite, -2, 2)));
		}
		main = null;
		reveiller();
	}));
	/* Les graduations se tirent aussi : un cran, un produit. */
	graduations.addEventListener('pointerdown', (e) => { cran = { x: e.clientX, tete: ici.cible }; graduations.setPointerCapture(e.pointerId); });
	graduations.addEventListener('pointermove', (e) => { if (cran) { ici.cible = limiter(ici, cran.tete - (e.clientX - cran.x) / CRAN); reveiller(); } });
	['pointerup', 'pointercancel'].forEach((geste) => graduations.addEventListener(geste, () => { if (!cran) return; cran = null; ici.cible = Math.round(ici.cible); reveiller(); }));
	/* Un objet de côté vient devant ; celui de devant s'ouvre. */
	scene.addEventListener('click', (e) => {
		if (glissait) { glissait = false; e.preventDefault(); e.stopPropagation(); return; }
		const el = e.target.closest('.defile__objet'), i = ici.objets.findIndex((o) => o.el === el);
		if (i < 0 || i === ici.devant) return;
		e.preventDefault();
		ici.cible = limiter(ici, Math.round(ici.cible + place(ici, i)));
		reveiller();
	});

	/* Le rail, dessiné une fois par taille : la matière suit la courbe tranche par tranche, une arête claire dessus, une arête foncée dessous. */
	function tracer() {
		if (!matiere.naturalWidth) return;
		const k = Math.min(2, devicePixelRatio), l = scene.clientWidth, g = fil.getContext('2d'), sol = parseFloat(getComputedStyle(scene).getPropertyValue('--sol'));
		fil.width = l * k; fil.height = scene.clientHeight * k;
		g.scale(k, k);
		const points = Array.from({ length: 129 }, (_, i) => point((i - 64) / 16)), H = 96;
		let n = 0;
		for (let x = -l / 2; x < l / 2; x += 1 / k) {
			while (n < 127 && points[n + 1].x < x) n += 1;
			const a = points[n], b = points[n + 1], t = borner((x - a.x) / (b.x - a.x || 1));
			const grand = a.grand + (b.grand - a.grand) * t, h = L.objet * .085 * grand, y = sol + a.y + (b.y - a.y) * t + grand * L.objet * .14;
			g.drawImage(matiere, ((x + l) * 1.5) % (matiere.naturalWidth - 2), 0, 1, H, x + l / 2, y, 1.2 / k, h);
			g.fillStyle = '#ffffffd9'; g.fillRect(x + l / 2, y, 1.2 / k, h * .2);
			g.fillStyle = '#0000002e'; g.fillRect(x + l / 2, y + h * .82, 1.2 / k, h * .18);
		}
	}
	function tailler() {
		L.objet = parseFloat(getComputedStyle(files[0].objets[0].photo).width) || L.objet;
		L.pas = borner(scene.clientWidth * .565, L.objet * 1.3, L.objet * 1.62);
		L.unite = point(1).x;
		tracer();
		poser(ici);
	}

	zone.classList.add('est-pret');
	zone.dataset.emballe = '';
	zone.querySelector('.defile__rail').classList.remove('bande');
	scene.tabIndex = 0;
	tout.hidden = false;
	files.forEach((f) => { f.boite.hidden = true; f.objets.forEach((o) => { o.el.tabIndex = -1; }); });
	entrer(files[0]);
	matiere.src = fil.dataset.matiere;
	matiere.decode().then(tracer).catch(() => {});
	new ResizeObserver(tailler).observe(scene);
	new IntersectionObserver(([vu]) => { visible = vu.isIntersecting; reveiller(); }).observe(scene);
});
