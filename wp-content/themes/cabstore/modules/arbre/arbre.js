/*
 * L'arbre sur son QR (module.php), en cubes, avec trois.js. La scène vient à l'approche, sur grand écran, et ne tourne que lorsqu'elle se voit.
 * Glisser fait tourner l'île ; un appui montre le QR, un autre fait repousser l'arbre. Le dessin de l'arbre vient de Cisup.
 */
(() => {
	const bouton = document.querySelector('[data-arbre]');
	if (!bouton || !matchMedia('(min-width: 861px)').matches) return;
	/* Les quatre couleurs de Google. Les cases du QR en prennent les tons foncés : il se lit sur le sol blanc. Un œil bleu, un rouge, un vert. */
	const COURONNE = ['#4285f4', '#ea4335', '#fbbc04', '#34a853', '#5b95f6', '#ee5f52', '#fcc934', '#4cb869'];
	const CASES = ['#1a56c4', '#c5221f', '#a85b00', '#137333'];
	const YEUX = ['#1a56c4', '#c5221f', '#137333'];
	const TRONC = ['#7a4b2c', '#6a3f24', '#8a5a36'];
	const TERRE = ['#ffffff', '#dfe3e8', '#c5a67c', '#9a7449'];
	const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
	/* Un hasard toujours le même : le même arbre à chaque fois. */
	const hasard = ( graine ) => () => ( graine = ( graine * 16807 ) % 2147483647 ) / 2147483647;
	const doux = ( t ) => t < .5 ? 4 * t * t * t : 1 - ( -2 * t + 2 ) ** 3 / 2;

	// L'arbre en cubes, en unités de case du QR : { x, y, z, sorte } ; sorte : 'tronc' ou 'couronne'
	const pousser = ( n ) => {
		const alea = hasard( 11 );
		const k = n / 25;
		const cubes = new Map();
		const poser = ( x, y, z, sorte ) => {
			const cle = `${ Math.round( x ) },${ Math.round( y ) },${ Math.round( z ) }`;
			if ( ! cubes.has( cle ) || sorte === 'tronc' ) {
				cubes.set( cle, { x: Math.round( x ), y: Math.round( y ), z: Math.round( z ), sorte } );
			}
		};
		// Le tronc : 2 x 2, évasé en 4 x 4 à son pied, de 10 cases de haut
		const haut = Math.round( 10 * k );
		for ( let y = 0; y < haut; y++ ) {
			const r = y < 2 ? 1 : 0;
			for ( let x = -r; x <= 1 + r; x++ ) {
				for ( let z = -r; z <= 1 + r; z++ ) {
					poser( x - .5, y + .5, z - .5, 'tronc' );
				}
			}
		}
		// Les branches : six traits qui partent du haut du tronc vers l'extérieur et le haut ; une boule au bout de chacune
		const bouts = [ [ 0, haut + 6 * k, 0, 5.2 * k ] ];
		for ( let i = 0; i < 6; i++ ) {
			const a = ( i / 6 ) * Math.PI * 2 + alea() * .5;
			const portee = ( 5 + alea() * 2 ) * k;
			const depart = haut - ( 1 + alea() * 3 ) * k;
			const [ bx, by, bz ] = [ Math.cos( a ) * portee, depart + ( 3 + alea() * 3 ) * k, Math.sin( a ) * portee ];
			for ( let t = 0; t <= 1; t += .08 ) {
				poser( bx * t, depart + ( by - depart ) * t, bz * t, 'tronc' );
			}
			bouts.push( [ bx, by + 1.5 * k, bz, ( 3.4 + alea() * 1.2 ) * k ] );
		}
		// La couronne : une boule bosselée autour de chaque bout ; on garde la peau et une couche dessous (plein au regard)
		for ( const [ cx, cy, cz, r ] of bouts ) {
			const R = Math.ceil( r + 1 );
			for ( let x = -R; x <= R; x++ ) {
				for ( let y = -R; y <= R; y++ ) {
					for ( let z = -R; z <= R; z++ ) {
						const d = Math.hypot( x, y * 1.15, z );
						const bosse = r + Math.sin( x * 1.7 + z ) * .45 + Math.cos( y * 1.3 - x ) * .35;
						if ( d <= bosse && d > bosse - 2.2 ) {
							poser( cx + x, cy + y, cz + z, 'couronne' );
						}
					}
				}
			}
		}
		return [ ...cubes.values() ];
	};

	async function ouvrir() {
		await new Promise((oui, non) => { if (window.THREE) return oui(); const s = Object.assign(document.createElement('script'), { src: bouton.dataset.trois, onload: oui, onerror: non }); document.head.append(s); });
		const T = window.THREE;
		const rangs = bouton.dataset.arbre.trim().split(/\s+/);
		const n = rangs.length;
		const alea = hasard(5);
		const pris = (liste) => liste[Math.floor(alea() * liste.length)];
		const oeil = (x, y) => (x < 7 && y < 7 ? 0 : x >= n - 7 && y < 7 ? 1 : x < 7 && y >= n - 7 ? 2 : -1);

		const rendu = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: false });
		rendu.setPixelRatio(Math.min(devicePixelRatio, 2));
		rendu.shadowMap.enabled = true;
		rendu.shadowMap.type = T.PCFShadowMap;
		rendu.toneMapping = T.NeutralToneMapping;
		const scene = new T.Scene();
		scene.add(new T.HemisphereLight(0xffffff, 0xdfe3e8, 2));
		const soleil = new T.DirectionalLight(0xffffff, 2);
		soleil.position.set(-n * .7, n * 1.6, n * .9);
		soleil.castShadow = true;
		soleil.shadow.mapSize.set(2048, 2048);
		Object.assign(soleil.shadow.camera, { left: -n, right: n, top: n, bottom: -n, near: 1, far: n * 5 });
		soleil.shadow.bias = -.0008;
		scene.add(soleil);

		/* Un tas de cubes du même dessin, chacun sa place et sa couleur, en une seule passe. */
		const tas = (liste, taille) => {
			const m = new T.InstancedMesh(new T.BoxGeometry(...taille), new T.MeshStandardMaterial({ roughness: .85 }), liste.length);
			const o = new T.Object3D();
			m.castShadow = m.receiveShadow = true;
			liste.forEach((c, i) => {
				o.position.set(c.x, c.y, c.z);
				o.updateMatrix();
				m.setMatrixAt(i, o.matrix);
				m.setColorAt(i, new T.Color(c.couleur));
			});
			return m;
		};
		const cote = n + 4;
		TERRE.forEach((couleur, i) => {
			const couche = new T.Mesh(new T.BoxGeometry(cote - i * .6, 1.200, cote - i * .6), new T.MeshStandardMaterial({ color: couleur, roughness: .95 }));
			couche.position.y = -.6 - i * 1.200;
			couche.receiveShadow = true;
			scene.add(couche);
		});
		const cases = [];
		rangs.forEach((rang, y) => [...rang].forEach((c, x) => { if (c === '1') cases.push({ x: x - n / 2 + .5, y: .2, z: y - n / 2 + .5, couleur: YEUX[oeil(x, y)] ?? pris(CASES) }); }));
		scene.add(tas(cases, [1, .4, 1]));
		/* La couronne par bouquets : une couleur domine à chaque endroit, les autres s'y glissent. */
		const cubes = pousser(n);
		const groupe = new T.Group();
		groupe.add(
			tas(cubes.filter((c) => c.sorte === 'tronc').map((c) => ({ ...c, couleur: pris(TRONC) })), [1, 1, 1]),
			tas(cubes.filter((c) => c.sorte === 'couronne').map((c) => {
				const quart = Math.floor((Math.atan2(c.z, c.x) / Math.PI + 1) * 2 + (c.y > n * .72 ? 1 : 0)) % 4;
				return { ...c, couleur: COURONNE[(alea() < .86 ? quart : Math.floor(alea() * 4)) + (alea() < .45 ? 4 : 0)] };
			}), [1, 1, 1]),
		);
		scene.add(groupe);

		const camera = new T.PerspectiveCamera(30, 1, .5, n * 12);
		let lacet = -.6, vu = 0, vers = 0, tire = null, visible = false, avant = 0;
		const dessiner = () => {
			const m = doux(Math.min(1, Math.max(0, vu)));
			const hauteur = (30 + 59.9 * m) * Math.PI / 180;
			/* Vu de haut, tout le sol tient dans le carré avec 8 % d'air de chaque côté : le QR ne touche jamais un bord. */
			const loin = n * (3.500 - 1.1 * m) + m * Math.max(0, cote * 1.19 / (2 * Math.tan(Math.PI / 12)) - n * 2.4);
			camera.position.set(Math.sin(lacet) * Math.cos(hauteur) * loin, Math.sin(hauteur) * loin + n * .12 * (1 - m), Math.cos(lacet) * Math.cos(hauteur) * loin);
			camera.lookAt(0, n * .2 * (1 - m), 0);
			groupe.scale.setScalar(Math.max(.0001, 1 - m));
			groupe.rotation.y = m * 1.4;
			rendu.render(scene, camera);
		};
		const image = (maintenant) => {
			if (!visible) return;
			const dt = Math.min(50, maintenant - avant) / 16.7;
			avant = maintenant;
			vu = calme ? vers : vu + (vers - vu) * .07 * dt;
			if (vers) lacet += (Math.round(lacet / (Math.PI * 2)) * Math.PI * 2 - lacet) * (calme ? 1 : .09 * dt);
			else if (!tire && !calme) lacet += .0025 * dt;
			dessiner();
			requestAnimationFrame(image);
		};
		const toile = rendu.domElement;
		new ResizeObserver(() => { rendu.setSize(bouton.clientWidth, bouton.clientHeight, false); dessiner(); }).observe(bouton);
		bouton.style.touchAction = 'pan-y';
		bouton.addEventListener('pointerdown', (e) => { tire = { x: e.clientX, lacet, bouge: false }; });
		addEventListener('pointermove', (e) => {
			if (!tire || vers) return;
			tire.bouge ||= Math.abs(e.clientX - tire.x) > 6;
			lacet = tire.lacet - (e.clientX - tire.x) * .01;
		});
		let glisse = false;
		addEventListener('pointerup', () => { glisse = Boolean(tire?.bouge); tire = null; });
		addEventListener('pointercancel', () => { tire = null; });
		bouton.addEventListener('click', () => {
			if (glisse) { glisse = false; return; }
			vers = vers ? 0 : 1;
			bouton.setAttribute('aria-pressed', vers === 1);
		});
		dessiner();
		bouton.append(toile);
		new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) { avant = performance.now(); requestAnimationFrame(image); } }).observe(bouton);
	}
	const approche = new IntersectionObserver(([e]) => { if (e.isIntersecting) { approche.disconnect(); ouvrir().catch(() => {}); } }, { rootMargin: '600px' });
	approche.observe(bouton);
})();
