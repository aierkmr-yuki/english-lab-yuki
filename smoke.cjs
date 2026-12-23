const {chromium}=require('playwright');
const path=require('node:path');
(async()=>{const b=await chromium.launch({channel:'chrome',headless:true});try{
 const p=await b.newPage({viewport:{width:390,height:844}}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.goto('file:///'+path.resolve('index.html').replaceAll('\\','/'));
 const corpus=await p.evaluate(()=>({books:books.map(b=>({count:b.rows.length,unique:new Set(b.rows.map(r=>key(r[0]))).size})),ted:curatedTed.length}));
 if(corpus.ted<30||corpus.books.length!==16||corpus.books.some(b=>b.count<100||b.count>350||b.count!==b.unique))throw Error(JSON.stringify(corpus));
 console.log('Book totals',corpus.books.map(x=>x.count).join(', '),'TED guides',corpus.ted);
 await p.click('.volume[data-v="0"]');
 if(await p.locator('#wordlist button').count()!==10)throw Error('expected ten entries per group');
 await p.click('#wordlist [data-v="9"]');
 await p.click('#booknext [data-v="10"]');
 if(!(await p.locator('#outline h3').textContent()).includes('第 2 组'))throw Error('could not enter next group');
 for(const id of [0,4,8,12]){
  const details=await p.evaluate(id=>({count:books[id].rows.length,unique:new Set(books[id].rows.map(r=>key(r[0]))).size,missing:books[id].rows.filter(r=>!dict.has(key(r[0]))).map(r=>r[0])}),id);
  if(details.count<=10||details.count!==details.unique||details.missing.length)throw Error('Invalid book '+id+' '+JSON.stringify(details));
 }
 await p.click('#readTab');await p.click('[data-x="genre"][data-v="ted"]');
 await p.selectOption('#tedLevelFilter','B1');
 const items=await p.locator('.readingList .story').count();
 for(const el of await p.locator('.readingList .story .cap').allTextContents())if(el!=='B1')throw Error('wrong level '+el);
 await p.selectOption('#tedStatusFilter','finished');
 if(await p.locator('.readingList .story').count())throw Error('unexpected completed content');
 await p.selectOption('#tedStatusFilter','new');
 await p.selectOption('#tedTopicFilter','团队管理');
 await p.locator('.readingList [data-v="60001"]').click();
 if(await p.locator('a[href*="view=transcript"]').count()!==1)throw Error('no transcript link');
 for(const title of ['核心词汇','实用表达','语法拆解','阅读与口语'])if(!(await p.locator('#read').textContent()).includes(title))throw Error('missing '+title);
 await p.click('[data-x="finishRead"]');
 await p.selectOption('#tedStatusFilter','finished');
 if(await p.locator('.readingList [data-v="60001"]').count()!==1)throw Error('completion not retained');
 if(errors.length)throw Error(errors.join('; '));
 console.log('TED B1 count',items,'filter passed');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
