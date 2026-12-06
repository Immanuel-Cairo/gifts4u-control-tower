const list=document.querySelector('#orders'),exceptions=document.querySelector('#exceptions'),status=document.querySelector('#status');
let busy=false,lastData=null;
const element=(tag,text,className)=>{const node=document.createElement(tag);node.textContent=text;if(className)node.className=className;return node;};
function field(dl,label,value,wide=false){const group=document.createElement('div');if(wide)group.className='wide';group.append(element('dt',label),element('dd',value));dl.append(group);}
function displayTime(value){return new Intl.DateTimeFormat('nl-NL',{dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Amsterdam'}).format(new Date(value));}
const sourceName=value=>({dhl:'DHL',printz:'Printz',webshop:'Webshop'})[value]??value;
function render(orders,items){
  const fragment=document.createDocumentFragment();
  for(const item of items){
    const card=element('article','','exception');card.setAttribute('aria-label',`Uitzondering van ${sourceName(item.source)}`);
    card.append(element('span',`${sourceName(item.source)} · Open`,'badge'),element('h3',item.cause,'cause'));
    const dl=element('dl','','metadata');
    field(dl,'Urgentie',({high:'Hoog',medium:'Middel',low:'Laag'})[item.urgency]);field(dl,'Eigenaar',item.owner);
    field(dl,'Volgende actie',item.nextAction,true);field(dl,'Betrokken orders',item.affectedOrderIds.length?item.affectedOrderIds.join(', '):'Geen afzonderlijke orders gekoppeld',true);
    const details=document.createElement('details');details.append(element('summary','Bron en tijdstippen'));
    details.append(element('p',`Gebeurtenis: ${displayTime(item.occurredAt)} · Ontvangen: ${displayTime(item.receivedAt)}`));
    card.append(dl,details);fragment.append(card);
  }
  if(!items.length)fragment.append(element('p','Geen open uitzonderingen ontvangen.','empty'));
  exceptions.replaceChildren(fragment);document.querySelector('#exception-count').textContent=items.length;
  const orderFragment=document.createDocumentFragment();
  for(const order of orders){
    const card=element('article');card.setAttribute('aria-label',`Order ${order.orderId}`);card.append(element('h3',`Order ${order.orderId}`),element('span',order.status,'badge'));
    const dl=element('dl','','metadata');field(dl,'Laatst bevestigde bron',sourceName(order.source));field(dl,'Gebeurtenis',displayTime(order.occurredAt));
    field(dl,'Klanttype',order.data.customerType??'Nog onbekend');field(dl,'Ontvangen',order.receivedAt?displayTime(order.receivedAt):'Nog onbekend');
    field(dl,'Orderregels',order.data.lines?.map(line=>`${line.quantity} × ${line.sku}`).join(', ')||'Nog onbekend',true);
    field(dl,'Oorspronkelijke leverbelofte',order.data.promisedDeliveryDate);field(dl,'ETA (schatting)',order.eta??'Nog onbekend');card.append(dl);
    const linked=items.filter(item=>item.affectedOrderIds.includes(order.orderId));
    for(const item of linked)card.append(element('p',`Open uitzondering: ${item.cause}`,'order-warning'));
    orderFragment.append(card);
  }
  if(!orders.length)orderFragment.append(element('p','Nog geen bevestigde orders ontvangen.','empty'));
  list.replaceChildren(orderFragment);document.querySelector('#order-count').textContent=orders.length;
}
async function refresh(){
  if(busy)return;busy=true;
  try{
    const [orderResponse,exceptionResponse]=await Promise.all([fetch('/control-tower/orders',{signal:AbortSignal.timeout(8000)}),fetch('/control-tower/exceptions?state=open',{signal:AbortSignal.timeout(8000)})]);
    if([401,403].includes(exceptionResponse.status)){
      lastData=null;exceptions.replaceChildren();list.replaceChildren();document.querySelector('#exception-count').textContent='—';document.querySelector('#order-count').textContent='—';
      status.dataset.error='true';status.textContent=exceptionResponse.status===401?'Meld je aan met een geldige beheerderssessie.':'Je account heeft geen toegang tot Control Tower-uitzonderingen.';return;
    }
    if(!orderResponse.ok||!exceptionResponse.ok)throw Error('API unavailable');
    const [{orders},{data}]=await Promise.all([orderResponse.json(),exceptionResponse.json()]);
    const snapshot=JSON.stringify({orders,data});if(snapshot!==lastData){render(orders,data);lastData=snapshot;}
    status.dataset.error='false';status.textContent=`Bijgewerkt ${new Date().toLocaleTimeString('nl-NL')} · Ontvangst van een melding betekent nog niet dat het probleem is opgelost.`;
  }catch{status.dataset.error='true';status.textContent='Synchronisatieprobleem: de gegevens konden niet worden vernieuwd. Eerder geladen informatie kan verouderd zijn.';}
  finally{busy=false;}
}
document.querySelector('#refresh').addEventListener('click',refresh);setInterval(refresh,3000);refresh();
