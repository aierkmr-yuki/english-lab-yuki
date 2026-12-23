const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({channel:'chrome'});try{
 const p=await b.newPage();p.on('pageerror',console.error);
 await p.goto('file:///'+process.cwd().replaceAll('\\','/')+'/index.html');
 const report=await p.evaluate(()=>books.map((book,i)=>({i,level:book.level,scenes:book.scenes.map(s=>({name:s.title,items:book.rows.slice(s.start,s.end).map(([w,en,cn])=>({w,en,cn,d:dict.get(key(w))?.defs?.[0]?.[0],uses:dict.get(key(w))?.uses?.length>0}))}))})));
 require('fs').writeFileSync('content-audit.tmp.json',JSON.stringify(report,null,2));
 const engineering=await p.evaluate(()=>{
  const levelsByWord=new Map();
  for(const [level,entries] of Object.entries(oxLevels))for(const [word] of entries){
   const normalized=key(word);
   levelsByWord.set(normalized,[...new Set([...(levelsByWord.get(normalized)||[]),level])]);
  }
  const targets=['辨认实物、标记或现场动作','在具体工序中听懂或使用基础术语','描述工程流程或解释图纸与数据','用于技术校核、交付或跨专业沟通'];
  return books.slice(8,12).flatMap((book,i)=>book.scenes.flatMap(scene=>book.rows.slice(scene.start,scene.end).map(row=>[book.level,scene.title,row[0],(levelsByWord.get(key(row[0]))||[]).join('/')||'无对应词目',targets[i],row[9]?.defs[0][0]||dict.get(key(row[0]))?.defs?.[0]?.[0]||'',row[1]])));
 });
 const csv=rows=>rows.map(row=>row.map(value=>'"'+String(value).replaceAll('"','""')+'"').join(',')).join('\r\n');
 require('fs').writeFileSync('engineering-level-audit.csv','\ufeff'+csv([['课程级别','场景','词条','Oxford 3000 对应级别','场景目标','中文义项','例句'],...engineering])+'\r\n');
 for(const x of report)console.log(x.i, x.scenes.map(s=>s.items.filter(a=>!a.en).map(a=>a.w).join(' ')).filter(Boolean).join(' | '));
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})
