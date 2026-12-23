import fs from 'node:fs';
export const ranges={A1:[150,250],A2:[250,400],B1:[400,600],B2:[600,800]};
export const wordCount=text=>(text.match(/[A-Za-z]+(?:['’-][A-Za-z]+)*|\d+(?:[,.]\d+)*/g)||[]).length;
export function loadReadings(file='ted-readings.txt'){
 const result={};
 let id='',para;
 for(const raw of fs.readFileSync(file,'utf8').split(/\r?\n/)){
  const line=raw.trim();
  if(!line||line.startsWith('#'))continue;
  if(line.startsWith('@')){
   const [slug,level]=line.slice(1).split('|');
   if(!/^[a-z0-9_]+$/.test(slug)||Object.hasOwn(result,slug))throw Error('Duplicate or invalid TED ID: '+slug);
   result[slug]={level,paragraphs:[[]]};id=slug;para=result[id].paragraphs[0];
  }else if(line==='---'){
   para=[];result[id].paragraphs.push(para);
  }else{
   const pair=line.split('|');
   if(pair.length!==2)throw Error(id+' needs one sentence pair per line: '+line);
   para.push(pair);
  }
 }
 return result;
}
export function checkReading(lesson,reading){
 const label=lesson.id;
 const bounds=ranges[reading?.level];
 if(!bounds)throw Error(label+' has no supported reading level');
 if(lesson.url!=='https://www.ted.com/talks/'+label||!lesson.seconds||!lesson.published||!lesson.speaker)throw Error(label+' lacks verified TED metadata');
 if(!Array.isArray(reading.paragraphs)||reading.paragraphs.length<3)throw Error(label+' needs paragraphs');
 const rows=reading.paragraphs.flat();
 if(rows.length<8||reading.paragraphs.some(p=>!p.length))throw Error(label+' needs aligned sentences');
 const english=new Set();
 const chinese=new Set();
 for(const [en,zh] of rows){
  if(wordCount(en)<5||!/[.!?]["']?$/.test(en)||!/[\u3400-\u9fff]/.test(zh)||!/[。！？]$/.test(zh))throw Error(label+' needs complete bilingual sentences: '+en);
  if(english.has(en.toLowerCase())||chinese.has(zh))throw Error(label+' repeats a sentence');
  english.add(en.toLowerCase());chinese.add(zh);
 }
 const words=wordCount([...english].join(' '));
 if(words<bounds[0]||words>bounds[1])throw Error(label+' has '+words+' words; expected '+bounds.join('–'));
 return {words,minutes:Math.max(1,Math.ceil(words/100)),transcript:lesson.url+'?view=transcript'};
}
