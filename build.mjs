import fs from 'node:fs';
import {loadReadings,checkReading} from './ted-reading.mjs';
let html=fs.readFileSync('index.template.html','utf8').replace('__LEXICON__',()=>fs.readFileSync('oxford.json','utf8'));
const tsv=name=>fs.readFileSync(name,'utf8').trim().split(/\r?\n/).filter(l=>l&&!l.startsWith('#')).map(l=>l.split('|'));
const released=new Map(JSON.parse(fs.readFileSync('api/ted-releases.json','utf8')).map(r=>[r.id,r.date]));
const short=JSON.parse(fs.readFileSync('ted-short.json','utf8'))
 .map((a,i)=>({...a,index:61000+i,date:released.get(a.id)})).filter(a=>released.has(a.id));
const baseTed=JSON.parse(fs.readFileSync('ted-guides.json','utf8'));
const allTed=new Map([...baseTed,...JSON.parse(fs.readFileSync('ted-short.json','utf8'))].map(a=>[a.id,a]));
const verified=new Map(JSON.parse(fs.readFileSync('ted-reading-links.json','utf8')).map(a=>[a.id,a]));
const readings=Object.fromEntries(Object.entries(loadReadings()).map(([id,reading])=>{
 const lesson=allTed.get(id),proof=verified.get(id);
 if(!lesson||!proof||proof.url!==lesson.url||proof.media!=='video'||proof.transcript!==lesson.url+'?language=en&view=transcript')throw Error('Unverified TED links: '+id);
 return [id,{...reading,...checkReading(lesson,reading),...proof}];
}));
console.log('Validated',Object.keys(readings).length,'TED close-reading lessons');
const content=fs.readFileSync('library-content.js','utf8')
 .replace('__CLOSE_READINGS__',()=>JSON.stringify(readings).replaceAll('<','\\u003c'))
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
html=html.replace('/* BEYOND_DESIGN */',()=>['tokens','components'].map(file=>fs.readFileSync('design/'+file+'.css','utf8')).join('\n'));
html=html.replace('__BEYOND_ICONS__',()=>fs.readFileSync('design/icons.json','utf8').trim());
fs.writeFileSync('index.html',html);
