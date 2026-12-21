// index.html 안 스크립트의 문법 오류(같은 이름 두 번 선언 등)를 브라우저 없이 바로 잡아요. 몇 초
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process'),os=require('os');
const h=fs.readFileSync(path.resolve(__dirname,'../index.html'),'utf8');
const parts=[...h.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);let bad=0;
parts.forEach((js,i)=>{const f=path.join(os.tmpdir(),`sg-syntax-${i}.js`);fs.writeFileSync(f,js);
  try{execFileSync(process.execPath,['--check',f],{stdio:'pipe'});console.log(`OK   script ${i+1} (${(js.length/1024).toFixed(0)}KB)`)}
  catch(e){bad++;console.log(`BAD  script ${i+1}\n`+String(e.stderr).split('\n').slice(0,6).join('\n'))}});
/* 같은 이름을 맨 위에 두 번 선언하면 화면이 아예 안 떠요 */
const top=[...h.matchAll(/^(?:const|let|function)\s+([A-Za-z_$][\w$]*)/gm)].map(m=>m[1]),seen={};top.forEach(n=>seen[n]=(seen[n]||0)+1);
const dup=Object.keys(seen).filter(n=>seen[n]>1);if(dup.length){bad++;console.log('BAD  같은 이름 두 번 선언:',dup.join(', '))}else console.log('OK   맨 위 이름 겹침 없음 ('+top.length+'개)');
process.exit(bad?1:0);
