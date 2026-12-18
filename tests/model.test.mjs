import test from 'node:test';
import assert from 'node:assert/strict';
import {hundredths, preset, readBudget, project, ceiling, savings} from '../web/model.mjs';
import {lab, limits, scenarios} from '../web/config.mjs';

const bike = readBudget(preset('bike'));

test('decimal entries parse into integer cents, including typical floating-point traps',()=>{
  assert.equal(hundredths('12.30'),1230);
  assert.equal(hundredths('1.15'),115);
  assert.equal(hundredths('.5'),50);
  assert.equal(hundredths('0.01'),1);
  assert.equal(hundredths(limits.dollars),limits.dollars*100);
  for (const bad of [null,undefined,'', '.', '1.002','x','-1','Infinity','1e3',limits.dollars+1]) {
    assert.throws(()=>hundredths(bad), RangeError);
  }
  for (const month of [0,13,1.1,'January']) assert.throws(()=>readBudget({...preset('bike'),month}), RangeError);
});

test('the year can finish in surplus despite an earlier gap',()=>{
  const result = project(bike);
  assert.equal(result.net,4000);
  assert.equal(result.first.name,'May');
  assert.equal(result.first.begin,26000);
  assert.equal(result.first.balance,-12000);
  assert.equal(result.rows[5].balance,-8000);
  assert.equal(result.rows[7].balance,0);
  assert.equal(result.finish,16000);
  assert.equal(result.rows.reduce((total,row)=>total+row.extra,0),42000);
});

test('the $76 monthly limit lands exactly on zero in May',()=>{
  assert.deepEqual(ceiling(bike),{possible:true,cap:7600});
  const atLimit = project({...bike,cost:7600});
  assert.equal(atLimit.first,undefined);
  assert.equal(atLimit.low.balance,0);
  assert.equal(atLimit.finish,44800);
  assert.equal(project({...bike,cost:7601}).first.balance,-5);
});

test('the limit can fall after the bill, and an impossible year reports exact additional cash',()=>{
  const end = {...bike, opening:1200, pay:0, other:0, surprise:0, month:1};
  assert.deepEqual(ceiling(end),{possible:true,cap:100});
  assert.deepEqual(ceiling({...end,opening:0}),{possible:true,cap:0});
  assert.deepEqual(ceiling({...bike,month:1}),{possible:false,extra:18000});
  assert.deepEqual(ceiling({...end,other:200,surprise:50}),{possible:false,extra:1250});
});

test('the penny limit holds for every scenario and all 12 payment dates',()=>{
  assert.equal(new Set(scenarios.map(s=>s.id)).size,scenarios.length);
  assert.equal(ceiling(readBudget(preset('laptop'))).cap,5444);
  for (const scenario of scenarios) {
    assert.match(scenario.id,/^[a-z0-9-]+$/);
    for (let month=1; month<=12; month++) {
      const b = readBudget({...scenario,month});
      const lim = ceiling(b);
      if (lim.possible) {
        assert.ok(!project({...b,cost:lim.cap}).first);
        assert.ok(project({...b,cost:lim.cap+1}).first);
      } else {
        assert.ok(!project({...b,opening:b.opening+lim.extra,cost:0}).first);
        assert.ok(project({...b,opening:b.opening+lim.extra-1,cost:0}).first);
      }
    }
  }
});

test('the list accepts another challenge and unknown IDs fall back to the first',()=>{
  const extra = {...preset('bike'),id:'example',cost:72.31,month:12};
  const extended = [...scenarios,extra];
  assert.equal(project(readBudget(preset('example',extended))).finish,49228);
  assert.equal(preset('__proto__'),scenarios[0]);
});

test('month-end deposits agree with an annuity calculation, with a separate inflation adjustment',()=>{
  const result = savings(lab);
  assert.deepEqual(result,{paid:288000,interest:65400,nominal:353400,purchasing:289911});
  for (const rate of [0.01,1,4,8.25]) {
    const input = {...lab,rate,deposit:89.41,years:17};
    const r = rate / 1200;
    const fv = 8941 * Math.expm1(204 * Math.log1p(r)) / r;
    const actual = savings(input);
    assert.equal(actual.nominal,Math.round(fv));
    assert.equal(actual.purchasing,Math.round(fv / 1.02**17));
  }
});
test('zero rates, empty deposits and unrealistic lab settings do not leak stale results',()=>{
  assert.deepEqual(savings({...lab,deposit:0}),{paid:0,interest:0,nominal:0,purchasing:0});
  assert.deepEqual(savings({...lab,rate:0,inflation:0}),{paid:288000,interest:0,nominal:288000,purchasing:288000});
  for (const invalid of [{years:0},{years:1.5},{years:limits.years+1},{inflation:-1},{rate:limits.rate+1}]) {
    assert.throws(()=>savings({...lab,...invalid}), RangeError);
  }
});
