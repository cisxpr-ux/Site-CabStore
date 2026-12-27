/*
 * Quel téléphone ai-je en main ? CabReconnaitre() rend les noms possibles, du plus sûr au moins sûr ; vide s'il ne se dit pas.
 * Android donne sa référence (« SM-S911B », « Pixel 8 ») ; un iPhone tait la sienne, mais la taille de son écran ne laisse que quelques modèles : on les propose. Rien n'est envoyé.
 */
window.CabReconnaitre = async () => {
	/* Les références de Samsung : les quatre signes qui suivent « SM- ». */
	const SAMSUNG = { S948: 'S26 Ultra', S947: 'S26+', S942: 'S26', S938: 'S25 Ultra', S937: 'S25 Edge', S936: 'S25+', S931: 'S25', S731: 'S25 FE', S928: 'S24 Ultra', S926: 'S24+', S921: 'S24', S721: 'S24 FE', S918: 'S23 Ultra', S916: 'S23+', S911: 'S23', S711: 'S23 FE', S908: 'S22 Ultra', S906: 'S22+', S901: 'S22', G998: 'S21 Ultra', G996: 'S21+', G991: 'S21', G990: 'S21 FE', G780: 'S20 FE', G781: 'S20 FE', G980: 'S20', G981: 'S20',
		F966: 'Z Fold7', F956: 'Z Fold6', F946: 'Z Fold5', F936: 'Z Fold4', F766: 'Z Flip7', F741: 'Z Flip6', F731: 'Z Flip5', F721: 'Z Flip4', A566: 'A56', A556: 'A55', A546: 'A54', A536: 'A53', A525: 'A52', A526: 'A52', A366: 'A36', A356: 'A35', A346: 'A34', A336: 'A33', A266: 'A26', A256: 'A25', A165: 'A16', A166: 'A16', A155: 'A15', A156: 'A15', A145: 'A14', A146: 'A14', A135: 'A13', A137: 'A13' };
	/* Largeur × hauteur de l'écran, en points, et ses pixels par point. */
	const IPHONES = { '375x667@2': ['SE 2022', 'SE 2020', '8', '7'], '414x736@3': ['8 Plus', '7 Plus'], '375x812@3': ['13 mini', '12 mini', '11 Pro', 'XS', 'X'], '414x896@2': ['11', 'XR'], '414x896@3': ['11 Pro Max', 'XS Max'], '390x844@3': ['14', '13', '13 Pro', '12', '12 Pro', '16e', '17e'], '428x926@3': ['14 Plus', '13 Pro Max', '12 Pro Max'],
		'393x852@3': ['16', '15', '15 Pro', '14 Pro'], '430x932@3': ['16 Plus', '15 Plus', '15 Pro Max', '14 Pro Max'], '402x874@3': ['17', '17 Pro', '16 Pro', '18 Pro'], '440x956@3': ['17 Pro Max', '16 Pro Max', '18 Pro Max'], '420x912@3': ['Air'] };
	const agent = navigator.userAgent;
	if (/iPhone/.test(agent)) return (IPHONES[`${Math.min(screen.width, screen.height)}x${Math.max(screen.width, screen.height)}@${devicePixelRatio}`] ?? []).map((n) => `iPhone ${n}`);
	const { model = '' } = await navigator.userAgentData?.getHighEntropyValues?.(['model']).catch(() => ({})) ?? {};
	const reference = model || (agent.match(/Android[^;]*;\s*([^;)]+?)(?:\s+Build|\))/)?.[1] ?? '');
	if (/^Pixel /.test(reference)) return [reference];
	const suite = SAMSUNG[reference.match(/^SM-(\w\d{3})/)?.[1]];
	return suite ? [`Galaxy ${suite}`] : [];
};
