'use strict';
const icons={
grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
list:'<path d="M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1"/>',
pie:'<path d="M12 3v9h9A9 9 0 1 1 12 3Z"/><path d="M16 3.8A9 9 0 0 1 20.2 8H16Z"/>',
plus:'<path d="M12 5v14M5 12h14"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>',
wallet:'<rect x="3" y="5" width="18" height="15" rx="3"/><path d="M3 9h18m-5 5h3"/>',
receipt:'<path d="M5 3l3 2 4-2 4 2 3-2v18l-3-2-4 2-4-2-3 2zM8 9h8m-8 4h8"/>',
layers:'<path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5m-18 4 9 5 9-5"/>',
trash:'<path d="M4 7h16M9 7V4h6v3m-9 0 1 14h10l1-14M10 10v7m4-7v7"/>',
edit:'<path d="m4 20 4-1 12-12-3-3L5 16l-1 4Zm11-14 3 3"/>'
};
function icon(name){return '<svg viewBox="0 0 24 24" aria-hidden="true">'+(icons[name]||icons.receipt)+'</svg>'}
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
const cats=[['Food','#e8a23d'],['Transport','#438ec4'],['Shopping','#a677c5'],['Bills','#df7467'],['Entertainment','#3ca892'],['Other','#8497a2']];
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(n/100);
const compact=n=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(n/100);
function localDate(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function shiftMonth(month,n){const [y,m]=month.split('-').map(Number);return localDate(new Date(y,m-1+n,1)).slice(0,7)}
function monthLabel(m){return new Date(m+'-01T12:00:00').toLocaleDateString('en-US',{month:'short'})}
function dateLabel(d){return new Date(d+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})}
const today=localDate(new Date()), key='spendwise-expenses-v1';
function seed(){const month=today.slice(0,7);const items=[['Weekly groceries','Food',8650,1],['Metro pass','Transport',4200,2],['Internet bill','Bills',5900,3],['Coffee & lunch','Food',2450,4],['Bookshop','Shopping',3200,5],['Movie night','Entertainment',1800,6],['Household supplies','Other',1250,7]];return items.map((v,i)=>({demo:true,id:'demo-'+i,name:v[0],category:v[1],cents:v[2],date:month+'-'+String(Math.min(Number(today.slice(-2)),v[3])).padStart(2,'0')})).concat([42000,38500,49600,45200,40100].map((n,i)=>({demo:true,id:'history-'+i,name:'Monthly household expenses',category:'Bills',cents:n,date:shiftMonth(month,-i-1)+'-01'})))}
let expenses;try{const raw=localStorage.getItem(key);expenses=raw===null?seed():JSON.parse(raw);if(!Array.isArray(expenses))expenses=[];if(raw===null)localStorage.setItem(key,JSON.stringify(expenses))}catch{expenses=seed()}
let editing=null, deleting=null, toastTimer;
function save(){try{localStorage.setItem(key,JSON.stringify(expenses))}catch{notify('Storage unavailable. Changes may not persist.')}}
function notify(msg){$('toast').textContent=msg;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').textContent='',2600)}
$('month').value=today.slice(0,7);
cats.forEach(([name])=>{for(const id of ['category','filter']){const o=document.createElement('option');o.value=name;o.textContent=name;$(id).append(o)}});
function color(name){return (cats.find(c=>c[0]===name)||cats[5])[1]}
function total(list){return list.reduce((a,e)=>a+e.cents,0)}
function inMonth(m){return expenses.filter(e=>e.date.slice(0,7)===m)}
function render(){
 $("sampleNotice").hidden=!expenses.some(e=>e.demo);
 const month=$('month').value||today.slice(0,7), list=inMonth(month), sum=total(list);
 const groups=cats.map(([name,col])=>({name,col,cents:total(list.filter(e=>e.category===name))})).filter(g=>g.cents>0).sort((a,b)=>b.cents-a.cents);
 $('total').textContent=money(sum);$('count').textContent=list.length;
 const prev=total(inMonth(shiftMonth(month,-1)));
 $('comparison').textContent=prev?((sum-prev>=0?'+':'−')+Math.abs((sum-prev)/prev*100).toFixed(1)+'% vs previous month'):'No previous month data';
 $('topcat').textContent=groups[0]?.name||'—';$('topshare').textContent=groups.length?(groups[0].cents/sum*100).toFixed(0)+'% of monthly spending':'No spending yet';
 $('donutTotal').textContent=compact(sum);let pos=0;
 const slices=groups.map(g=>{const start=pos;pos+=g.cents/sum*100;return g.col+' '+start+'% '+pos+'%'});$('donut').style.background=slices.length?'conic-gradient('+slices.join(',')+')':'#e6edef';
 $('legend').innerHTML=groups.map(g=>'<div class="legend-row"><span class="swatch" style="background:'+g.col+'"></span>'+g.name+'<strong>'+money(g.cents)+'</strong></div>').join('')||'<div class="empty">No category spending yet.</div>';
 drawChart(month);
 const filtered=list.filter(e=>!$('filter').value||e.category===$('filter').value).sort((a,b)=>b.date.localeCompare(a.date)||b.id.localeCompare(a.id));
 $('rows').innerHTML=filtered.map(e=>{const c=color(e.category);return '<tr><td><div class="expense-name"><span class="mini-icon" style="background:'+c+'22;color:'+c+'">'+icon('receipt')+'</span>'+esc(e.name)+'</div></td><td><span class="pill" style="background:'+c+'22;color:#344c58">'+esc(e.category)+'</span></td><td>'+dateLabel(e.date)+'</td><td class="amount">'+money(e.cents)+'</td><td><div class="actions"><button class="icon-btn" data-edit="'+esc(e.id)+'" aria-label="Edit expense">'+icon('edit')+'</button><button class="icon-btn" data-delete="'+esc(e.id)+'" aria-label="Delete expense">'+icon('trash')+'</button></div></td></tr>'}).join('');
 $('empty').hidden=filtered.length>0;
}
function drawChart(month){
 const months=Array.from({length:6},(_,i)=>shiftMonth(month,i-5)), values=months.map(m=>total(inMonth(m)));
 const max=Math.max(100, ...values), ceiling=Math.ceil(max/4)*4;
 const W=500,H=205, left=58,right=10,top=12,bottom=32, plot=H-top-bottom, step=(W-left-right)/6;
 let content='';
 for(let i=0;i<=4;i++){const y=top+plot-i*plot/4;content+='<line x1="'+left+'" y1="'+y+'" x2="'+(W-right)+'" y2="'+y+'" stroke="#dce5e8" stroke-dasharray="3 4"/><text x="'+(left-7)+'" y="'+(y+4)+'" text-anchor="end">'+esc(compact(ceiling*i/4))+'</text>'}
 values.forEach((v,i)=>{const h=v/ceiling*plot,x=left+step*i+step*.23,y=top+plot-h;content+='<rect x="'+x+'" y="'+y+'" width="'+(step*.54)+'" height="'+Math.max(0,h)+'" rx="5" fill="'+(i===5?'#087e78':'#83c7bd')+'"><title>'+monthLabel(months[i])+': '+money(v)+'</title></rect><text x="'+(left+step*(i+.5))+'" y="'+(H-9)+'" text-anchor="middle">'+monthLabel(months[i])+'</text>'});
 $('chart').innerHTML='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Spending over the last six months">'+content+'</svg>';
}
function openEditor(id=null){editing=id;const e=expenses.find(x=>x.id===id);$('dialogTitle').textContent=e?'Edit expense':'Add expense';$('name').value=e?.name||'';$('amount').value=e?(e.cents/100).toFixed(2):'';$('category').value=e?.category||cats[0][0];$('date').value=e?.date||($('month').value===today.slice(0,7)?today:$('month').value+'-01');$('editor').showModal();$('name').focus()}
$('add').onclick=()=>openEditor();$('close').onclick=$('cancel').onclick=()=>$('editor').close();
$('expenseForm').onsubmit=e=>{e.preventDefault();const name=$('name').value.trim(),cents=Math.round(Number($('amount').value)*100),date=$('date').value,category=$('category').value;if(!name||!Number.isSafeInteger(cents)||cents<=0||!date)return;const item={id:editing||(globalThis.crypto?.randomUUID?.()||'expense-'+Date.now()+'-'+Math.random().toString(36).slice(2)),name,cents,date,category};if(editing)expenses=expenses.map(x=>x.id===editing?item:x);else expenses.push(item);save();$('month').value=date.slice(0,7);$('filter').value='';$('editor').close();render();notify('Expense saved')};
$('rows').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.edit)openEditor(b.dataset.edit);if(b.dataset.delete){deleting=b.dataset.delete;const item=expenses.find(x=>x.id===deleting);$('confirmText').textContent='Remove “'+item.name+'” from your expenses?';$('confirm').showModal()}};
$('confirm').addEventListener('close',()=>{if($('confirm').returnValue==='delete'&&deleting){expenses=expenses.filter(x=>x.id!==deleting);save();render();notify('Expense deleted')}deleting=null;$('confirm').returnValue=''});
$('month').onchange=()=>{if(!$('month').value)$('month').value=today.slice(0,7);render()};$('filter').onchange=render;
document.querySelectorAll('.nav').forEach(a=>a.addEventListener('click',()=>{document.querySelectorAll('.nav').forEach(n=>n.classList.toggle('active',n===a))}));
render();

$('clearSamples').onclick=()=>$('sampleConfirm').showModal();
$('sampleConfirm').addEventListener('close',()=>{
 if($('sampleConfirm').returnValue==='remove'){
  expenses=expenses.filter(e=>!e.demo);save();render();notify('Sample expenses removed');
 }
 $('sampleConfirm').returnValue='';
});