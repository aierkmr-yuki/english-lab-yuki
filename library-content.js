const [themeScenes, extraDefinitions] = __THEME_DATA__;
const sceneExamples = __SCENE_EXAMPLES__;
const engineeringTerms = __ENGINEERING_TERMS__;
const tedGuides = __TED_DATA__;
const extraTedGuides = __TED_SHORT__;
const tedPractice = __TED_PRACTICE__;
const closeReadings = __CLOSE_READINGS__;
const tedExpressions = __EXPRESSIONS__;
const tedGrammar = __GRAMMAR__;
function extendBooks() {
 for (const [word, definition] of Object.entries(extraDefinitions)) {
  if (!dict.has(word)) dict.set(word, definition);
 }
 for (const [id, book] of books.entries()) {
  if(id===8){
   const advancedSiteWords=new Set(['construction','safety','model','data']);
   for(let i=book.rows.length-1;i>=10;i--)if(advancedSiteWords.has(key(book.rows[i][0])))book.rows.splice(i,1);
  }
  const used = new Set(book.rows.map(row => key(row[0])));
  book.scenes = [{title:book.title,start:0,end:10}];
  if (book.rows.length > 10) book.scenes.push({title:book.extraScene,start:10,end:book.rows.length});
  for (const [title, candidates] of themeScenes[id]) {
   const start = book.rows.length;
   const terms=id===11?candidates.join(' ').replace(/\bsight distance\b/g,'sight_distance').replace(/\bcritical path\b/g,'critical_path').replace(/\bretaining wall\b/g,'retaining_wall').split(' ').map(w=>w.replaceAll('_',' ')):candidates;
   for (const word of terms) {
    if(id===8&&['construction','safety','model','data'].includes(word))continue;
    const k=key(word), d=dict.get(k);
    const engineering=id>=8&&id<12?engineeringTerms[k]:null;
    if (used.has(k)||!engineering&&!d?.defs?.[0]?.[1]) continue;
    if (!(engineering?.[0]||d?.ipa||phones[k])) continue;
    used.add(k);
    const [en='',cn='']=engineering?engineering.slice(4):d?.ex||[];
    book.rows.push([word,en,cn]);
   }
   if (book.rows.length>start) book.scenes.push({title,start,end:book.rows.length});
  }
  for (const row of book.rows) {
   const engineering=id>=8&&id<12?engineeringTerms[key(row[0])]:null;
   if(engineering){
    const [ipa,cn,en,phrase,example,translation]=engineering;
    if(!dict.has(key(row[0])))dict.set(key(row[0]),{ipa:'/'+ipa+'/',defs:[[cn,en]],ex:[example,translation],uses:[phrase,cn]});
    row[1]=example;row[2]=translation;row[8]=phrase;row[9]={ipa:'/'+ipa+'/',defs:[[cn,en]],ex:[example,translation],uses:[]};
    continue;
   }
   const example=sceneExamples[key(row[0])];
   if(!example)continue;
   const [phrase,en,cn]=example;
   if(!row[1]){row[1]=en;row[2]=cn;}
   row[8]=phrase;
  }
 }
}
let tedTopicFilter='all';
const curatedTed = tedGuides.map((a,i)=>{
 const originalSentences=a.en.match(/[^.!?]+[.!?]+|[^.!?]+$/g)||[a.en];
 const translations=a.zh.match(/[^。！？]+[。！？]+|[^。！？]+$/g)||[a.zh];
 const lines=originalSentences.map((s,j)=>[s.trim(),translations[j]||'']);
 const m=Math.floor(a.seconds/60), s=String(a.seconds%60).padStart(2,'0');
 const [paragraph,translation,question,answer]=tedPractice[i];
 lines.push([paragraph,translation]);
 return {...a, kind:'ted', lines, by:a.speaker+' · '+a.published+' · '+m+':'+s, index:60000+i, guide:true, expressions:tedExpressions[i], grammar:tedGrammar[i],question,answer};
}).concat(extraTedGuides.map(a=>{
 const lines=a.en.split(/(?<=[.!?])\s+/).map((sentence,i)=>[sentence,(a.zh.match(/[^。！？]+[。！？]+/g)||[])[i]||'']);
 return {...a,kind:'ted',lines,by:a.speaker+' · '+a.published+' · '+Math.floor(a.seconds/60)+':'+String(a.seconds%60).padStart(2,'0'),guide:true};
}));
for(const a of curatedTed){
 const reading=closeReadings[a.id];
 if(!reading)continue;
 a.fullReading=reading;
 a.level=reading.level;
 a.lines=reading.paragraphs.flat();
 a.paragraphStarts=new Set();
 let offset=0;
 for(const paragraph of reading.paragraphs){a.paragraphStarts.add(offset);offset+=paragraph.length}
}
const shortTed=a=>a.seconds>=180&&a.seconds<=600;
curatedTed.sort((a,b)=>Number(!!b.fullReading)-Number(!!a.fullReading)||(b.date||'').localeCompare(a.date||'')||Number(shortTed(b))-Number(shortTed(a)));
function tedSourceLinks(a) {
 const reading=a.fullReading;
 const url=reading?.url||a.url;
 const transcript=reading?.transcript||url+'?view=transcript';
 return '<div class="row wraprow tedSources">'+
  '<a class="btn primary" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">观看 TED 原版视频</a>'+
  '<a class="btn soft" href="'+esc(transcript)+'" target="_blank" rel="noopener noreferrer">阅读完整英文原文</a></div>';
}
function tedReadingStatus(a,i){
 if(!a.fullReading)return 'pending';
 return P.finish[i]?'finished':P.read[i]!=null?'reading':'new';
}
function articleProgressLabel(a,i){
 if(a.kind==='ted'&&!a.fullReading)return ' · 待扩写';
 const position=a.fullReading?Math.max(P.read[i]||0,P.tedScroll[i]||0):P.read[i];
 const length=a.fullReading?' · '+a.fullReading.words+' 词':' · '+a.lines.length+' 句';
 return length+(P.finish[i]?' · 已读完':P.read[i]!=null?' · 已读到第 '+Math.min(a.lines.length,Number(position)+1)+' 句':'');
}
function closeReadingSentence(text,focus){
 let cursor=0,result='';
 for(const m of text.matchAll(token)){
  result+=esc(text.slice(cursor,m.index));
  const w=m[0],hit=focus.has(key(w));
  result+='<button class="word'+(hit?' tedFocus':'')+'" lang="en" data-word="'+esc(w)+'" data-context="'+esc(text)+'">'+esc(w)+'</button>';
  cursor=m.index+w.length;
 }
 return result+esc(text.slice(cursor));
}
function tedGuideVocabulary(a){
 const phrases=a.expressions.filter((_,i)=>i%2===0);
 const studyText=a.lines.map(line=>line[0]).join(' ');
 const candidates=Array.from(new Set(list([studyText,...phrases,a.speaking,a.question,a.answer].join(' ')).map(key)));
 return candidates.filter(w=>w.length>=4&&dict.get(w)?.defs?.[0]?.[1]&&(dict.get(w)?.ipa||phones[w])&&(list(studyText).map(key).includes(w)||dict.get(w)?.ex?.[0])).slice(0,12);
}
function tedGuideInfo(a) {
 const phrases=a.expressions.filter((_,i)=>i%2===0);
 const match=tedGuideVocabulary(a);
 const vocabulary=match.map(w=>{
  const definition=dict.get(w);
  const cn=definition.defs[0][0];
  const exampleLine=a.lines.find(([line])=>list(line).map(key).includes(w))||definition.ex;
  return '<div class="entry between"><div class="break"><strong>'+words(w)+'</strong> <small>'+esc(phones[w]?'/'+phones[w].split('|')[0]+'/':definition.ipa||'')+'</small><p>'+esc(cn)+'</p><small>'+esc(exampleLine?.[0]||'')+'</small></div>'+sound(w)+btn('saveTedWord',records.has(w)?'已收藏':'收藏','textbtn',w)+'</div>';
 }).join('');
 const expressions=phrases.map((phrase,i)=>useRow(phrase,a.expressions[i*2+1])).join('');
 return '<div class="rule"><h3>核心词汇</h3>'+vocabulary+'</div>'+
 '<div class="rule"><h3>实用表达</h3>'+expressions+'</div>'+
 '<div class="rule"><h3>语法拆解</h3><p>'+esc(a.grammar)+'</p></div>'+
 '<div class="rule"><h3>阅读与口语</h3><p lang="en">'+esc(a.question)+'</p><details><summary>查看参考答案</summary><p lang="en">'+esc(a.answer)+'</p></details><p style="margin-top:12px" lang="en">'+esc(a.speaking)+'</p>'+sound(a.speaking)+'</div>';
}
function tedTopics() {
 return '<label>主题 <select id="tedTopicFilter"><option value="all">全部</option>'+[...new Set(curatedTed.map(a=>a.topic))].map(t=>'<option'+(tedTopicFilter===t?' selected':'')+'>'+esc(t)+'</option>').join('')+'</select></label>';
}
function recommendedTed() {
 const completed=curatedTed.filter(a=>a.fullReading&&P.finish[a.index]).length;
 const level=completed>=24?'C1':completed>=8?'B2':'B1';
 return curatedTed.find(a=>a.fullReading&&a.level===level&&!P.finish[a.index]&&tedMatches(a,a.index))||
 curatedTed.find(a=>a.fullReading&&!P.finish[a.index]&&tedMatches(a,a.index));
}
function bookGroupTitle(book, position){
 const start=Math.floor(position/10)*10;
 const end=Math.min(start+10,book.rows.length);
 const scenes=book.scenes.filter(s=>s.end>start&&s.start<end).map(s=>s.title);
 return '第 '+(start/10+1)+' 组 · '+scenes.join(' / ');
}
function wordProgress(book, index){
 const record=records.get(tierId(openBook,index));
 if(record?.level>=0){
  if(record.due<=day())return '待复习';
  if(record.level>=3)return '已掌握';
  return '学习中';
 }
 return record||index<=(Number(P.pos[openBook])||0)?'学习中':'未学习';
}
