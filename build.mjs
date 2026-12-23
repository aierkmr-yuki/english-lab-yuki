import fs from 'node:fs';
let html=fs.readFileSync('index.template.html','utf8').replace('__LEXICON__',()=>fs.readFileSync('oxford.json','utf8'));
const content=fs.readFileSync('library-content.js','utf8')
 .replace('__THEME_DATA__',()=>fs.readFileSync('scenes.json','utf8'))
 .replace('__TED_DATA__',()=>fs.readFileSync('ted-guides.json','utf8'))
 .replace('__EXPRESSIONS__',()=>JSON.stringify(fs.readFileSync('ted-expressions.tsv','utf8').trim().split(/\r?\n/).map(row=>row.split('|'))))
 .replace('__GRAMMAR__',()=>JSON.stringify(fs.readFileSync('ted-grammar.txt','utf8').trim().split(/\r?\n/)));
html=html.replace('// THEMED_LIBRARY',()=>content);
html=html.replaceAll('/audio/','./audio/').replaceAll('/api/editions','./api/editions.json').replaceAll('/license','./license.txt');
fs.writeFileSync('index.html',html);
