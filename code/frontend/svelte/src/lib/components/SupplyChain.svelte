<section class="chain-panel" aria-labelledby="chain-title">
	<h2 id="chain-title">Van aanvoer tot aflevering</h2>
	<p>Webshop levert de ordercontext. Control Tower volgt de hele keten.</p>
	<ol aria-label="Goederenketen van Hongkong naar de klant">
		<li>
			<i aria-hidden="true">HK</i>
			<strong>Hongkong</strong><small>Import &amp; aanvoer</small><span>DHL · internationaal →</span
			>
		</li>
		<li>
			<i aria-hidden="true">MG</i>
			<strong>Magazijn</strong><small>Voorraad &amp; reservering</small><span
				>DHL · Nederland →</span
			>
		</li>
		<li>
			<i aria-hidden="true">P.</i>
			<strong>Printz</strong><small>Bedrukking &amp; controle</small><span>DHL · Nederland →</span>
		</li>
		<li><i aria-hidden="true">KL</i><strong>Klant</strong><small>Levering</small></li>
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
	i {
		display: grid;
		place-items: center;
		position: relative;
		z-index: 1;
		width: 42px;
		height: 42px;
		margin-bottom: 16px;
		border: 1px solid #d5c9f3;
		border-radius: 50%;
		background: #f0ebfe;
		color: #6345aa;
		font-size: 13px;
		font-style: normal;
		font-weight: 700;
	}
	h2 {
		font-size: 1rem;
		font-weight: 700;
	}
	p {
		font-size: 12px;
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
		padding: 0 0.75rem 0 0;
		min-width: 0;
	}
	strong,
	small {
		display: block;
	}
	small {
		font-size: 11px;
		margin-top: 0.5rem;
		color: var(--color-muted);
	}
	li:not(:last-child)::after {
		content: '';
		position: absolute;
		top: 21px;
		left: 42px;
		right: 0;
		border-bottom: 2px solid #a48bdf;
	}
	span {
		position: absolute;
		top: -10px;
		left: 52px;
		right: 8px;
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
			padding: 0 0 3.5rem 2rem;
			border-left: 2px solid #a48bdf;
		}
		i {
			position: absolute;
			left: -22px;
			top: 0;
		}
		ol {
			margin-left: 22px;
		}
		li:not(:last-child)::after {
			content: '↓';
			border: 0;
			bottom: 0.8rem;
			top: auto;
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
			left: 2rem;
			top: auto;
			bottom: 1.2rem;
		}
	}
</style>
