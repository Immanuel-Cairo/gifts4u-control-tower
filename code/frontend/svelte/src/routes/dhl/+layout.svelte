<script lang="ts">
	import type { LayoutProps } from './$types';
	import './dhl.css';
	let { children }: LayoutProps = $props();
</script>

<div class="dhl-workspace">
	<a class="skip-link" href="#dhl-content">Naar de inhoud</a>
	<header class="dhl-masthead">
		<div class="dhl-container masthead-inner">
			<a class="dhl-brand" href="/dhl" aria-label="DHL werkruimte"
				><span aria-hidden="true">━━</span> DHL <span aria-hidden="true">━━</span></a
			>
			<div class="workspace-name"><strong>GIFTS4U</strong><span>Transportwerkruimte</span></div>
		</div>
	</header>
	<nav class="dhl-navigation" aria-label="DHL-navigatie">
		<div class="dhl-container">
			<a href="/dhl">Zendingen</a><a href="/dhl/capaciteit">Capaciteit</a><a href="/"
				>Control Tower <span aria-hidden="true">↗</span></a
			>
		</div>
	</nav>
	<div class="dhl-container">
		<section class="supply-chain" aria-labelledby="chain-heading">
			<div class="chain-title">
				<h2 id="chain-heading">De supply chain</h2>
				<span>Van import tot klant</span>
			</div>
			<p class="order-context">Webshop levert de ordercontext aan Magazijn en Printz.</p>
			<ol class="chain-stages" aria-label="Goederenketen van Hongkong naar de klant">
				<li>
					<div class="chain-node">
						<span class="node-number">01</span><strong>Hongkong</strong><small
							>Import & aanvoer</small
						>
					</div>
					<div class="chain-link"><span>DHL · internationaal</span><b aria-hidden="true">→</b></div>
				</li>
				<li>
					<div class="chain-node">
						<span class="node-number">02</span><strong>Magazijn</strong><small
							>Voorraad & reservering</small
						>
					</div>
					<div class="chain-link"><span>DHL · Nederland</span><b aria-hidden="true">→</b></div>
				</li>
				<li>
					<div class="chain-node">
						<span class="node-number">03</span><strong>Printz</strong><small
							>Bedrukking & controle</small
						>
					</div>
					<div class="chain-link"><span>DHL · Nederland</span><b aria-hidden="true">→</b></div>
				</li>
				<li>
					<div class="chain-node">
						<span class="node-number">04</span><strong>Klant</strong><small
							>Aflevering met bewijs</small
						>
					</div>
				</li>
			</ol>
			<p class="chain-monitor">
				<strong>Control Tower</strong><span
					>Volgt gebeurtenissen en uitzonderingen door de hele keten.</span
				>
			</p>
		</section>
		<div id="dhl-content">{@render children()}</div>
		<footer class="dhl-footer">GIFTS4U · DHL / Transport</footer>
	</div>
</div>
