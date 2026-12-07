const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:900,height:400},deviceScaleFactor:2});
await p.goto('file:///home/user/GAMSUNG/mockup/chars.html');await p.screenshot({path:'/home/user/GAMSUNG/mockup/chars.png'});await b.close()})()
