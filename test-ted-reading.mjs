import fs from 'node:fs';
import assert from 'node:assert/strict';
import {loadReadings,checkReading,ranges} from './ted-reading.mjs';
const read=name=>JSON.parse(fs.readFileSync(name,'utf8'));
const readings=loadReadings(),links=read('ted-reading-links.json');
const archive=new Map([...read('ted-guides.json'),...read('ted-short.json')].map(a=>[a.id,a]));
const published=[...read('ted-guides.json'),...read('api/ted-releases.json')];
for(const {id} of published)assert.ok(readings[id],id+' is missing a full reading');
for(const [id,r] of Object.entries(readings)){
 const a=archive.get(id), result=checkReading(a,r);
 assert.deepEqual(links.find(x=>x.id===id),{id,url:a.url,transcript:a.url+'?language=en&view=transcript',media:'video'});
 assert.ok(result.words>=ranges[r.level][0]);
 const invalid=structuredClone(r);invalid.paragraphs[0][0][1]='';
 assert.throws(()=>checkReading(a,invalid),/bilingual/);
 assert.throws(()=>checkReading({...a,url:'https://www.ted.com/talks'},r),/metadata/);
 console.log(r.level,result.words,id);
}
