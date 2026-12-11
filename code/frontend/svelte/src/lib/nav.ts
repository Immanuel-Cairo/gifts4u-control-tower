export type NavLink = {
	href: string;
	label: string;
};

export const navLinks: readonly NavLink[] = [
	{ href: '/', label: 'Home' },
	{ href: '/assortiment', label: 'Assortiment' },
	{ href: '/winkelwagen', label: 'Winkelwagen' },
	{ href: '/controle-tower/prints', label: 'prints' },
	{ href: '/import', label: 'Import' }
];

/**
 * Bepaalt of `href` de actieve pagina is voor het gegeven pad.
 * De root ('/') matcht alleen exact; andere links matchen ook hun submappen.
 */
export function isActiveLink(pathname: string, href: string): boolean {
	const path = pathname.split('?')[0].split('#')[0];

	if (href === '/') {
		return path === '/';
	}

	return path === href || path.startsWith(`${href}/`);
}
