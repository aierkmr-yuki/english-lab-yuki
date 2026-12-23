import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import fs from 'node:fs';
import {loadReadings} from './ted-reading.mjs';
const exec=promisify(execFile);
const requests=process.argv.slice(2);
const ids=requests.length?requests:Object.keys(loadReadings());
const proofs=[];
for(let i=0;i<ids.length;i+=4){
 const rows=await Promise.all(ids.slice(i,i+4).map(async id=>{
  const url='https://www.ted.com/talks/'+id;
  const transcript=url+'?language=en&view=transcript';
  const {stdout}=await exec(process.platform==='win32'?'curl.exe':'curl',['-LfSs','--retry','2','--retry-all-errors','--max-time','18','-w','\n%{url_effective}',transcript],{maxBuffer:10000000});
  const last=stdout.lastIndexOf('\n');
  const effective=new URL(stdout.slice(last+1));
  if(effective.hostname!=='www.ted.com'||effective.pathname!=='/talks/'+id)throw Error('Wrong TED destination: '+effective.href);
  const html=stdout.slice(0,last);
  const canonical=html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
  if(canonical!==url)throw Error('Wrong TED video canonical address: '+(canonical||id));
  const extract=html.match(/"transcript":("(?:\\.|[^"\\])*")/);
  if(!extract||JSON.parse(extract[1]).length<160||!/property="og:video:duration" content="\d+"/.test(html))throw Error('Official video or English transcript missing: '+id);
  if(process.env.TED_READ_FACTS==='1'){
   const lines=JSON.parse(extract[1]).split(/\n+/).filter(Boolean);
   console.log(id, lines.filter(s=>s.length>80).slice(0,24).join('\n').slice(0,9500));
  }
  return {id,url,transcript,media:'video'};
 }));
 proofs.push(...rows);
}
if(!requests.length)fs.writeFileSync('ted-reading-links.json',JSON.stringify(proofs,null,2)+'\n');
console.log('Verified TED video and English transcript:',proofs.length);
