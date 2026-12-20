// ../index.html 을 앱 안에 넣을 수 있게 page.js(문자열)로 바꿔요.
// index.html 을 고친 뒤에는 꼭 `npm run sync` 를 실행하고 함께 커밋해요.
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const src=path.resolve(__dirname,'../../index.html'),out=path.resolve(__dirname,'../page.js');
const html=fs.readFileSync(src,'utf8');
const hash=crypto.createHash('sha256').update(html).digest('hex').slice(0,12);
fs.writeFileSync(out,`// 자동 생성 파일이에요. 직접 고치지 말고 \`npm run sync\` 로 다시 만들어요.\n// index.html sha256 ${hash}\nexport const PAGE_HASH=${JSON.stringify(hash)};\nexport default ${JSON.stringify(html)};\n`);
console.log('page.js',(fs.statSync(out).size/1024).toFixed(0)+'KB','hash',hash);
