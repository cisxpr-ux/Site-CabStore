/*
 * Le défilé. Un objet est à une place p sur le rail : 0 devant, 1 à sa droite, -1 à sa gauche. La place donne l'angle, l'angle donne le reste :
 * plus il est loin, plus il est petit, tourné et haut vers la droite. Le câble est fixe, les podiums glissent dessus ; il fait une boucle dès trois objets. Chaque file a sa tête (l'objet de devant, continu) et chaque objet son écart,
 * qui sert à entrer et sortir en file. Tout s'amortit selon le temps écoulé : un geste s'interrompt à tout moment, et la boucle dort dès que rien ne bouge.
 */
document.querySelectorAll('[data-defile]').forEach((zone) => {
	const scene = zone.querySelector('.defile__scene');
	const noms = zone.querySelector('.defile__noms');
	const dit = zone.querySelector('.defile__dit');
	const choix = zone.querySelector('.defile__rayons');
	const boutons = [...(choix?.children ?? [])];
	const form = zone.querySelector('form');
	const voir = form.querySelector('a');
	const graduations = zone.querySelector('.defile__graduations');
	const calme = matchMedia('(prefers-reduced-motion: reduce)');

	const ANGLE = 31 * Math.PI / 180;
	const VUS = 3.2;
	const SAUT = 640;
	const SECOUSSE = 420;
	const borner = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
	const doux = (t) => t * t * (3 - 2 * t);
	const vers = (a, b, vite, dt) => (Math.abs(b - a) < .001 ? b : b + (a - b) * Math.exp(-vite * dt));

	const files = [...zone.querySelectorAll('.defile__file')].map((boite, n) => ({
		boite, n, tete: 0, cible: 0, devant: 0, etat: 'loin', sortie: 0,
		objets: [...boite.children].map((el) => ({ el, photo: el.querySelector('i'), vide: .02, ecart: 0, depart: 0, saut: -1e9, secousse: -1e9, plan: null })),
	}));
	const cable = zone.querySelector('.defile__cable > path');
	const L = { pas: 0, objet: 0, unite: 1 };
	const souris = { x: 0, vu: 0 };
	let ici = -1, visible = false, image = 0, avant = 0, main = null, seul = !calme.matches, minuteur = 0, tours = 0;

	/* La place sur la boucle, ramenée au plus court. */
	const place = (f, i) => {
		const n = f.objets.length;
		const p = i - f.tete;
		return n < 3 ? p : p - n * Math.round(p / n);
	};
	const rang = (f, tete) => { const n = f.objets.length; return ((Math.round(tete) % n) + n) % n; };
	const limiter = (f, v) => (f.objets.length < 3 ? borner(v, 0, f.objets.length - 1) : v);

	/* Un point du câble : il part bas à gauche, passe devant, et remonte à droite en s'éloignant. */
	const point = (p) => {
		const angle = borner(p * ANGLE, -1.75, 1.75);
		const loin = 1 - Math.cos(angle);
		const pres = doux(borner(1 - Math.abs(p)));
		const recul = 1 / (1 + loin * .55);
		return {
			x: L.pas * p * (1 - .04 * Math.min(4, Math.abs(p))),
			y: (1 - pres) * L.objet * -.07 - Math.max(0, p) ** 1.4 * L.objet * .13 - loin * L.objet * .05,
			grand: (.56 + .44 * pres) * recul,
			tour: angle * 180 / Math.PI * -.45,
		};
	};

	function poser(f, maintenant) {
		const bord = f.objets.length < 3 ? VUS : Math.min(VUS, f.objets.length / 2);
		let vit = false;
		f.objets.forEach((o, i) => {
			const base = place(f, i);
			const p = base + o.ecart - souris.vu * .1;
			const la = point(p);
			let { y, tour } = la;
			let leve = 0, ecrase = 1;
			const t = (maintenant - o.saut) / SAUT;
			if (t < 1.5) vit = true;
			if (t >= 0 && t < 1) {
				leve = Math.sin(Math.PI * t) * L.objet * .3;
				tour += 180 * doux(t);
				/* La photo est plate : passé la tranche, on la montre à l'endroit. */
				tour -= 180 * Math.round(tour / 180);
			} else if (t >= 1 && t < 1.5) {
				/* Il retombe : il se tasse, et son podium s'enfonce un peu. */
				const choc = Math.sin((t - 1) * 2 * Math.PI) * (1.5 - t) * 2;
				ecrase = 1 - .035 * choc;
				y += L.objet * .028 * choc;
			}
			const s = (maintenant - o.secousse) / SECOUSSE;
			if (s >= 0 && s < 1) y += Math.sin(s * Math.PI * 2) * (1 - s) * L.objet * .045;
			if (s < 1) vit = true;
			const voile = Math.min(borner((bord - Math.abs(base)) * 2.5), borner((VUS - Math.abs(p)) * 2.5));
			o.el.style.transform = `translate3d(${la.x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${la.grand.toFixed(4)})`;
			o.el.style.opacity = voile.toFixed(2);
			o.el.style.pointerEvents = voile < .5 ? 'none' : '';
			o.photo.style.transform = `perspective(900px) translateY(${(o.vide * L.objet - leve).toFixed(1)}px) rotateY(${tour.toFixed(2)}deg) scaleY(${ecrase.toFixed(3)})`;
			const plan = 100 - Math.round(Math.abs(p) * 10);
			if (plan !== o.plan) { o.plan = plan; o.el.style.zIndex = plan; }
		});
		return vit;
	}
	/* Le vide sous l'objet dans sa photo, pour qu'il touche son podium. */
	function asseoir(o) {
		const im = o.photo.querySelector('img');
		if (!im) return;
		im.decode().then(() => {
			const N = 80, c = Object.assign(document.createElement('canvas'), { width: N, height: N });
			const g = c.getContext('2d', { willReadFrequently: true });
			const k = Math.min(N / im.naturalWidth, N / im.naturalHeight), l = im.naturalWidth * k, h = im.naturalHeight * k;
			g.drawImage(im, (N - l) / 2, (N - h) / 2, l, h);
			const { data } = g.getImageData(0, 0, N, N);
			let fin = data.length - 1;
			while (fin > 0 && data[fin] < 60) fin -= 4;
			o.vide = 1 - Math.ceil(fin / 4 / N) / N;
			reveiller();
		}).catch(() => {});
	}

	function dire(f) {
		const { el } = f.objets[f.devant];
		dit.replaceChildren(el.querySelector('.prix-etiquette').cloneNode(true), Object.assign(document.createElement('span'), { className: 'doux petit', textContent: el.dataset.mots }));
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
	/* Les lettres du nom la sentent aussi, de moins en moins loin du milieu. */
	function secouer() {
		const lettres = [...(noms.lastElementChild?.children ?? [])];
		lettres.forEach((l, i) => {
			const loin = Math.abs(i - (lettres.length - 1) / 2);
			if (loin < 3) l.animate([{ transform: 'none' }, { transform: `translateY(${4 - loin}%)` }, { transform: `translateY(${loin / 2 - 2}%)` }, { transform: 'none' }], { duration: 380, delay: SAUT * .94 + loin * 40, easing: 'ease-out', composite: 'add' });
		});
	}
	/* Un nouvel objet passe devant : il saute en tournant, et sa chute secoue ses voisins. */
	function passer(f, maintenant) {
		const ancien = noms.lastElementChild?.textContent;
		f.devant = rang(f, f.tete);
		dire(f);
		if (ancien !== nomDe(f)) renverser(f.cible > f.tete ? 1 : -1);
		if (calme.matches) return;
		f.objets.forEach((o, i) => { if (i === f.devant) o.saut = maintenant; else o.secousse = maintenant + SAUT * .94 + (Math.abs(place(f, i)) - 1) * 70; });
		secouer();
	}

	function battre(maintenant) {
		const dt = borner((maintenant - avant) / 1000, 0, .05);
		avant = maintenant;
		let vit = Boolean(main?.glisse);
		souris.vu = vers(souris.vu, souris.x, 5, dt);
		if (souris.vu !== souris.x) vit = true;
		files.forEach((f) => {
			if (f.etat === 'loin') return;
			if (!main?.glisse || f.n !== ici) f.tete = calme.matches ? f.cible : vers(f.tete, f.cible, 8.5, dt);
			if (f.tete !== f.cible) vit = true;
			const but = f.etat === 'part' ? f.sortie : 0;
			f.objets.forEach((o) => {
				if (calme.matches) o.ecart = but;
				else if (maintenant >= o.depart) o.ecart = vers(o.ecart, but, f.etat === 'part' ? 4.6 : 6, dt);
				if (o.ecart !== but) vit = true;
			});
			if (f.n === ici) {
				if (rang(f, f.tete) !== f.devant) passer(f, maintenant);
				if (vide && Math.abs(f.cible - f.tete) < .3 && !main?.glisse) lever(f);
				graduations.firstElementChild.style.transform = `translateX(${(-56 * (f.tete - Math.floor(f.tete))).toFixed(1)}px)`;
			}
			if (poser(f, maintenant)) vit = true;
			if (f.etat === 'part' && f.objets.every((o) => Math.abs(o.ecart - but) < 2)) { f.etat = 'loin'; f.boite.hidden = true; }
		});
		image = vit && visible ? requestAnimationFrame(battre) : 0;
	}
	function reveiller() {
		if (image || !visible) return;
		avant = performance.now();
		image = requestAnimationFrame(battre);
	}

	const nomDe = (f) => f.objets[f.devant].el.querySelector('h3').textContent;
	/* L'ancien nom tombe lettre par lettre, chacune poussée par la précédente. */
	let sens = 1, vide = true;
	function renverser(vers) {
		sens = vers;
		vide = true;
		const el = noms.lastElementChild;
		if (!el || el.tombe) return;
		el.tombe = true;
		if (calme.matches) { el.remove(); return; }
		const lettres = sens > 0 ? [...el.children] : [...el.children].reverse();
		Promise.all(lettres.map((l, i) => {
			l.style.transformOrigin = sens > 0 ? '100% 82%' : '0% 82%';
			return l.animate([
				{ transform: 'none', opacity: 1, easing: 'cubic-bezier(.6, 0, .9, .5)' },
				{ transform: `rotate(${sens * 76}deg)`, opacity: 1, offset: .55, easing: 'cubic-bezier(.4, 0, 1, 1)' },
				{ transform: `translateY(60%) rotate(${sens * 96}deg)`, opacity: 0 },
			], { duration: 420, delay: i * Math.min(26, 260 / lettres.length), fill: 'both' }).finished;
		})).then(() => el.remove(), () => el.remove());
	}
	/* Quand le câble ralentit, le nouveau se relève. */
	function lever(f) {
		const mot = nomDe(f), tombe = Boolean(noms.children.length);
		vide = false;
		const el = document.createElement('div');
		el.className = 'defile__nom';
		el.style.setProperty('--lettres', Math.max(4, [...mot].length));
		el.append(...[...mot].map((l) => Object.assign(document.createElement('i'), { textContent: l })));
		noms.append(el);
		if (calme.matches) return;
		(sens > 0 ? [...el.children] : [...el.children].reverse()).forEach((l, i) => {
			l.style.transformOrigin = '50% 82%';
			l.animate([
				{ transform: 'rotateX(-92deg)', opacity: 0 },
				{ transform: 'rotateX(-70deg)', opacity: 1, offset: .15 },
				{ transform: 'rotateX(9deg)', opacity: 1, offset: .72, easing: 'ease-in-out' },
				{ transform: 'none', opacity: 1 },
			], { duration: 620, delay: (tombe ? 330 : 60) + i * 32, fill: 'backwards', easing: 'cubic-bezier(.3, .7, .3, 1)' });
		});
	}

	const charger = (f) => {
		if (!f || f.charge) return;
		f.charge = true;
		f.boite.querySelectorAll('[loading=lazy]').forEach((im) => { im.loading = 'eager'; });
		f.objets.forEach(asseoir);
	};

	function entrer(n) {
		if (n === ici) return;
		const vers = n > ici ? 1 : -1;
		renverser(vers);
		const maintenant = performance.now();
		const vieille = files[ici];
		const f = files[n];
		ici = n;
		if (vieille) {
			vieille.etat = 'part';
			vieille.sortie = -vers * 8;
			vieille.objets.forEach((o, i) => { o.depart = maintenant + (vers * place(vieille, i) + VUS) * 38; });
		}
		charger(f); charger(files[n + 1]); charger(files[n - 1]);
		if (f.etat === 'loin') { f.tete = f.cible = 0; f.objets.forEach((o) => { o.ecart = vers * 7; }); }
		f.etat = 'la';
		f.boite.hidden = false;
		f.objets.forEach((o, i) => { o.depart = maintenant + (vieille ? 240 : 0) + (vers * place(f, i) + VUS) * 46; o.saut = o.secousse = -1e9; });
		f.devant = rang(f, f.tete);
		dire(f);
		if (!calme.matches) f.objets[f.devant].saut = maintenant + 620;
		boutons.forEach((b, i) => b.setAttribute('aria-pressed', i === n));
		const b = boutons[n];
		choix?.scrollTo({ left: b.offsetLeft - boutons[0].offsetLeft - (choix.clientWidth - b.offsetWidth) / 2, behavior: calme.matches ? 'instant' : 'smooth' });
		reveiller();
	}
	function avancer(pas) {
		const f = files[ici];
		f.cible = limiter(f, Math.round(f.cible) + pas);
		reveiller();
	}

	/* Il défile seul, quatre objets par rayon, jusqu'à ce qu'on y touche. */
	function relancer() {
		clearTimeout(minuteur);
		if (!seul || !visible) return;
		minuteur = setTimeout(() => {
			tours += 1;
			if (tours < Math.min(4, files[ici].objets.length)) avancer(1);
			else if (files.length > 1) { tours = 0; entrer((ici + 1) % files.length); } else avancer(1);
			relancer();
		}, tours ? 2600 : 3200);
	}
	const tenir = () => {
		if (!seul) return;
		seul = false;
		clearTimeout(minuteur);
		dit.setAttribute('aria-live', 'polite');
	};
	['pointerdown', 'keydown', 'focusin'].forEach((geste) => zone.addEventListener(geste, tenir, { passive: true }));

	choix?.addEventListener('click', (e) => { const n = boutons.indexOf(e.target.closest('button')); if (n >= 0) entrer(n); });
	zone.addEventListener('click', (e) => { const b = e.target.closest('[data-pas]'); if (b) avancer(Number(b.dataset.pas)); });
	zone.addEventListener('keydown', (e) => {
		const pas = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
		if (!pas) return;
		e.preventDefault();
		if (choix?.contains(e.target)) { const n = (ici + pas + files.length) % files.length; entrer(n); boutons[n].focus({ preventScroll: true }); } else avancer(pas);
	});
	/* Le bouton ouvre l'objet de devant : c'est lui qui a la photo que la fiche montre en attendant. */
	voir.addEventListener('click', (e) => {
		if (e.metaKey || e.ctrlKey || e.shiftKey) return;
		e.preventDefault();
		files[ici].objets[files[ici].devant].el.click();
	});

	/* Ajouter : l'emballage (modules/emballage) prend la première photo visible ; celle de devant passe en tête. */
	zone.addEventListener('submit', () => { const f = files[ici]; f.boite.prepend(f.objets[f.devant].el); });

	/* Glisser : le rail suit le doigt, l'élan choisit où il s'arrête. Le défilement de la page reste au doigt (touch-action). */
	let glissait = false;
	scene.addEventListener('pointerdown', (e) => {
		if (e.button) return;
		glissait = false;
		main = { id: e.pointerId, x: e.clientX, tete: 0, glisse: false, passe: [[e.timeStamp, e.clientX]] };
	});
	scene.addEventListener('pointermove', (e) => {
		if (e.pointerType === 'mouse' && !main && !calme.matches) {
			const r = scene.getBoundingClientRect();
			souris.x = ((e.clientX - r.left) / r.width - .5) * 2;
			reveiller();
		}
		if (!main || e.pointerId !== main.id) return;
		const f = files[ici];
		if (!main.glisse) {
			if (Math.abs(e.clientX - main.x) < 7) return;
			main.glisse = glissait = true;
			main.x = e.clientX;
			main.tete = f.tete;
			scene.setPointerCapture(main.id);
			reveiller();
		}
		main.passe.push([e.timeStamp, e.clientX]);
		if (main.passe.length > 5) main.passe.shift();
		f.tete = f.cible = limiter(f, main.tete - (e.clientX - main.x) / L.unite);
	});
	const lacher = (e) => {
		if (!main || e.pointerId !== main.id) return;
		if (main.glisse) {
			const f = files[ici];
			const [t0, x0] = main.passe[0];
			const elan = e.timeStamp - t0 < 160 ? (e.clientX - x0) / Math.max(16, e.timeStamp - t0) : 0;
			f.cible = limiter(f, Math.round(f.tete - borner(elan * 190 / L.unite, -3, 3)));
		}
		main = null;
		reveiller();
	};
	['pointerup', 'pointercancel'].forEach((geste) => scene.addEventListener(geste, lacher));
	/* Les graduations se tirent aussi : un cran, un produit. */
	let cran = null;
	graduations.addEventListener('pointerdown', (e) => { cran = { x: e.clientX, tete: files[ici].cible }; graduations.setPointerCapture(e.pointerId); });
	graduations.addEventListener('pointermove', (e) => { if (cran) { const f = files[ici]; f.cible = limiter(f, cran.tete - (e.clientX - cran.x) / 56); reveiller(); } });
	['pointerup', 'pointercancel'].forEach((geste) => graduations.addEventListener(geste, () => { if (!cran) return; cran = null; files[ici].cible = Math.round(files[ici].cible); reveiller(); }));
	scene.addEventListener('pointerleave', () => { souris.x = 0; reveiller(); });
	/* Un objet de côté vient devant ; celui de devant s'ouvre. */
	scene.addEventListener('click', (e) => {
		const el = e.target.closest('.defile__objet');
		if (glissait) { glissait = false; e.preventDefault(); e.stopPropagation(); return; }
		if (!el) return;
		const f = files[ici];
		const i = f.objets.findIndex((o) => o.el === el);
		if (i === f.devant) return;
		e.preventDefault();
		if (i < 0) return;
		f.cible = limiter(f, Math.round(f.cible + place(f, i)));
		reveiller();
	});

	function tailler() {
		const style = getComputedStyle(files[0].objets[0].photo);
		L.objet = parseFloat(style.width) || 250;
		L.pas = borner(scene.clientWidth * .565, L.objet * 1.3, L.objet * 1.62);
		L.unite = point(1).x;
		const sol = parseFloat(getComputedStyle(scene).getPropertyValue('--sol'));
		const milieu = scene.clientWidth / 2;
		const epais = L.objet * .022;
		cable.style.strokeWidth = `${epais}px`;
		/* Le câble passe sous les podiums, dans leur épaisseur. */
		cable.setAttribute('d', Array.from({ length: 65 }, (_, i) => { const p = (i - 32) / 8; const { x, y, grand } = point(p); return `${i ? 'L' : 'M'}${(milieu + x).toFixed(1)} ${(sol + y + grand * L.objet * .16).toFixed(1)}`; }).join(''));
		reveiller();
	}

	zone.classList.add('est-pret');
	zone.dataset.emballe = '';
	zone.querySelector('.defile__rail').classList.remove('bande');
	scene.tabIndex = 0;
	files.forEach((f, n) => { f.boite.hidden = n > 0; f.objets.forEach((o) => { o.el.tabIndex = -1; o.el.style.opacity = 0; }); });
	new ResizeObserver(tailler).observe(scene);
	/* Rien ne se joue avant qu'on le voie, ni après. */
	new IntersectionObserver(([vu]) => {
		visible = vu.isIntersecting;
		if (!visible) { clearTimeout(minuteur); return; }
		if (ici < 0) { tailler(); entrer(0); }
		reveiller();
		relancer();
	}, { threshold: .25 }).observe(scene);
	charger(files[0]);
});
