const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const root = process.env.SPENDWISE_DIR || __dirname;
const source = fs.readFileSync(root + '/app.js', 'utf8');
const html = fs.readFileSync(root + '/index.html', 'utf8');
const store = new Map();
class Element {
  constructor() { this.value=''; this.textContent=''; this.innerHTML=''; this.style={}; this.dataset={}; this.classList={toggle(){}}; this.listeners={}; }
  append() {}
  focus() {}
  showModal() { this.open=true; }
  close() { this.open=false; this.listeners.close?.(); }
  addEventListener(type, fn) { this.listeners[type]=fn; }
}
const elements = new Map();
const document = {
  getElementById(id) { if(!elements.has(id)) elements.set(id,new Element()); return elements.get(id); },
  querySelectorAll() { return []; },
  createElement() { return new Element(); }
};
const localStorage = {getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
let sequence=0;
const context=vm.createContext({document,localStorage,Intl,Date,Math,Number,String,Array,JSON,
  crypto:{randomUUID:()=> 'test-'+(++sequence)},setTimeout:()=>1,clearTimeout(){}});
vm.runInContext(source,context);
const run=s=>vm.runInContext(s,context);
const el=id=>document.getElementById(id);
assert.match(html,/id="expenseForm"/);
assert.equal(run('total(inMonth(today.slice(0,7)))'),27450);
assert.equal(el('count').textContent,7);
assert.match(el('chart').innerHTML,/<svg/);
assert.match(el('legend').innerHTML,/Food/);
assert.equal(run("shiftMonth('2026-01',-1)"),'2025-12');
assert.equal(run("shiftMonth('2026-12',1)"),'2027-01');
assert.equal(run("esc('<script>')"),'&lt;script&gt;');
el('add').onclick();
assert.equal(el('editor').open,true);
el('name').value='Test lunch';el('amount').value='12.34';el('category').value='Food';el('date').value=run('today');
el('expenseForm').onsubmit({preventDefault(){}});
assert.equal(run('total(inMonth(today.slice(0,7)))'),28684);
assert.equal(JSON.parse(store.get('spendwise-expenses-v1')).length,13);
run("openEditor('test-1')");
el('amount').value='20.00';el('category').value='Transport';
el('expenseForm').onsubmit({preventDefault(){}});
assert.equal(run("expenses.find(e=>e.id==='test-1').cents"),2000);
assert.equal(run("expenses.find(e=>e.id==='test-1').category"),'Transport');
el('filter').value='Transport';el('filter').onchange();
assert.match(el('rows').innerHTML,/Test lunch/);
assert.doesNotMatch(el('rows').innerHTML,/Weekly groceries/);
el('rows').onclick({target:{closest:()=>({dataset:{delete:'test-1'}})}});
assert.equal(el('confirm').open,true);
el('confirm').returnValue='delete';el('confirm').close();
assert.equal(run("expenses.some(e=>e.id==='test-1')"),false);
el('month').value=run('shiftMonth(today.slice(0,7),-1)');el('month').onchange();
assert.equal(el('total').textContent,'$420.00');
assert.equal(JSON.parse(store.get('spendwise-expenses-v1')).some(e=>e.id==='test-1'),false);
run("openEditor('demo-0')");
el('expenseForm').onsubmit({preventDefault(){}});
el('clearSamples').onclick();
el('sampleConfirm').returnValue='remove';el('sampleConfirm').close();
assert.equal(run('expenses.length'),1);
assert.equal(run("expenses[0].id"),'demo-0');
assert.equal(el('sampleNotice').hidden,true);
console.log('Passed: totals, chart, month navigation, escaping, add, save, edit, categorize, filter, delete and sample removal.');
