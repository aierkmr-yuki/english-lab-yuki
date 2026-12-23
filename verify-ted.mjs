import fs from 'node:fs';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
const exec=promisify(execFile);
const basename=process.argv[2]||'ted-guides';
const rows=fs.readFileSync(basename+'.tsv','utf8').trim().split(/\r?\n/).map(x=>x.split('|'));
let cache=[];
try{cache=JSON.parse(fs.readFileSync(basename+'.json','utf8'))}catch{}
async function verify([id,speaker,cn,topic,level,en,zh,speaking,...exercises]){
 const url='https://www.ted.com/talks/'+id;
 try{
  let {seconds,title,published}=cache.find(a=>a.id===id)||{};
  if(!seconds||process.env.REVERIFY==='1'){
   const {stdout}=await exec(process.platform==='win32'?'curl.exe':'curl',['-LfSs','--retry','2','--max-time','20',url+'?view=transcript'],{maxBuffer:8000000});
   seconds=Number(stdout.match(/property="og:video:duration" content="(\d+)"/)?.[1]);
   title=stdout.match(/property="og:title" content="([^"]+)"/)?.[1]?.replace(/&#x27;|&#39;/g,"'").replace(/&amp;/g,'&').replace(/&quot;/g,'"');
   published=stdout.match(/"uploadDate":"(\d{4}-\d{2}-\d{2})/)?.[1];
   if(!title||!published||!seconds||!/"transcript":"[^"]{80}/.test(stdout))throw Error('missing official metadata');
  }
  console.log(id, seconds, published);
  const [p1,z1,p2,z2,p3,z3,grammar,question,answer]=exercises;
  return {id,speaker,cn,topic,level,en,zh,speaking,url,title,published,seconds,...(grammar?{expressions:[p1,z1,p2,z2,p3,z3],grammar,question,answer}:{})};
 }catch(e){console.error(id,e.message.slice(0,130));return null}
}
const results=[];
for(let i=0;i<rows.length;i+=4)results.push(...await Promise.all(rows.slice(i,i+4).map(verify)));
const good=results.filter(Boolean);
fs.writeFileSync(basename+'.json',JSON.stringify(good,null,2)+'\n');
console.log('Verified',good.length,'of',rows.length);
