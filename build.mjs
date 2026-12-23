import fs from 'node:fs';
let html=fs.readFileSync('index.template.html','utf8').replace('__LEXICON__',()=>fs.readFileSync('oxford.json','utf8'));
const tsv=name=>fs.readFileSync(name,'utf8').trim().split(/\r?\n/).filter(l=>l&&!l.startsWith('#')).map(l=>l.split('|'));
const released=new Map(JSON.parse(fs.readFileSync('api/ted-releases.json','utf8')).map(r=>[r.id,r.date]));
const short=JSON.parse(fs.readFileSync('ted-short.json','utf8'))
 .map((a,i)=>({...a,index:61000+i,date:released.get(a.id)})).filter(a=>released.has(a.id));
const content=fs.readFileSync('library-content.js','utf8')
 .replace('__ENGINEERING_TERMS__',()=>JSON.stringify(Object.fromEntries(tsv('engineering-terms.tsv').map(([w,...v])=>[w,v]))))
 .replace('__TED_PRACTICE__',()=>JSON.stringify(tsv('ted-practice.tsv')))
 .replace('__TED_SHORT__',()=>JSON.stringify(short))
 .replace('__SCENE_EXAMPLES__',()=>JSON.stringify(Object.fromEntries(fs.readFileSync('scene-examples.tsv','utf8').trim().split(/\r?\n/).map(line=>{const [word,...entry]=line.split('|');return [word.toLowerCase(),entry]}))))
 .replace('__THEME_DATA__',()=>fs.readFileSync('scenes.json','utf8'))
 .replace('__TED_DATA__',()=>fs.readFileSync('ted-guides.json','utf8'))
 .replace('__EXPRESSIONS__',()=>JSON.stringify(fs.readFileSync('ted-expressions.tsv','utf8').trim().split(/\r?\n/).map(row=>row.split('|'))))
 .replace('__GRAMMAR__',()=>JSON.stringify(fs.readFileSync('ted-grammar.txt','utf8').trim().split(/\r?\n/)));
html=html.replace('// THEMED_LIBRARY',()=>content);
html=html.replaceAll('/audio/','./audio/').replaceAll('/api/editions','./api/editions.json').replaceAll('/license','./license.txt');
fs.writeFileSync('index.html',html);
