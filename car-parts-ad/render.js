const {chromium}=require('playwright');const {spawn}=require('child_process');const fs=require('fs');
(async()=>{
 const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1920,height:1080}});
 pg.on('pageerror',e=>console.log('ERR',e.message));
 await pg.goto('file://'+__dirname+'/index.html');await pg.waitForFunction('window.READY');
 const total=await pg.evaluate('TOTAL');fs.writeFileSync('starts.json',JSON.stringify(await pg.evaluate('SCENE_STARTS')));
 const fps=30,n=Math.round(total*fps);
 const ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate',''+fps,'-i','-','-c:v','libx264','-preset','medium','-crf','18','-pix_fmt','yuv420p','silent.mp4'],{stdio:['pipe','inherit','inherit']});
 for(let i=0;i<n;i++){await pg.evaluate(t=>render(t),i/fps);const buf=await pg.screenshot({type:'jpeg',quality:94});if(!ff.stdin.write(buf))await new Promise(r=>ff.stdin.once('drain',r));if(i%150==0)console.log(i,'/',n);}
 ff.stdin.end();await new Promise(r=>ff.on('close',r));await b.close();console.log('done',n);
})();
