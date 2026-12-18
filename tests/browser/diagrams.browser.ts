import assert from "node:assert/strict";
import {test} from "node:test";
import {readFile} from "node:fs/promises";
import {chromium} from "playwright-core";
import manifest from "../../docs/diagramas/manifesto.json" with {type:"json"};
test("all authored vector diagrams decode in Chromium at desktop and mobile with accessible titles",async()=>{
 const browser=await chromium.launch({executablePath:process.env.ATLAS_BROWSER_EXECUTABLE||undefined,args:["--no-sandbox"]});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  for(const m of manifest){
   const svg=await readFile(new URL("../../docs/diagramas/"+m.file,import.meta.url),"utf8");
   for(const width of [1440,320]){
    await page.setViewportSize({width,height:500});
    await page.setContent('<body style="margin:0"><main style="max-width:800px;margin:auto">'+svg+'</main><style>svg{display:block;width:100%;height:auto}</style></body>');
    const label=page.getByRole("img",{name:m.title,exact:true});
    assert.ok(await label.isVisible());
    const stats=await label.evaluate(e=>({width:e.getBoundingClientRect().width,scroll:document.documentElement.scrollWidth,viewport:innerWidth,curve:e.querySelector("polyline")?.getAttribute("points")?.length??0}));
    assert.ok(stats.width<=width&&stats.scroll<=stats.viewport&&stats.curve>10);
   }
  }
  console.log(JSON.stringify({event:"authored_diagrams_rendered",count:manifest.length,viewports:[1440,320]}));
 }finally{await browser.close();}
});
