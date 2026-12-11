<section class="chain" aria-labelledby="chain-title">
	<h2 id="chain-title">Keten</h2>
	<ol aria-label="Goederenketen van Hongkong naar de klant">
		<li><strong>Hongkong</strong><small>Import</small></li>
		<li class="transport" aria-label="Transport door DHL">DHL</li>
		<li><strong>Magazijn</strong><small>Voorraad</small></li>
		<li class="transport" aria-label="Transport door DHL">DHL</li>
		<li><strong>Printz</strong><small>Bedrukking</small></li>
		<li class="transport" aria-label="Transport door DHL">DHL</li>
		<li><strong>Klant</strong><small>Levering</small></li>
	</ol>
</section>

<style>
	.chain {
		padding: 16px 20px;
		border: 1px solid var(--color-border);
		border-radius: var(--radius);
		background: white;
	}
	h2 {
		font-size: 15px;
		font-weight: 700;
		margin: 0 0 12px;
	}
	ol {
		display: flex;
		align-items: center;
		list-style: none;
		margin: 0;
		padding: 0;
	}
	li:not(.transport) {
		flex: 1;
		padding: 10px 12px;
		border: 1px solid var(--color-border);
		border-radius: var(--radius-small);
		background: #fafbfb;
	}
	strong,
	small {
		display: block;
	}
	small {
		margin-top: 2px;
		font-size: 12px;
		color: var(--color-muted);
	}
	.transport {
		flex: 0 0 auto;
		padding: 0 10px;
		font-size: 11px;
		font-weight: 700;
		color: #7a5c00;
	}
	.transport::after {
		content: ' →';
		color: var(--color-muted);
	}
	@media (max-width: 640px) {
		ol {
			flex-direction: column;
			align-items: stretch;
		}
		.transport {
			padding: 6px 12px;
		}
		.transport::after {
			content: ' ↓';
		}
	}
</style>
