const {chromium}=require('playwright');
const path=require('node:path');
(async()=>{const b=await chromium.launch({channel:'chrome',headless:true});try{
 const p=await b.newPage({viewport:{width:390,height:844}}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.goto(process.env.BEYOND_PREVIEW || 'file:///'+path.resolve('index.html').replaceAll('\\','/'));
 const corpus=await p.evaluate(()=>({books:books.map(b=>({count:b.rows.length,unique:new Set(b.rows.map(r=>key(r[0]))).size})),ted:curatedTed.length}));
 if(corpus.ted<30||corpus.books.length!==16||corpus.books.some(b=>b.count<100||b.count>350||b.count!==b.unique))throw Error(JSON.stringify(corpus));
 const quality=await p.evaluate(()=>({
  missing:books.flatMap(b=>b.rows.filter(r=>!r[1]).map(r=>r[0])),
  authored:Object.keys(sceneExamples).length,
  engineering:books.slice(8,12).reduce((n,b)=>n+b.rows.length,0),
  thin:curatedTed.filter(a=>tedGuideVocabulary(a).length<8||!a.question||!a.answer).map(a=>a.id),
  short:curatedTed.filter(shortTed).length
 }));
 if(quality.missing.length||quality.thin.length)throw Error(JSON.stringify(quality));
 console.log('Content coverage',quality);
 console.log('Book totals',corpus.books.map(x=>x.count).join(', '),'TED guides',corpus.ted);
 await p.click('#shelfTab');
 await p.click('.volume[data-v="0"]');
 if(await p.locator('#wordlist button').count()!==10)throw Error('expected ten entries per group');
 await p.click('#wordlist [data-v="9"]');
 await p.click('#booknext [data-v="10"]');
 if(!(await p.locator('#outline h3').textContent()).includes('第 2 组'))throw Error('could not enter next group');
 await p.evaluate(()=>{window.testUtterances=[];speak=(text,rate,count)=>window.testUtterances.push({text,rate,count});});
 await p.locator('#card button[aria-label="慢速朗读例句"]').first().click();
 if(await p.evaluate(()=>window.testUtterances.at(-1)?.rate)!==0.75)throw Error('slow example playback not routed');
 for(const id of [0,4,8,12]){
  const details=await p.evaluate(id=>({count:books[id].rows.length,unique:new Set(books[id].rows.map(r=>key(r[0]))).size,missing:books[id].rows.filter(r=>!dict.has(key(r[0]))).map(r=>r[0])}),id);
  if(details.count<=10||details.count!==details.unique||details.missing.length)throw Error('Invalid book '+id+' '+JSON.stringify(details));
 }
 await p.click('#readTab');await p.click('[data-x="genre"][data-v="ted"]');
 await p.selectOption('#tedLevelFilter','A1');
 const items=await p.locator('.readingList .story').count();
 for(const el of await p.locator('.readingList .story .cap').allTextContents())if(el!=='A1')throw Error('wrong level '+el);
 await p.selectOption('#tedStatusFilter','finished');
 if(await p.locator('.readingList .story').count())throw Error('unexpected completed content');
 await p.selectOption('#tedStatusFilter','new');
 await p.selectOption('#tedTopicFilter','团队管理');
 await p.locator('.readingList [data-v="60001"]').click();
 const links=await p.locator('.tedSources a').evaluateAll(elements=>elements.map(a=>[a.href,a.target]));
 if(JSON.stringify(links)!==JSON.stringify([
  ['https://www.ted.com/talks/derek_sivers_how_to_start_a_movement','_blank'],
  ['https://www.ted.com/talks/derek_sivers_how_to_start_a_movement?language=en&view=transcript','_blank']
 ]))throw Error('wrong official links '+JSON.stringify(links));
 if(await p.locator('.paragraphStart').count()<2||await p.locator('.tedFocus').count()===0)throw Error('missing reading layout');
 await p.locator('[data-x="chinese"]').click();
 if(await p.locator('.lines .sub').count())throw Error('translations still visible');
 await p.locator('[data-x="chinese"]').click();
 if(await p.locator('.lines .sub').count()!==await p.locator('.lines .passage').count())throw Error('translation alignment');
 await p.locator('[data-x="slow"][data-v="0.75"]').click();
 await p.locator('[data-x="echo"]').click();
 const replay=await p.evaluate(()=>window.testUtterances.at(-1));
 if(replay.rate!==0.75||replay.count!==2)throw Error('slow TED replay not routed');
 for(const title of ['核心词汇','实用表达','语法拆解','阅读与口语'])if(!(await p.locator('#read').textContent()).includes(title))throw Error('missing '+title);
 const word=await p.locator('[data-x="saveTedWord"]').first().getAttribute('data-v');
 await p.locator('[data-x="saveTedWord"]').first().click();
 if(!await p.evaluate(w=>records.has(w),word))throw Error('TED word not saved');
 await p.locator('#line7').evaluate(line=>line.scrollIntoView({block:'start'}));
 await p.waitForFunction(()=>P.tedScroll[60001]>=6&&P.tedScroll[60001]<=7,undefined,{timeout:6000});
 await p.reload();
 await p.waitForFunction(()=>P.tedScroll[60001]>=6&&P.tedScroll[60001]<=7,undefined,{timeout:6000});
 await p.click('#readTab');
 await p.getByRole('button',{name:'继续精读',exact:true}).click();
 await p.waitForFunction(()=>{const rect=document.getElementById('line7')?.getBoundingClientRect();return rect&&rect.bottom>0&&rect.top<innerHeight},undefined,{timeout:6000});
 await p.click('[data-x="finishRead"]');
 await p.selectOption('#tedStatusFilter','finished');
 if(await p.locator('.readingList [data-v="60001"]').count()!==1)throw Error('completion not retained');
 if(errors.length)throw Error(errors.join('; '));
 console.log('TED A1 count',items,'filter, official links, paragraph breaks and translations passed');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
