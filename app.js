'use strict';
const data=window.ACERVO;
const el=id=>document.getElementById(id);
const nf=new Intl.NumberFormat('pt-BR');
const n=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const digits=s=>String(s??'').replace(/\D/g,'');
const text=(tag,value,cls)=>{const dom=document.createElement(tag);dom.textContent=value;if(cls)dom.className=cls;return dom};
const url=(label,target)=>{
 const a=text('a',label);
 const resolved=new URL(target,location.href);
 if(resolved.origin===location.origin||resolved.protocol==='https:')a.href=resolved.href;
 return a;
};
let limit=30;
const docs=data.documents.map(d=>({...d,key:n([d.headline,d.summary,d.produced,d.title,d.telegram,...d.protocols,d.ementa,...d.pages.map(p=>p.text)].join(' '))}));
function stats(){
 const div=text('div','','stat');
 div.append(text('strong',nf.format(docs.length)),text('span','Telegramas no acervo'));
 el('stats').append(div);
 const total=nf.format(data.ideas.length);
 const label=data.ideas.length===1?'sugestão de pauta':'sugestões de pauta';
 const ideasLink=url('', '#pautas');
 ideasLink.className='stat stat-link';
 ideasLink.append(text('strong',total),text('span',label));
 el('stats').append(ideasLink);
 el('pautas-nav').textContent='Pautas ('+total+')';
}
let activePDF;
let pdfBlob;
async function viewPDF(event,d){
 if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
 event.preventDefault();
 const dialog=el('pdf-viewer');
 const frame=el('pdf-frame');
 const status=el('pdf-status');
 const fallback=el('pdf-original');
 const request=new AbortController();
 activePDF=request;
 el('pdf-title').textContent=d.headline;
 status.textContent='Carregando PDF…';
 status.hidden=false;
 frame.hidden=true;
 fallback.href=d.file;
 dialog.showModal();
 try{
  let address=d.file;
  if(d.parts?.length&&location.protocol!=='file:'){
   const pieces=await Promise.all(d.parts.map(async part=>{
    const response=await fetch(part,{signal:request.signal});
    if(!response.ok)throw new Error('PDF indisponível');
    return response.arrayBuffer();
   }));
   if(request.signal.aborted)return;
   address=URL.createObjectURL(new Blob(pieces,{type:'application/pdf'}));
   pdfBlob=address;
  }
  if(request.signal.aborted)return;
  fallback.href=address;
  frame.src=address;
  frame.hidden=false;
  status.hidden=true;
 }catch(error){
  if(!request.signal.aborted)status.textContent='Não foi possível carregar o PDF aqui. Use o link para abrir em outra aba.';
 }
}
el('pdf-viewer').addEventListener('close',()=>{
 activePDF?.abort();
 el('pdf-frame').removeAttribute('src');
 if(pdfBlob)URL.revokeObjectURL(pdfBlob);
 pdfBlob=undefined;
});
function previewLink(d){
 const link=url('Visualizar PDF',d.file);
 link.addEventListener('click',event=>viewPDF(event,d));
 return link;
}
function makeDoc(d){
 const item=text('article','');
 item.append(text('h3',d.headline));
 if(d.produced){
  const stamp=text('time',d.produced.split('-').reverse().join('/'),'meta');
  stamp.dateTime=d.produced;
  item.append(stamp);
 }else{
  item.append(text('span','Data de produção não identificada','meta'));
 }
 if(el('sort').value.startsWith('published') && d.published){
  const disclosure=text('time',' · LAI '+d.published.split('-').reverse().join('/'),'meta');
  disclosure.dateTime=d.published;
  item.append(disclosure);
 }
 item.append(text('p',d.summary));
 const actions=text('div','','actions');
 actions.append(previewLink(d));
 if(d.original_request){
  const request=url('Ver pedido original',d.original_request);
  request.target='_blank';
  request.rel='noopener noreferrer';
  actions.append(request);
 }
 item.append(actions);
 return item;
}
function byDate(first,second,field,direction){
 const a=first[field];
 const b=second[field];
 if(!a||!b)return Number(Boolean(b))-Number(Boolean(a));
 return direction*a.localeCompare(b);
}
function filter(){
 const query=el('q').value.trim();
 const words=n(query).split(/\s+/).filter(Boolean);
 const number=query.replace(/[.\/\-\s]/g,'');
 const numeric=/^\d{7,17}$/.test(number);
 const selected=docs;
 const rows=selected.filter(d=>numeric ?
  d.protocols.some(protocol=>digits(protocol).includes(number)) || digits(d.telegram).includes(number) :
  words.every(word=>d.key.includes(word)));
 const [field,order]=el('sort').value.split('-');
 rows.sort((a,b)=>byDate(a,b,field,order==='asc'?1:-1));
 el('matching').textContent=nf.format(rows.length)+' telegrama(s)';
 el('results').replaceChildren(...rows.slice(0,limit).map(makeDoc));
 if(!rows.length)el('results').append(text('p','Nenhum telegrama corresponde à busca.','muted'));
 el('more').hidden=rows.length<=limit;
}
el('filters').addEventListener('submit',e=>e.preventDefault());
el('filters').addEventListener('input',()=>{limit=30;filter()});
el('more').onclick=()=>{limit+=30;filter()};
for(const item of data.ideas){
 const card=text('article','');
 card.append(text('h3',item.title));
 const fields=[['Lead',item.lead||item.angle],['Desenvolvimento',item.development],
  ['Por que é relevante',item.relevance],['O que a pauta acrescenta',item.novelty],['Apuração',item.verify]];
 for(const [label,value] of fields){
  if(!value)continue;
  card.append(text('h4',label));
  for(const paragraph of value.split(/\n+/).filter(Boolean))card.append(text('p',paragraph));
 }
 for(const l of (item.sources||[])){const source=text('p','');source.append(url(l.label,l.url));card.append(source);}
 el('ideas').append(card);
}
if(!data.ideas.length)el('ideas').append(text('p','Nenhuma sugestão de pauta foi publicada nesta carga.','muted'));
for(const line of data.method)el('method').append(text('p',line));
stats();
filter();
if(location.hash==='#pautas')el('pautas').scrollIntoView();

