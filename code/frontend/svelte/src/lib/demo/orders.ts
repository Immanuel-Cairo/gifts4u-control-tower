// Demo-gegevens voor de Control Tower. Later komen deze uit de services via de api-gateway.

export const STAPPEN = ['Magazijn', 'Printz', 'DHL', 'Bezorgd'] as const;

export type Stap = (typeof STAPPEN)[number];
export type Status = 'op-schema' | 'risico' | 'vertraagd' | 'afgerond';
export type PrintStatus =
	| 'Wacht op blanco'
	| 'Ontvangen'
	| 'Printen'
	| 'Verzendklaar'
	| 'Bezorgd';

export interface Item {
	product: string;
	aantal: number;
	printStatus: PrintStatus;
}

export interface Gebeurtenis {
	tijd: string;
	omschrijving: string;
	bron: string;
}

export interface Order {
	id: string;
	klant: string;
	type: 'B2B' | 'B2C';
	bezorgadres: string;
	besteld: string;
	beloofd: string;
	stap: Stap;
	status: Status;
	trackingCode?: string;
	items: Item[];
	historie: Gebeurtenis[];
}

export interface Uitzondering {
	urgentie: 'Kritiek' | 'Hoog';
	omschrijving: string;
	order: string;
	eigenaar: string;
	openSinds: string;
	volgendeActie: string;
}

export const orders: Order[] = [
	{
		id: '1001',
		klant: 'Bakkerij De Molen',
		type: 'B2B',
		bezorgadres: 'Molenstraat 12, 3811 AB Amersfoort',
		besteld: '2026-11-25T10:14:00',
		beloofd: '2026-12-04',
		stap: 'Printz',
		status: 'op-schema',
		items: [
			{ product: 'Mok wit 330 ml', aantal: 40, printStatus: 'Printen' },
			{ product: 'T-shirt zwart M', aantal: 40, printStatus: 'Ontvangen' }
		],
		historie: [
			{ tijd: '2026-11-25T10:14:00', omschrijving: 'Order ontvangen', bron: 'Webshop' },
			{ tijd: '2026-11-25T10:15:00', omschrijving: 'Voorraad gereserveerd', bron: 'Magazijn' },
			{ tijd: '2026-11-26T14:02:00', omschrijving: 'Overgedragen aan Printz', bron: 'Magazijn' },
			{ tijd: '2026-11-27T09:30:00', omschrijving: 'Printen gestart', bron: 'Printz' }
		]
	},
	{
		id: '1002',
		klant: 'S. de Vries',
		type: 'B2C',
		bezorgadres: 'Kerkweg 4, 2011 CD Haarlem',
		besteld: '2026-11-26T20:41:00',
		beloofd: '2026-12-02',
		stap: 'DHL',
		status: 'op-schema',
		trackingCode: 'JVGL0623 4471 9902',
		items: [{ product: 'Mok wit 330 ml', aantal: 1, printStatus: 'Verzendklaar' }],
		historie: [
			{ tijd: '2026-11-26T20:41:00', omschrijving: 'Order ontvangen', bron: 'Webshop' },
			{ tijd: '2026-11-26T20:41:00', omschrijving: 'Voorraad gereserveerd', bron: 'Magazijn' },
			{ tijd: '2026-11-27T11:20:00', omschrijving: 'Overgedragen aan Printz', bron: 'Magazijn' },
			{ tijd: '2026-11-28T09:05:00', omschrijving: 'Printen gestart', bron: 'Printz' },
			{ tijd: '2026-11-28T15:10:00', omschrijving: 'Ready to Ship', bron: 'Printz' },
			{ tijd: '2026-11-29T08:45:00', omschrijving: 'Opgehaald door DHL', bron: 'DHL' }
		]
	},
	{
		id: '1003',
		klant: 'Sportclub Victoria',
		type: 'B2B',
		bezorgadres: 'Sportlaan 1, 5611 EF Eindhoven',
		besteld: '2026-11-27T11:02:00',
		beloofd: '2026-12-10',
		stap: 'Magazijn',
		status: 'risico',
		items: [{ product: 'T-shirt wit L', aantal: 120, printStatus: 'Wacht op blanco' }],
		historie: [
			{ tijd: '2026-11-27T11:02:00', omschrijving: 'Order ontvangen', bron: 'Webshop' },
			{ tijd: '2026-11-27T11:03:00', omschrijving: 'Tekort: 120 gevraagd, 35 op voorraad', bron: 'Magazijn' },
			{ tijd: '2026-11-28T16:20:00', omschrijving: 'Zending HK-2026-014 vastgehouden door douane', bron: 'Import' }
		]
	},
	{
		id: '1004',
		klant: 'M. Bakker',
		type: 'B2C',
		bezorgadres: 'Dorpsstraat 88, 7421 GH Deventer',
		besteld: '2026-11-24T09:12:00',
		beloofd: '2026-12-01',
		stap: 'Printz',
		status: 'vertraagd',
		items: [{ product: 'Mok zwart 330 ml', aantal: 2, printStatus: 'Printen' }],
		historie: [
			{ tijd: '2026-11-24T09:12:00', omschrijving: 'Order ontvangen', bron: 'Webshop' },
			{ tijd: '2026-11-24T09:13:00', omschrijving: 'Voorraad gereserveerd', bron: 'Magazijn' },
			{ tijd: '2026-11-25T13:40:00', omschrijving: 'Overgedragen aan Printz', bron: 'Magazijn' },
			{ tijd: '2026-11-26T10:00:00', omschrijving: 'Printen gestart', bron: 'Printz' },
			{ tijd: '2026-11-30T05:40:00', omschrijving: 'Storing printmachine 2 gemeld', bron: 'Printz' }
		]
	},
	{
		id: '1005',
		klant: 'J. Jansen',
		type: 'B2C',
		bezorgadres: 'Laan van Meerdervoort 210, 2517 BL Den Haag',
		besteld: '2026-11-20T18:30:00',
		beloofd: '2026-11-28',
		stap: 'Bezorgd',
		status: 'afgerond',
		trackingCode: 'JVGL0623 4398 1120',
		items: [{ product: 'T-shirt zwart S', aantal: 1, printStatus: 'Bezorgd' }],
		historie: [
			{ tijd: '2026-11-20T18:30:00', omschrijving: 'Order ontvangen', bron: 'Webshop' },
			{ tijd: '2026-11-20T18:31:00', omschrijving: 'Voorraad gereserveerd', bron: 'Magazijn' },
			{ tijd: '2026-11-21T10:15:00', omschrijving: 'Overgedragen aan Printz', bron: 'Magazijn' },
			{ tijd: '2026-11-24T14:50:00', omschrijving: 'Ready to Ship', bron: 'Printz' },
			{ tijd: '2026-11-25T09:10:00', omschrijving: 'Opgehaald door DHL', bron: 'DHL' },
			{ tijd: '2026-11-27T13:22:00', omschrijving: 'Bezorgd', bron: 'DHL' }
		]
	}
];

export const uitzonderingen: Uitzondering[] = [
	{
		urgentie: 'Kritiek',
		omschrijving: 'Printmachine 2 defect',
		order: '1004',
		eigenaar: 'Printz',
		openSinds: '5 uur',
		volgendeActie: 'Order naar machine 1 verplaatsen; monteur komt 1 dec'
	},
	{
		urgentie: 'Hoog',
		omschrijving: 'Douane houdt zending HK-2026-014 vast',
		order: '1003',
		eigenaar: 'Inkoop',
		openSinds: '2 dagen',
		volgendeActie: 'Ontbrekende papieren opvragen bij leverancier'
	}
];

export const statusTekst: Record<Status, string> = {
	'op-schema': 'Op schema',
	risico: 'Risico',
	vertraagd: 'Vertraagd',
	afgerond: 'Afgerond'
};

export const heeftAandachtNodig = (o: Order) => o.status === 'risico' || o.status === 'vertraagd';

export const productenTekst = (o: Order) => o.items.map((i) => `${i.product} ×${i.aantal}`).join(', ');

export const vindOrder = (id: string) => orders.find((o) => o.id === id);

export const datum = (iso: string) =>
	new Date(iso).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' });

export const datumTijd = (iso: string) =>
	new Date(iso).toLocaleString('nl-NL', {
		day: 'numeric',
		month: 'short',
		hour: '2-digit',
		minute: '2-digit'
	});
