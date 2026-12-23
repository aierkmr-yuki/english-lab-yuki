const {chromium}=require('playwright');
const path=require('node:path');
(async()=>{const b=await chromium.launch({channel:'chrome',headless:true});try{
 const p=await b.newPage({viewport:{width:390,height:844}}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.goto('file:///'+path.resolve('index.html').replaceAll('\\','/'));
 await p.click('#readTab');await p.click('[data-x="genre"][data-v="ted"]');
 await p.selectOption('#tedLevelFilter','B1');
 const items=await p.locator('.readingList .story').count();
 for(const el of await p.locator('.readingList .story .cap').allTextContents())if(el!=='B1')throw Error('wrong level '+el);
 await p.selectOption('#tedStatusFilter','finished');
 if(await p.locator('.readingList .story').count())throw Error('unexpected completed content');
 if(errors.length)throw Error(errors.join('; '));
 console.log('TED B1 count',items,'filter passed');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
