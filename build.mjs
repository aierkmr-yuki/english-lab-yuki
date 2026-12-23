import fs from 'node:fs';
let html=fs.readFileSync('index.template.html','utf8').replace('__LEXICON__',()=>fs.readFileSync('oxford.json','utf8'));
html=html.replaceAll('/audio/','./audio/').replaceAll('/api/editions','./api/editions.json').replaceAll('/license','./license.txt');
fs.writeFileSync('index.html',html);
