import {limits, scenarios} from './config.mjs';

export const months = ['January','February','March','April','May','June',
  'July','August','September','October','November','December'];
export const amounts = ['opening','pay','other','cost','surprise'];

// Parse decimal strings directly. Refuse incomplete entries, exponents and fractions of a cent.
export function hundredths(value, max=limits.dollars) {
  const parts = /^(\d+)(?:\.(\d{0,2}))?$/.exec(String(value).trim().replace(/^\.(?=\d)/,"0."));
  if (!parts) throw new RangeError('Use a nonnegative number with up to two decimal places.');
  const result = Number(parts[1])*100 + Number((parts[2] || '').padEnd(2,'0'));
  if (!Number.isSafeInteger(result) || result > max*100) throw new RangeError('Value out of range.');
  return result;
}
export function preset(id, list=scenarios) {
  return list.find(item=>item.id===id) || list[0];
}
export function readBudget(values) {
  const month = Number(values.month);
  if (!Number.isInteger(month) || month<1 || month>12) throw new RangeError('Select a month.');
  return {month,...Object.fromEntries(amounts.map(key=>[key,hundredths(values[key])]))};
}

// All budget values below are integer cents. A shortfall is carried forward with no fees.
export function project({opening,pay,other,cost,surprise,month}) {
  let balance = opening;
  const net = 2*pay - other - cost;
  const rows = months.map((name,i)=>{
    const begin = balance;
    const extra = i+1 === month ? surprise : 0;
    balance += net - extra;
    return {name, begin, income:2*pay, other, cost, extra, balance};
  });
  return {net, rows, first:rows.find(row=>row.balance<0), finish:balance,
    low:rows.reduce((low,row)=>row.balance<low.balance?row:low)};
}

// In month k, the closing balance falls by k cents for each extra cent of monthly cost.
// All twelve caps must hold, including those after the one-time expense.
export function ceiling(budget) {
  const free = project({...budget,cost:0});
  const cap = Math.min(...free.rows.map((row,i)=>Math.floor(row.balance/(i+1))));
  return cap<0 ? {possible:false, extra:-free.low.balance} : {possible:true, cap};
}

// Rate and inflation inputs are annual percentages with two decimal places.
// The nominal annual interest rate is divided by 12. Deposits come AFTER each credit.
export function savings({deposit,rate,inflation,years}) {
  const payment = hundredths(deposit);
  const monthly = hundredths(rate,limits.rate)/10000/12;
  const priceFactor = 1 + hundredths(inflation,limits.rate)/10000;
  const n = Number(years);
  if (!Number.isInteger(n) || n<1 || n>limits.years) throw new RangeError('Invalid term.');
  let balance = 0;
  for (let i=0;i<n*12;i++) balance = balance*(1+monthly)+payment;
  const paid = payment*12*n;
  return {paid,interest:Math.round(balance)-paid, nominal:Math.round(balance),
    purchasing:Math.round(balance/priceFactor**n)};
}
