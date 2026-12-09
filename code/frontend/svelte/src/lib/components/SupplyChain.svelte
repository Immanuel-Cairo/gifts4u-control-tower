<section class="chain-panel" aria-labelledby="chain-title">
	<h2 id="chain-title">De supply chain</h2>
	<p>Webshop levert de ordercontext. Control Tower volgt de hele keten.</p>
	<ol aria-label="Goederenketen van Hongkong naar de klant">
		<li>
			<strong>Hongkong</strong><small>Import &amp; aanvoer</small><span>DHL · internationaal →</span
			>
		</li>
		<li>
			<strong>Magazijn</strong><small>Voorraad &amp; reservering</small><span
				>DHL · Nederland →</span
			>
		</li>
		<li>
			<strong>Printz</strong><small>Bedrukking &amp; controle</small><span>DHL · Nederland →</span>
		</li>
		<li><strong>Klant</strong><small>Levering</small></li>
	</ol>
	<p class="footnote">
		De keten toont de route; voortgang volgt uitsluitend uit bevestigde gebeurtenissen.
	</p>
</section>

<style>
	.chain-panel {
		padding: 1.5rem;
		border: 1px solid var(--color-border);
		border-radius: var(--radius);
		background: white;
	}
	h2 {
		font-size: 1.2rem;
		font-weight: 700;
	}
	p {
		margin-top: 0.75rem;
		color: var(--color-muted);
	}
	ol {
		list-style: none;
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		margin: 2rem 0 0;
		padding: 0;
	}
	li {
		position: relative;
		padding: 0 0.75rem 3.5rem 0;
		min-width: 0;
	}
	strong,
	small {
		display: block;
	}
	small {
		margin-top: 0.5rem;
		color: var(--color-muted);
	}
	li:not(:last-child)::after {
		content: '';
		position: absolute;
		bottom: 1rem;
		left: 0;
		right: 0;
		border-bottom: 2px solid #a48bdf;
	}
	span {
		position: absolute;
		bottom: 1.5rem;
		left: 0;
		font-size: 0.7rem;
		color: #6345aa;
	}
	.footnote {
		font-size: 0.8rem;
	}
	@media (max-width: 640px) {
		ol {
			grid-template-columns: 1fr;
		}
		li {
			padding: 0 0 3.5rem 1.75rem;
			border-left: 2px solid #a48bdf;
		}
		li::before {
			content: '';
			position: absolute;
			left: -6px;
			top: 3px;
			width: 10px;
			height: 10px;
			border-radius: 50%;
			background: #7855e9;
		}
		li:not(:last-child)::after {
			content: '↓';
			border: 0;
			bottom: 0.8rem;
			left: -7px;
			right: auto;
			color: #7855e9;
			background: white;
		}
		li:last-child {
			border: 0;
			padding-bottom: 0;
		}
		span {
			left: 1.75rem;
			bottom: 1.2rem;
		}
	}
</style>
