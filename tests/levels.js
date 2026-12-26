// Checks that every level's answer works, its starting code doesn't, and the generated puzzles are solvable.
const fs=require('fs'),vm=require('vm');global.window=global;const D=require('path').join(__dirname,'..')+'/';
for(const f of ['skulpt.min.js','skulpt-stdlib.js'])vm.runInThisContext(fs.readFileSync(D+'vendor/'+f,'utf8'));
vm.runInThisContext(['levels','levels-more','levels-basics','levels-extra','engine','practice'].map(f=>fs.readFileSync(D+f+'.js','utf8')).join('\n')+';Object.assign(globalThis,{GAMES,runLevel,runConsole,checkConsole,daily,predictRound,rng,tools,plain,QUIZ,SKILLS,place,PREDICT})');
(async()=>{let bad=0,n=0;const ids=new Set;
for(const g of GAMES)for(const [i,l] of g.levels.entries()){n++;ids.add(g.id+'-'+(i+1));if(l.free)continue;
 if(g.con){const s=await checkConsole(l,l.sol),t=await checkConsole(l,l.start);if(s){bad++;console.log('SOL',g.id,i+1,s)}if(!t){bad++;console.log('STARTPASS',g.id,i+1)}else console.log(g.id,i+1,'|',t.line,t.msg)}
 else{const w=l.world||g.id,s=runLevel(w,l,l.sol),t=runLevel(w,l,l.start);if(s.bad){bad++;console.log('SOL',g.id,i+1,s.bad)}if(!t.bad){bad++;console.log('STARTPASS',g.id,i+1)}else if(g.id==='bugs')console.log(g.id,i+1,'|',t.bad.line,t.bad.msg)}}
const cov=SKILLS.flatMap(s=>s.ids);console.log('levels',n,'uncovered',[...ids].filter(i=>!cov.includes(i)),'unknown',cov.filter(i=>!ids.has(i)));
let d=0,nob=0;const titles={};for(let k=20800;k<21200;k++){const l=daily(k);if(!l.sol){d++;continue}titles[l.t]=(titles[l.t]||0)+1;const r=runLevel(l.world,l,l.sol);if(r.bad){d++;if(d<4)console.log('DAILY',k,l.t,l.sol,r.bad)}if(!runLevel(l.world,l,'').bad)nob++}console.log('daily bad',d,'empty passes',nob,titles);
let p=0;for(let k=0;k<60;k++){const q=tools(rng(k));for(let i=0;i<10;i++){const r=predictRound(i,q);if(!r||!r.opts.includes(r.ans)||new Set(r.opts).size<3){p++;}}}console.log('predict bad',p);
QUIZ.forEach((q,i)=>{if(!/x at|times/.test(q.ask))console.log('quiz',i,plain(q.code)===q.opts[q.a])});
const tr=runLevel('bar',GAMES.find(g=>g.id==='bar').levels[7],GAMES.find(g=>g.id==='bar').levels[7].sol).runs[0].trace;console.log(JSON.stringify(tr.slice(0,4)));
let r=await runConsole('x = int(input("n? "))\nprint(x)',async()=>{await new Promise(r=>setTimeout(r,4500));return 'abc'},()=>{});console.log(r.bad);
r=await runConsole('while True:\n    print(1)',async()=>'',()=>{});console.log(r.bad);
r=await runConsole('import os',async()=>'',()=>{});console.log(r.bad.msg);r=await runConsole('import random, time, math\nprint(random.choice([1]))\ntime.sleep(0.1)\nprint(math.pi)',async()=>'',()=>{});console.log(r.out,r.bad);
console.log(bad||d||p||nob?'FAILED':'All good');process.exit(bad||d||p||nob?1:0)})();
