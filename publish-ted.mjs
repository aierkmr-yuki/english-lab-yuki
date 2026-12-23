import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import {loadReadings,checkReading} from './ted-reading.mjs';
const archivePath='api/ted-releases.json';
export function releaseTed(archive, candidates, today, readings=loadReadings(), links=JSON.parse(fs.readFileSync('ted-reading-links.json','utf8'))) {
 if (archive.some(entry=>entry.date===today)) return {archive,status:'already released'};
 const used=new Set(archive.map(entry=>entry.id));
 const ready=candidates.filter(a=>!used.has(a.id)&&a.seconds>=180&&a.seconds<=600&&readings[a.id]&&links.some(link=>link.id===a.id&&link.url===a.url&&link.media==='video'&&link.transcript===a.url+'?language=en&view=transcript'));
 const lesson=ready[0];
 if(!lesson)return {archive,status:'editorial queue exhausted'};
 checkReading(lesson,readings[lesson.id]);
 for(const field of ['url','en','zh','speaker','published','question','answer','grammar','speaking']){
  if(typeof lesson[field]!=='string'||!lesson[field].trim())throw Error('Incomplete TED lesson '+lesson.id+' / '+field);
 }
 if(!lesson.url.startsWith('https://www.ted.com/talks/')||lesson.expressions?.length!==6)throw Error('Invalid source or expressions '+lesson.id);
 return {archive:[...archive,{id:lesson.id,date:today}], status:'published '+lesson.id};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
 const archive=read(archivePath);
 const candidates=read('ted-short.json');
 const today=new Date(Date.now()+28800000).toISOString().slice(0,10);
 const result=releaseTed(archive,candidates,today);
 if(result.archive!==archive){
  const temp=archivePath+'.tmp';
  fs.writeFileSync(temp,JSON.stringify(result.archive,null,2)+'\n');
  fs.renameSync(temp,archivePath);
 }
 console.log('TED editorial release:',result.status);
}
