/* ============================================================================
   trading-calculator.dom.test.js — behavioural tests for trading-calculator.html

   Run:  npm i jsdom  &&  node trading-calculator.dom.test.js

   77 assertions. Section A proves the original calculator still behaves exactly
   as it did before the merge; B–G cover the hero, the tool switcher, the five
   added calculators, garbage input and EN/ET/RU language sync.
   ========================================================================== */
const path = require('path');

const {JSDOM,VirtualConsole}=require('jsdom');
const fs=require('fs');
const html=fs.readFileSync(path.join(__dirname,'trading-calculator.html'),'utf8');
const errs=[];
const vc=new VirtualConsole();
vc.on('jsdomError',e=>{ if(!/scrollTo/.test(e.message)) errs.push(e.message); });
const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.dev/trading-calculator.html',virtualConsole:vc});
const w=dom.window,d=w.document,q=id=>d.getElementById(id);
const T=id=>{const e=q(id);return e?e.textContent.replace(/\s+/g,' ').trim():'<<missing '+id+'>>';};
const fire=(el,t)=>el.dispatchEvent(new w.Event(t,{bubbles:true}));
const click=el=>el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));
let pass=0,fail=0;
const t=(n,c,x)=>{if(c){pass++;console.log('  ok   '+n);}else{fail++;console.log('  FAIL '+n+(x!==undefined?' -> '+JSON.stringify(x):''));}};

console.log('\n=== A · ORIGINAL CALCULATOR STILL INTACT ===');
t('no fatal script errors', errs.length===0, errs);
['ticker','searchBtn','price','priceCcy','capital','capCcy','result','logTable','logBody','donBtn','note','backlink']
  .forEach(id=>t('original #'+id+' present', !!q(id)));
t('original applyLang ran (h1 filled)', T('h1').length>0, T('h1'));
t('original lang buttons still 3', d.querySelectorAll('.langsw button').length===3);
t('original donate link intact', q('donBtn').href.indexOf('paypal.me')>-1, q('donBtn').href);
// original core calculation must still work exactly as before
q('price').value='50'; q('capital').value='1000'; q('priceCcy').value='EUR'; q('capCcy').value='EUR';
fire(q('priceCcy'),'change'); fire(q('price'),'input'); fire(q('capital'),'input');
t('original math: 1000 / 50 = 20 shares', /\b20\b/.test(T('result')), T('result'));
q('price').value='30'; fire(q('price'),'input');
t('original math: 1000 / 30 = 33 shares', /\b33\b/.test(T('result')), T('result'));
t('original leftover block rendered', T('result').indexOf('10')>-1);

console.log('\n=== B · NEW STRUCTURE ===');
t('6 tool buttons', d.querySelectorAll('#toolsNav button').length===6);
t('6 panels', d.querySelectorAll('.panel').length===6);
t('exactly one panel open', d.querySelectorAll('.panel.on').length===1);
t('tool 01 is the original one', q('pan-shares').contains(q('result')));
t('hero video present', !!q('heroVid'));
t('hero video muted + loop + playsinline',
  q('heroVid').hasAttribute('muted')&&q('heroVid').hasAttribute('loop')&&q('heroVid').hasAttribute('playsinline'));
t('hero video has poster', q('heroVid').getAttribute('poster').indexOf('.jpg')>-1);
t('hero source path', d.querySelector('#heroVid source').getAttribute('src')==='assets/trading-calculator-hero.mp4');
t('hero title filled', T('hTitle').length>0, T('hTitle'));
t('sound toggle labelled', T('heroAudioTxt').length>0, T('heroAudioTxt'));
t('currency select populated', q('toolCcy').options.length>=5, q('toolCcy').options.length);
const badFor=[];d.querySelectorAll('label[for]').forEach(l=>{if(!q(l.getAttribute('for')))badFor.push(l.getAttribute('for'));});
t('every label[for] resolves', badFor.length===0, badFor);

console.log('\n=== C · NEW TOOLS COMPUTE ===');
click(d.querySelector('[data-tool="avg"]'));
t('averaging panel opened', q('pan-avg').classList.contains('on'));
// seeded 235.50 / 10 / 259.65 -> profit position, auto target below price
t('avg: profit position detected (green)', q('ax_dir').className.indexOf('g')>-1, q('ax_dir').className);
t('avg: result rendered', /\d/.test(T('ax_res')), T('ax_res').slice(0,90));
t('avg: sensitivity table has 6 rows', q('ax_tb').children.length===6);
// loss position, target = price*1.01 -> 190 shares
q('ax_avg').value='300'; q('ax_qty').value='10'; q('ax_px').value='250';
fire(q('ax_avg'),'input');
t('avg: loss position warns (amber)', q('ax_dir').className.indexOf('w')>-1, q('ax_dir').className);
t('avg: 190 shares for 1% target', T('ax_res').indexOf('190')>-1, T('ax_res').slice(0,120));
// unreachable custom target
click(q('ax_optC')); q('ax_cust').value='400'; fire(q('ax_cust'),'input');
t('avg: unreachable target explained', T('ax_res').length>20 && !/\b190\b/.test(T('ax_res')));
click(q('ax_opts').querySelector('[data-p="1"]'));
// budget cap
q('ax_bud').value='1000'; fire(q('ax_bud'),'input');
t('avg: budget cap warning shown', d.querySelector('#ax_res .callout.w')!==null);
q('ax_bud').value=''; fire(q('ax_bud'),'input');

click(d.querySelector('[data-tool="size"]'));
t('size: 20 shares for 10000/1%/100/95', T('sx_res').indexOf('20')>-1, T('sx_res').slice(0,90));
t('size: tier table 3 rows', q('sx_tb').children.length===3);
t('size: streak table 5 rows', q('sx_kb').children.length===5);
q('sx_stop').value='100'; fire(q('sx_stop'),'input');
t('size: stop==entry handled, no Infinity', T('sx_res').indexOf('Infinity')===-1 && T('sx_res').length>10);
q('sx_stop').value='95'; fire(q('sx_stop'),'input');

click(d.querySelector('[data-tool="rr"]'));
t('rr: 3.00 shown for 100/95/115', T('rx_res').indexOf('3.00')>-1, T('rx_res').slice(0,90));
t('rr: A+ grade', T('rx_res').indexOf('A+')>-1);
t('rr: break-even 25.0%', T('rx_res').indexOf('25.0')>-1);
t('rr: expectancy table 6 rows', q('rx_tb').children.length===6);
q('rx_tp1').value='90'; fire(q('rx_tp1'),'input');
t('rr: TP on wrong side explained', T('rx_res').indexOf('3.00')===-1 && T('rx_res').length>15);
q('rx_tp1').value='115'; fire(q('rx_tp1'),'input');

click(d.querySelector('[data-tool="pnl"]'));
t('pnl: net rendered for 100->110 x10', /\d/.test(T('lx_res')), T('lx_res').slice(0,90));
t('pnl: scenarios table 8 rows', q('lx_tb').children.length===8);
click(q('lx_side').querySelector('[data-s="short"]'));
q('lx_exit').value='90'; fire(q('lx_exit'),'input');
t('pnl: short profits when price falls', T('lx_res').indexOf('+')>-1, T('lx_res').slice(0,70));
click(q('lx_side').querySelector('[data-s="long"]'));

click(d.querySelector('[data-tool="comp"]'));
t('comp: final capital rendered', /\d/.test(T('cx_res')), T('cx_res').slice(0,80));
t('comp: growth table populated', q('cx_tb').children.length>3, q('cx_tb').children.length);
t('comp: dd 20% -> +25.0%', T('cx_ddRes').indexOf('25.0')>-1, T('cx_ddRes'));
t('comp: dd reference 9 rows', q('cx_kb').children.length===9);

console.log('\n=== D · GARBAGE INPUT ===');
['ax_avg','ax_qty','ax_px','sx_eq','rx_entry','lx_entry','cx_start','cx_dd'].forEach(id=>{q(id).value='';fire(q(id),'input');});
let vals='';
d.querySelectorAll('.panel .bignum,.panel .rem-v,.panel .rowline span,.panel td,.panel .bigsub').forEach(e=>{vals+=' '+e.textContent;});
t('no NaN rendered', vals.indexOf('NaN')===-1, vals.slice(0,160));
t('no Infinity rendered', vals.indexOf('Infinity')===-1);
t('no undefined rendered', vals.indexOf('undefined')===-1, vals.slice(0,160));
t('still no script errors', errs.length===0, errs);

console.log('\n=== E · LANGUAGE SYNC (one switcher drives everything) ===');
d.querySelector('.langsw [data-lang="ru"]').click();
t('RU: <html lang> is ru', d.documentElement.lang==='ru');
t('RU: original h1 in Russian', T('h1').indexOf('Сколько')===0, T('h1'));
t('RU: hero title in Russian', T('hTitle').indexOf('Калькулятор')===0, T('hTitle'));
t('RU: new tool nav in Russian', T('nv3')==='Размер позиции', T('nv3'));
t('RU: new tool labels in Russian', T('sx_lEq')==='Капитал счёта', T('sx_lEq'));
t('RU: method block in Russian', T('rx_meth').indexOf('R/R')>-1 && /[а-я]/.test(T('rx_meth')));
t('RU: document.title updated', d.title.indexOf('Калькулятор')===0, d.title);
d.querySelector('.langsw [data-lang="et"]').click();
t('ET: <html lang> is et', d.documentElement.lang==='et');
t('ET: original h1 in Estonian', T('h1').indexOf('Mitu')===0, T('h1'));
t('ET: hero title in Estonian', T('hTitle').indexOf('Kauplemise')===0, T('hTitle'));
t('ET: new tool nav in Estonian', T('nv6')==='Liitintress', T('nv6'));
t('ET: new tool labels in Estonian', T('cx_lStart')==='Algkapital', T('cx_lStart'));
t('ET: no English left in new panels', !/Position size|Break-even|Growth plan/.test(d.querySelector('#pan-comp').textContent));
d.querySelector('.langsw [data-lang="en"]').click();
t('EN restored everywhere', d.documentElement.lang==='en' && T('nv3')==='Position size' && T('h1').indexOf('How many')===0);

console.log('\n=== F · NO ENGLISH LEAKS IN ANY LANGUAGE ===');
['ru','et'].forEach(lang=>{
  d.querySelector('.langsw [data-lang="'+lang+'"]').click();
  const leaks=[];
  d.querySelectorAll('.panel .steptitle,.panel .kicker,.tools-nav span,.panel label').forEach(e=>{
    const s=e.textContent.trim();
    if(/^(Result|Method|Averaging|Position size|Growth plan|Costs|The trade|Trade levels|Your position|Sensitivity)$/.test(s))leaks.push(s);
  });
  t(lang.toUpperCase()+': no untranslated section titles', leaks.length===0, leaks);
});
d.querySelector('.langsw [data-lang="en"]').click();

console.log('\n=== G · TOOL SWITCHING ===');
d.querySelectorAll('#toolsNav button').forEach(b=>{
  b.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));
  if(d.querySelectorAll('.panel.on').length!==1){fail++;console.log('  FAIL panel count on '+b.dataset.tool);}
});
t('switching keeps exactly one panel open', d.querySelectorAll('.panel.on').length===1);
t('final: no script errors', errs.length===0, errs);

console.log('\n----------------------------------------');
console.log('passed: '+pass+'   failed: '+fail);
process.exit(fail?1:0);
