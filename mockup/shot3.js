const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2});
await p.goto('file:///home/user/GAMSUNG/mockup/ui2.html');await p.waitForTimeout(500);await p.screenshot({path:'/home/user/GAMSUNG/mockup/ui2.png'});await b.close()})()
