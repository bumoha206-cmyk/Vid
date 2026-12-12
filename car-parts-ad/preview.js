const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1920,height:1080}});
 pg.on('console',m=>console.log('console:',m.text()));pg.on('pageerror',e=>console.log('ERR',e.message));
 await pg.goto('file://'+__dirname+'/index.html');await pg.waitForFunction('window.READY');
 const total=await pg.evaluate('TOTAL');console.log('total',total);
 const times=process.argv.slice(2).map(Number);
 for(const t of times){await pg.evaluate(t=>render(t),t);await pg.screenshot({path:`prev/f_${t.toFixed(2)}.png`});}
 await b.close();
})();
