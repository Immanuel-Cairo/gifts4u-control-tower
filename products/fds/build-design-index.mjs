// Regenerate textual organization views from the shared design catalog.
// Approved draw.io diagrams and their exports are deliberately never rewritten.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root = path.dirname(fileURLToPath(import.meta.url));
const { orgs, flows } = JSON.parse(readFileSync(path.join(root, 'api/model.json'), 'utf8'));
const names = Object.fromEntries(orgs.map(o => [o.id, o.name]));
Object.assign(names, { customer: 'Klant', supplier: 'Leverancier / transportbron', manager: 'Control Tower-beheerder' });
const put = (p, text) => writeFileSync(path.join(root, p), text + '\n');
const style = '@startuml\n!pragma layout smetana\nskinparam backgroundColor white\nskinparam shadowing false\nskinparam defaultFontName SansSerif\nskinparam defaultFontSize 14\nskinparam ArrowColor #475569\nleft to right direction\n';
const wrap = text => text.replace(/(.{22,34})\s/g, '$1\\n');
const node = id => 'N' + id.replaceAll('-', '');
for (const org of orgs) {
  const relevant = flows.filter(f => f[1] === org.id || f[2] === org.id);
  const external = [...new Set(relevant.flatMap(f => [f[1], f[2]]).filter(id => id !== org.id))];
  if (org.id !== 'printz') {
    put(`dfd/${org.id}.puml`, style + `title DFD Level 0 — ${org.name}\nusecase "0\\n${wrap(org.name)}" as P #DBEAFE\n` +
      external.map(id => `rectangle "${wrap(names[id])}" as ${node(id)}`).join('\n') + '\n' +
      relevant.map(([id, from, to, label]) => `${from === org.id ? 'P' : node(from)} --> ${to === org.id ? 'P' : node(to)} : ${id} ${wrap(label)}`).join('\n') +
      '\nlegend bottom\nEén organisatieproces; pijlen zijn gegevens, geen fysieke goederen.\nF-ID’s verwijzen naar api/flows.md. Alle serviceverkeer via de API-gateway.\nendlegend\n@enduml');
  }
  const diagram = org.id === 'printz' ? 'dfd-printopdracht-uitvoeren.png' : `${org.id}.svg`;
  const source = org.id === 'printz' ? 'dfd-printopdracht-uitvoeren.drawio' : `${org.id}.puml`;
  put(`dfd/${org.id}.md`, `# DFD Level 0 — ${org.name}\n\nRequirements: ${org.req}. Onderdeel van #182 / #180.\n\n![DFD ${org.name}](${diagram})\n\n[Bewerkbare bron](${source}) · [Stroomcatalogus](../api/flows.md) · [Ontwerpafstemming](../design-consistency.md)\n\nEén organisatieproces met externe partijen. Goederenbewegingen worden als bevestigingsgegevens getoond.\n\n` +
    (org.id === 'printz' ? 'Dit is de ongewijzigde aangeleverde referentie. F07 heeft Webshop als logische gegevensbron; Warehouse geeft deze context door via de Printopdracht-API. F11 is een logistieke preconditie, geen extra endpoint in het v1-contract. De medewerker bedient de vijf routes in de [Printz-specificatie](../api/printz.md).\n\n' : '') +
    '| Stroom | Van → naar | Gegevens |\n| --- | --- | --- |\n' + relevant.map(([id, from, to, label]) => `| ${id} | ${names[from]} → ${names[to]} | ${label} |`).join('\n'));
  const extra = org.id === 'printz' ? '\nactor "DHL" as DHL\nDHL -- UC4' : org.id === 'control-tower' ? '\nactor "Klant" as Customer\nCustomer -- UC5\nCustomer -- UC6' : '';
  put(`ucd/${org.id}.puml`, style + `title UCD — ${org.name}\nactor "${org.actor}" as User\nactor "${wrap(org.support)}" as Support\nrectangle "${org.name}" {\n` + org.goals.map((goal, i) => `usecase "${wrap(goal)}" as UC${i}`).join('\n') + '\n}\n' + org.goals.map((_, i) => `User -- UC${i}`).join('\n') + '\n' + org.supportGoals.map(i => `Support -- UC${i}`).join('\n') + extra + '\n@enduml');
  put(`ucd/${org.id}.md`, `# UCD — ${org.name}\n\nRequirements: ${org.req}. Onderdeel van #183 / #180.\n\n![UCD ${org.name}](${org.id}.svg)\n\n[Bewerkbare bron](${org.id}.puml) · [Ontwerpafstemming](../design-consistency.md)\n\nPrimaire actor: ${org.actor}. Ondersteunende actor: ${org.support}${org.id === 'printz' ? ' en DHL' : org.id === 'control-tower' ? ' en Klant' : ''}.\n\n` + org.goals.map(g => `- ${g}`).join('\n') + (org.id === 'printz' ? '\n\nGedetailleerde hoofd- en foutscenario’s: [UC-PRT-04](../use-cases/printz.md).' : ''));
}
put('api/flows.md', '# Gegevensstromen en contracten\n\nGegenereerd uit [model.json](model.json) met `node products/fds/build-design-index.mjs`. [Componentdiagram](../component/README.md) en [ontwerpafstemming](../design-consistency.md) bepalen de servicegrenzen.\n\nF07: logische Webshop-gegevens worden door Warehouse aan Printz doorgegeven. F11 specificeert de fysieke ontvangst als preconditie; de referentie definieert geen handoverroute. F20/F21 en F28/F29 horen bij de klantcommunicatiemodule in Control Tower. F34–F37 maken de twee eerdere DHL-trajecten uit het componentdiagram expliciet. Tracking gebruikt `GET /dhl/shipments/{shipmentId}`.\n\n| ID | Van → naar | Gegevens | Interface | Schema |\n| --- | --- | --- | --- | --- |\n' + flows.map(([id, from, to, label, api, schema]) => `| ${id} | ${names[from]} → ${names[to]} | ${label} | ${api} | [${schema}](schemas.json) |`).join('\n'));
console.log('Generated 6 DFD indexes, 5 DFD sources, 6 UCDs and the flow catalog.');
