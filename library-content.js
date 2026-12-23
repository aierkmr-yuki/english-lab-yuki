const [themeScenes, extraDefinitions] = __THEME_DATA__;
const tedGuides = __TED_DATA__;
const tedExpressions = __EXPRESSIONS__;
const tedGrammar = __GRAMMAR__;
function extendBooks() {
 for (const [word, definition] of Object.entries(extraDefinitions)) {
  if (!dict.has(word)) dict.set(word, definition);
 }
 for (const [id, book] of books.entries()) {
  const used = new Set(book.rows.map(row => key(row[0])));
  book.scenes = [{title:book.title,start:0,end:10}];
  if (book.rows.length > 10) book.scenes.push({title:book.extraScene,start:10,end:book.rows.length});
  for (const [title, candidates] of themeScenes[id]) {
   const start = book.rows.length;
   for (const word of candidates) {
    const k=key(word), d=dict.get(k);
    if (used.has(k)||!d?.defs?.[0]?.[1]) continue;
    if (!(d.ipa||phones[k])) continue;
    used.add(k);
    const [en='',cn='']=d.ex||[];
    book.rows.push([word,en,cn]);
   }
   if (book.rows.length>start) book.scenes.push({title,start,end:book.rows.length});
  }
 }
}
let tedTopicFilter='all';
const curatedTed = tedGuides.map((a,i)=>{
 const originalSentences=a.en.match(/[^.!?]+[.!?]+|[^.!?]+$/g)||[a.en];
 const translations=a.zh.match(/[^。！？]+[。！？]+|[^。！？]+$/g)||[a.zh];
 const lines=originalSentences.map((s,j)=>[s.trim(),translations[j]||'']);
 const m=Math.floor(a.seconds/60), s=String(a.seconds%60).padStart(2,'0');
 return {...a, kind:'ted', lines, by:a.speaker+' · '+a.published+' · '+m+':'+s, index:60000+i, guide:true, expressions:tedExpressions[i], grammar:tedGrammar[i]};
});
function tedGuideInfo(a) {
 const phrases=a.expressions.filter((_,i)=>i%2===0);
 const match=Array.from(new Set(list(a.en+' '+phrases.join(' ')+' '+a.speaking).map(key))).filter(w=>w.length>=4&&dict.get(w)?.defs?.[0]?.[1]).slice(0,12);
 const vocabulary=match.map(w=>{
  const definition=dict.get(w);
  const cn=definition.defs[0][0];
  const exampleLine=a.lines.find(([line])=>list(line).map(key).includes(w))||definition.ex;
  return '<div class="entry between"><div class="break"><strong>'+words(w)+'</strong> <small>'+esc(phones[w]?'/'+phones[w].split('|')[0]+'/':definition.ipa||'')+'</small><p>'+esc(cn)+'</p><small>'+esc(exampleLine?.[0]||'')+'</small></div>'+sound(w)+'</div>';
 }).join('');
 const expressions=phrases.map((phrase,i)=>useRow(phrase,a.expressions[i*2+1])).join('');
 return '<div class="rule"><h3>核心词汇</h3>'+vocabulary+'</div>'+
 '<div class="rule"><h3>实用表达</h3>'+expressions+'</div>'+
 '<div class="rule"><h3>语法拆解</h3><p>'+esc(a.grammar)+'</p></div>'+
 '<div class="rule"><h3>阅读与口语</h3><p>用英文概括材料中的问题和应对办法。先回想，再看下面的参考要点。</p><details><summary>查看参考要点</summary><p>'+esc(a.zh)+'</p></details><p style="margin-top:12px" lang="en">'+esc(a.speaking)+'</p>'+sound(a.speaking)+'</div>';
}
function tedTopics() {
 return '<label>主题 <select id="tedTopicFilter"><option value="all">全部</option>'+[...new Set(curatedTed.map(a=>a.topic))].map(t=>'<option'+(tedTopicFilter===t?' selected':'')+'>'+esc(t)+'</option>').join('')+'</select></label>';
}
function recommendedTed() {
 const completed=curatedTed.filter(a=>P.finish[a.index]).length;
 const level=completed>=24?'C1':completed>=8?'B2':'B1';
 return curatedTed.find(a=>a.level===level&&!P.finish[a.index]&&tedMatches(a,a.index))||
 curatedTed.find(a=>!P.finish[a.index]&&tedMatches(a,a.index));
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
