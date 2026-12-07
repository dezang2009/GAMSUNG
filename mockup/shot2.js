const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2});
await p.goto('file:///home/user/GAMSUNG/mockup/ui.html');await p.screenshot({path:'/home/user/GAMSUNG/mockup/ui.png'});await b.close()})()
