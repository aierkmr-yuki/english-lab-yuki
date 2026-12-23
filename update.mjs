import fs from 'node:fs';
import worker from './worker-cf.js';
const path='api/editions.json';
let data=[];
try {data=JSON.parse(fs.readFileSync(path,'utf8'));} catch {}
const env={EDITIONS_KV:{async get(){return data},async put(k,v){data=JSON.parse(v)}}};
const r=await worker.fetch(new Request('https://example.com/api/editions'),env);
if(!r.ok)throw Error('Update failed: '+r.status);
const updated=await r.json();
const day=new Date(Date.now()+28800000).toISOString().slice(0,10);
const current=updated.find(x=>x.date===day);
if(!current || !current.items.some(x=>x.kind==='news') || !current.items.some(x=>x.kind==='ted'))throw Error('News or TED source unavailable; existing archive preserved.');
fs.mkdirSync('api',{recursive:true});
fs.writeFileSync(path,JSON.stringify(updated));
console.log('Updated',day,current.items.map(x=>x.kind).join(', '));
