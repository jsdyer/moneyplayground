import {scenarios, limits, lab} from './config.mjs';
import {months, amounts, readBudget, project, ceiling, preset, savings} from './model.mjs';

const $ = id=>document.getElementById(id);
const write = (id,value)=>{$(id).textContent = value;};
const fieldValues = keys=>Object.fromEntries(keys.map(key=>[key,$(key).value]));
const money = new Intl.NumberFormat('en-CA',{style:'currency',currency:'CAD'});
const whole = new Intl.NumberFormat('en-CA',{style:'currency',currency:'CAD',maximumFractionDigits:0});
const dollars = cents=>(cents%100 ? money : whole).format(cents/100);
const signed = cents=>(cents>0 ? '+' : '') + dollars(cents);
const element = (tag,text='')=>{
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
};
const requested = new URLSearchParams(location.search).get('scene');
const scene = preset(requested);
const original = readBudget(scene);
const base = project(original);
let selected = scene.month-1;
let revised = base;
let limit;
let reduction;

$('warning').hidden = requested===null || requested===scene.id;
for (const item of scenarios) {
  const link = element('a',item.title);
  link.href = './?scene=' + encodeURIComponent(item.id);
  if (scene===item) link.setAttribute('aria-current','page');
  $('scenes').append(link);
}
for (const id of [...amounts,'deposit']) $(id).max = limits.dollars;
for (const id of ['rate','inflation']) $(id).max = limits.rate;
$('years').max = limits.years;
write('bill',scene.bill);
const bars = months.map((month,i)=>{
  $('month').add(new Option(month,String(i+1)));
  const button = element('button');
  button.id = 'month-' + (i+1);
  const bar = element('span');
  const mark = element('span');
  const label = element('span',month.slice(0,3));
  bar.className = 'bar';
  mark.className = 'mark';
  label.className = 'month';
  button.append(bar,mark,label);
  button.addEventListener('click',()=>{selected=i; inspect();});
  $('bars').append(button);
  return {button,bar,mark};
});

function inspect() {
  bars.forEach(({button},i)=>button.setAttribute('aria-pressed',String(i===selected)));
  const row = revised.rows[selected];
  const diff = row.balance-base.rows[selected].balance;
  write('selected',row.name + (row.extra ? ' · ' + scene.expense : '') + ' · ' + dollars(row.balance));
  const extra = row.extra ? ' − ' + dollars(row.extra) + ' one-time' : '';
  write('equation',dollars(row.begin)+' opening + '+dollars(row.income)+' pay − '+dollars(row.other)+
    ' costs − '+dollars(row.cost)+' monthly bill'+extra+' = '+dollars(row.balance));
  write('relative',diff ? signed(diff)+' compared with the original '+row.name+' close.' : 'Same as the original '+row.name+' close.');
}

function plot() {
  const levels = [...revised.rows,...base.rows].map(row=>row.balance);
  const high = Math.max(0,...levels);
  const low = Math.min(0,...levels);
  const span = high-low || 1;
  const y = amount=>100*(.11 + .78*((high-amount)/span));
  const zero = high===low ? 50 : y(0);
  $('bars').parentElement.style.setProperty('--zero',zero+'%');
  $('rows').replaceChildren();
  revised.rows.forEach((row,i)=>{
    const {button,bar,mark} = bars[i];
    const before = base.rows[i].balance;
    const label = row.name+' close '+dollars(row.balance)+', original '+dollars(before);
    button.setAttribute('aria-label',label);
    button.title = label;
    bar.classList.toggle('loss',row.balance<0);
    bar.style.top = (row.balance>0 ? y(row.balance) : zero)+'%';
    bar.style.height = Math.abs(78*row.balance/span)+'%';
    mark.style.top = (before ? y(before) : zero)+'%';
    const tr = element('tr');
    const th = element('th',row.name);
    th.scope = 'row';
    tr.append(th);
    for (const value of [row.begin,row.income,row.other,row.cost,row.extra,row.balance,before]) {
      tr.append(element('td',dollars(value)));
    }
    $('rows').append(tr);
  });
  inspect();
}

function showAnswer() {
  $('apply').hidden = !limit.possible || limit.cap>limits.dollars*100;
  if (!limit.possible) {
    write('hint','Even at $0 a month, another '+dollars(limit.extra)+' in starting cash would be needed to cover every month.');
    return;
  }
  write('hint','The highest monthly bill that keeps all 12 closing balances at or above zero is '+dollars(limit.cap)+'.');
  write('apply','Try '+dollars(limit.cap)+'/mo');
}

function update(event) {
  let budget;
  try {
    budget = readBudget(fieldValues([...amounts,'month']));
  } catch {
    write('invalid','Fill in every amount from $0 to '+dollars(limits.dollars*100)+' with up to two decimal places.');
    $('invalid').hidden = false;
    $('quick').hidden = true;
    $('solve').setAttribute('aria-expanded','false');
    write('solve','Reveal the limit');
    for (const id of ['results','extras','answer','transfer']) $(id).hidden = true;
    $('paused').hidden = false;
    $('solve').disabled = true;
    return;
  }
  $('invalid').hidden = $('paused').hidden = true;
  $('results').hidden = $('extras').hidden = $('solve').disabled = false;
  revised = project(budget);
  limit = ceiling(budget);
  reduction = original.cost-budget.cost;
  const {first,finish,net} = revised;
  if (event?.target !== $('slider')) {
    $('slider').max = Math.min(limits.dollars,Math.max(limits.slider,Math.ceil(budget.cost/10000)*100,scene.cost));
  }
  $('quick').hidden = false;
  write('quick',(first?first.name+' short by '+dollars(-first.balance):'All months covered')+' · See year ↓');
  $('slider').value = Math.round(budget.cost/100);
  write('upper',dollars(Number($('slider').max)*100));
  write('story',scene.expense+' in '+months[budget.month-1]+' costs '+dollars(budget.surprise)+'. Find the biggest monthly bill you can cover all year.');
  write('start',dollars(budget.opening));
  write('income','2 × '+dollars(budget.pay));
  write('regular',dollars(budget.other));
  write('net',signed(net));
  write('short',first?.name || 'None');
  write('gap',first ? dollars(-first.balance)+' short' : 'All months covered');
  $('short').parentElement.classList.toggle('short',!!first);
  write('finish',dollars(finish));
  document.querySelector('.summary').classList.toggle('long', Math.max(Math.abs(finish),Math.abs(net))>=1000000 || first?.name==='September');
  write('delta',finish===base.finish ? 'as in the original' : signed(finish-base.finish)+' vs original');
  $('answer').hidden = $('solve').getAttribute('aria-expanded')!=='true';
  if (!$('answer').hidden) showAnswer();
  $('transfer').hidden = reduction<=0;
  if (reduction>0) write('transfer','Use the '+dollars(reduction)+'/mo bill reduction');
  plot();
}

function growth() {
  const values = fieldValues(Object.keys(lab));
  let result;
  try {
    result = savings(values);
  } catch {
    write('lab-error','Enter $0–'+dollars(limits.dollars*100)+', rates from 0 to '+limits.rate+'% and 1–'+limits.years+' whole years. Use up to two decimal places for money and rates.');
    $('lab-error').hidden = false;
    $('lab-result').hidden = true;
    return;
  }
  $('lab-error').hidden = true;
  $('lab-result').hidden = false;
  write('term','After '+values.years+(Number(values.years)===1?' year':' years'));
  for (const [key,value] of Object.entries(result)) write(key,money.format(value/100));
  write('lab-summary',money.format(Number(values.deposit))+' per month at '+values.rate+'% annual interest, compounded monthly.');
  write('lesson','At '+values.inflation+'% annual inflation, '+money.format(result.nominal/100)+
    ' then buys what '+money.format(result.purchasing/100)+' buys today.');
}

function reset() {
  for (const id of [...amounts,'month']) $(id).value = scene[id];
  selected = scene.month-1;
  $('solve').setAttribute('aria-expanded','false');
  write('solve','Reveal the limit');
  $('assumptions').open = false;
  update();
}
$('slider').addEventListener('input',event=>{
  $('cost').value = $('slider').value;
  update(event);
});
$('month').addEventListener('change',()=>{
  selected = Number($('month').value)-1;
  update();
});
for (const id of amounts) $(id).addEventListener('input',update);
$('reset').addEventListener('click',reset);
$('solve').addEventListener('click',()=>{
  const open = $('answer').hidden;
  $('solve').setAttribute('aria-expanded',String(open));
  write('solve',open?'Hide the limit':'Reveal the limit');
  $('answer').hidden = !open;
  if (open) showAnswer();
});
$('apply').addEventListener('click',()=>{
  $('cost').value = limit.cap/100;
  selected = $('month').selectedIndex;
  update();
});
$('transfer').addEventListener('click',()=>{
  $('deposit').value = reduction/100;
  growth();
  $('deposit').focus();
});
function resetLab() {
  for (const [id,initial] of Object.entries(lab)) $(id).value = initial;
  growth();
}
$('lab-reset').addEventListener('click',resetLab);
for (const id of Object.keys(lab)) $(id).addEventListener('input',growth);
$('print').addEventListener('click',()=>window.print());
let wasOpen;
window.addEventListener('beforeprint',()=>{wasOpen = $('ledger').open; $('ledger').open = true;});
window.addEventListener('afterprint',()=>{$('ledger').open = wasOpen;});
reset();
resetLab();
// Avoid restoring edited amounts when a browser brings this page back from history.
window.addEventListener('pagehide',()=>{reset(); resetLab();});
