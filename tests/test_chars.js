// 실행: node tests/test_chars.js
// 이모지가 파일에 들어 있으면 회사 내부망으로 옮길 수 없다(별·화살표 같은 일반 특수 기호는 괜찮다). 그림은 critter()로 그린다
const fs=require('fs'),path=require('path'),root=path.resolve(__dirname,'..'),bad=[];
const RE=/\p{Emoji_Presentation}|\p{Extended_Pictographic}\ufe0f|[\u200d\ufe0f\u{1f000}-\u{1ffff}]/gu;
for(const f of fs.readdirSync(root,{recursive:true}))if(!/^\.git[\\/]|node_modules/.test(f)&&/(\.(html|js|md|css|json|txt|yml)|LICENSE)$/.test(f))
  fs.readFileSync(path.join(root,f),'utf8').split('\n').forEach((l,i)=>{for(const m of l.matchAll(RE))bad.push(`${f}:${i+1} U+${m[0].codePointAt(0).toString(16).toUpperCase()}`)});
if(bad.length){console.error('이모지가 있음:\n'+bad.join('\n'));process.exit(1)}
console.log('통과 이모지 검사');
