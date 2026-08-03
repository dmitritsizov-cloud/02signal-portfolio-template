/* ============================================================================
   trading-calculator.test.js — verifies the math inside trading-calculator.html

   Run:  node trading-calculator.test.js

   The functions are extracted from the shipping page at runtime (everything
   between the MATH-BLOCK-START / MATH-BLOCK-END markers), so these tests can
   never drift out of sync with the code that is actually served.
   ========================================================================== */
const fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, 'trading-calculator.html'), 'utf8');
const mStart = html.indexOf('MATH-BLOCK-START'), mEnd = html.indexOf('MATH-BLOCK-END');
if (mStart < 0 || mEnd < 0) { console.error('MATH-BLOCK markers not found in trading-calculator.html'); process.exit(2); }
const core = html.slice(html.indexOf('var EPS', mStart), mEnd - 3);
const C = {};
new Function('exports',
  core + '\nObject.assign(exports,{expectancy,calcAveraging,calcPositionSize,calcRR,calcPnl,calcCompound,calcRecovery});'
)(C);

let pass = 0, fail = 0;
const close = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol;
function t(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name); }
  else { fail++; console.log('  FAIL ' + name + (extra !== undefined ? '  -> ' + JSON.stringify(extra) : '')); }
}

console.log('\n=== 1. AVERAGING ===');
// Losing position: avg 300, qty 10, price 250. Target avg 275.
// X = 10*(300-275)/(275-250) = 10
let a = C.calcAveraging({ avg: 300, qty: 10, price: 250, targetAvg: 275 });
t('loss: shares = 10', close(a.shares, 10), a);
t('loss: newAvg = 275', close(a.newAvg, 275, 1e-9), a.newAvg);
t('loss: newQty = 20', close(a.newQty, 20), a.newQty);
t('loss: cost = 2500', close(a.cost, 2500), a.cost);
t('loss: direction = down', a.dir === 'down', a.dir);

// Original file semantics: target = price*1.01 with avg BELOW price -> unreachable.
let b = C.calcAveraging({ avg: 235.50, qty: 10, price: 259.65, targetAvg: 259.65 * 1.01 });
t('profit + target above price -> OUT_OF_BAND (original bug)', b.ok === false && b.code === 'OUT_OF_BAND', b);

// Profit position, reachable target (between avg and price)
let c = C.calcAveraging({ avg: 235.50, qty: 10, price: 259.65, targetAvg: 259.65 * 0.99 });
t('profit: feasible', c.ok === true, c);
t('profit: direction = up', c.dir === 'up', c.dir);
t('profit: newAvg hits target', close(c.newAvg, 259.65 * 0.99, 1e-6), c.newAvg);
// verify by identity
t('profit: identity (Q*A+X*P)/(Q+X)=T',
  close((10 * 235.50 + c.shares * 259.65) / (10 + c.shares), 259.65 * 0.99, 1e-6));

// Commission shifts the effective price
let d = C.calcAveraging({ avg: 300, qty: 10, price: 250, targetAvg: 275, feePct: 1 });
// pe = 252.5 -> X = 10*25/22.5 = 11.111...
t('fee: shares = 11.111', close(d.shares, 250 / 22.5, 1e-9), d.shares);
t('fee: newAvg = 275', close(d.newAvg, 275, 1e-9), d.newAvg);

// Whole shares overshoot, never undershoot
let e = C.calcAveraging({ avg: 300, qty: 7, price: 250, targetAvg: 281 });
let ew = C.calcAveraging({ avg: 300, qty: 7, price: 250, targetAvg: 281, wholeShares: true });
t('whole: rounds up', ew.shares === Math.ceil(e.shares), [e.shares, ew.shares]);
t('whole: avg is at or below target (loss case)', ew.newAvg <= 281 + 1e-9, ew.newAvg);

// Budget cap
let g = C.calcAveraging({ avg: 300, qty: 10, price: 250, targetAvg: 275, budget: 1000 });
t('budget: capped flag', g.code === 'CAPPED', g.code);
t('budget: shares = 4', close(g.shares, 4), g.shares);
t('budget: cost <= budget', g.cost <= 1000 + 1e-9, g.cost);
t('budget: newAvg = (10*300+1000)/14', close(g.newAvg, 4000 / 14, 1e-9), g.newAvg);
t('budget: did NOT hit target', g.newAvg > 275, g.newAvg);

// Degenerate inputs
t('zero qty rejected', C.calcAveraging({ avg: 100, qty: 0, price: 90, targetAvg: 95 }).ok === false);
t('negative price rejected', C.calcAveraging({ avg: 100, qty: 5, price: -1, targetAvg: 95 }).ok === false);
t('target == avg -> ALREADY', C.calcAveraging({ avg: 100, qty: 5, price: 90, targetAvg: 100 }).code === 'ALREADY');
t('target == price -> OUT_OF_BAND (no asymptote blowup)',
  C.calcAveraging({ avg: 100, qty: 5, price: 90, targetAvg: 90 }).ok === false);

console.log('\n=== 2. POSITION SIZE ===');
// 10000 equity, 1% risk, entry 100, stop 95 -> risk/share 5 -> 20 shares, 2000 notional
let p = C.calcPositionSize({ equity: 10000, riskPct: 1, entry: 100, stop: 95 });
t('shares = 20', close(p.shares, 20), p.shares);
t('riskMoney = 100', close(p.riskMoney, 100), p.riskMoney);
t('notional = 2000', close(p.notional, 2000), p.notional);
t('side = long', p.side === 'long');
t('exposure = 20%', close(p.exposurePct, 20), p.exposurePct);
t('stop distance = 5%', close(p.stopDistPct, 5), p.stopDistPct);
let ps = C.calcPositionSize({ equity: 10000, riskPct: 0.5, entry: 100, stop: 104 });
t('short detected', ps.side === 'short');
t('short shares = 12.5', close(ps.shares, 12.5), ps.shares);
t('stop == entry rejected', C.calcPositionSize({ equity: 1e4, riskPct: 1, entry: 100, stop: 100 }).ok === false);

console.log('\n=== 3. RISK / REWARD ===');
let r = C.calcRR({ entry: 100, stop: 95, tp1: 115 });
t('R/R = 3', close(r.r1, 3), r.r1);
t('tier = A+', r.tier === 'A+', r.tier);
t('break-even win = 25%', close(r.beWin, 25), r.beWin);
t('expectancy @50% = 1R', close(C.expectancy(r.blended,50), 1), C.expectancy(r.blended,50));
t('expectancy @25% = 0R (break-even)', close(C.expectancy(r.blended,25), 0, 1e-12), C.expectancy(r.blended,25));
let r2 = C.calcRR({ entry: 100, stop: 95, tp1: 110, tp2: 120, alloc1: 50 });
t('blended R/R = 3', close(r2.blended, 3), r2.blended);
let rs = C.calcRR({ entry: 100, stop: 105, tp1: 85 });
t('short R/R = 3', close(rs.r1, 3) && rs.side === 'short', rs);
t('TP on wrong side rejected', C.calcRR({ entry: 100, stop: 95, tp1: 90 }).code === 'TP_WRONG_SIDE');
t('tier B+ at 2.0', C.calcRR({ entry: 100, stop: 95, tp1: 110 }).tier === 'B+');
t('tier null below 1.5', C.calcRR({ entry: 100, stop: 95, tp1: 104 }).tier === null);

console.log('\n=== 4. P&L / BREAK-EVEN ===');
let l = C.calcPnl({ entry: 100, exit: 110, qty: 10, feePct: 0.1 });
t('gross = 100', close(l.gross, 100), l.gross);
t('fees = 1000*0.001 + 1100*0.001 = 2.1', close(l.fees, 2.1), l.fees);
t('net = 97.9', close(l.net, 97.9), l.net);
t('netPct = 9.79%', close(l.netPct, 9.79), l.netPct);
// break-even check: plugging BE back in must give net ~ 0
let be = l.be;
let check = C.calcPnl({ entry: 100, exit: be, qty: 10, feePct: 0.1 });
t('break-even price zeroes out net', close(check.net, 0, 1e-9), check.net);
let sh = C.calcPnl({ entry: 100, exit: 90, qty: 10, side: 'short', feePct: 0.1 });
t('short gross = 100', close(sh.gross, 100), sh.gross);
let shBe = C.calcPnl({ entry: 100, exit: sh.be, qty: 10, side: 'short', feePct: 0.1 });
t('short break-even zeroes out net', close(shBe.net, 0, 1e-9), shBe.net);
let fx = C.calcPnl({ entry: 50, exit: 55, qty: 20, feePct: 0.05, feeFixed: 1 });
let fxBe = C.calcPnl({ entry: 50, exit: fx.be, qty: 20, feePct: 0.05, feeFixed: 1 });
t('fixed-fee break-even zeroes out net', close(fxBe.net, 0, 1e-9), fxBe.net);
t('loss shows negative net', C.calcPnl({ entry: 100, exit: 90, qty: 10 }).net === -100);

console.log('\n=== 5. COMPOUND / DRAWDOWN ===');
let cp = C.calcCompound({ start: 1000, ratePct: 10, periods: 3 });
t('1000 @10% x3 = 1331', close(cp.final, 1331, 1e-9), cp.final);
t('multiple = 1.331', close(cp.multiple, 1.331, 1e-9), cp.multiple);
t('series length = 4', cp.series.length === 4);
let cd = C.calcCompound({ start: 1000, ratePct: 10, periods: 2, deposit: 100 });
// 1000*1.1+100 = 1200 ; 1200*1.1+100 = 1420
t('with deposits = 1420', close(cd.final, 1420, 1e-9), cd.final);
t('contributed = 1200', close(cd.contributed, 1200), cd.contributed);
t('profit = 220', close(cd.profit, 220, 1e-9), cd.profit);
t('negative rate works', close(C.calcCompound({ start: 1000, ratePct: -10, periods: 2 }).final, 810, 1e-9));

t('DD 50% needs +100%', close(C.calcRecovery(50).need, 100), C.calcRecovery(50));
t('DD 20% needs +25%', close(C.calcRecovery(20).need, 25), C.calcRecovery(20));
t('DD 10% needs +11.11%', close(C.calcRecovery(10).need, 100 / 9, 1e-9));
t('DD 100% rejected', C.calcRecovery(100).ok === false);
t('DD 0% rejected', C.calcRecovery(0).ok === false);

console.log('\n----------------------------------------');
console.log(`passed: ${pass}   failed: ${fail}`);
process.exit(fail ? 1 : 0);
