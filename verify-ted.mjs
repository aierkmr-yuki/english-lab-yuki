import fs from 'node:fs';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
const exec=promisify(execFile);
const rows=fs.readFileSync('ted-guides.tsv','utf8').trim().split(/\r?\n/).map(x=>x.split('|'));
const results=await Promise.all(rows.map(async ([id,speaker,cn,topic,level,en,zh,speaking])=>{
 const url='https://www.ted.com/talks/'+id;
 try{
  const {stdout}=await exec(process.platform==='win32'?'curl.exe':'curl',['-LfSs','--retry','1','--max-time','20',url+'?view=transcript'],{maxBuffer:8000000});
  const seconds=Number(stdout.match(/property="og:video:duration" content="(\d+)"/)?.[1]);
  const title=stdout.match(/property="og:title" content="([^"]+)"/)?.[1]?.replace(/&#x27;|&#39;/g,"'").replace(/&amp;/g,'&').replace(/&quot;/g,'"');
  const published=stdout.match(/"uploadDate":"(\d{4}-\d{2}-\d{2})/)?.[1];
  if(!title||!published||!seconds||!/"transcript":"[^"]{80}/.test(stdout))throw Error('missing official metadata');
  console.log(id, seconds, published);
  return {id,speaker,cn,topic,level,en,zh,speaking,url,title,published,seconds};
 }catch(e){console.error(id,e.message.slice(0,130));return null}
}));
const good=results.filter(Boolean);
fs.writeFileSync('ted-guides.json',JSON.stringify(good,null,2)+'\n');
console.log('Verified',good.length,'of',rows.length);
