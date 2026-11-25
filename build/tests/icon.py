import asyncio
from playwright.async_api import async_playwright
CASES=[("blob",.5,.5,"texture:.9,porosity:.5,regularity:.2"),("burst",.8,.7,""),("gem",.4,.5,"texture:.3"),("ribbed",.6,.6,"texture:.6,porosity:.3")]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg=await b.new_page(viewport={'width':1200,'height':900});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('file:///home/claude/src/task-matter-v17.html?qa');await pg.wait_for_timeout(1200)
        for prim,a,bb,ax in CASES:
            for ic in [0,.5,1]:
                axs=f"TaskMatter.setAxes({{angularity:.18,regularity:.35,entanglement:0,porosity:0,texture:.08{(","+ax) if ax else ""}}});"
                t=await pg.evaluate(f"(async()=>{{{axs}const t0=performance.now();TaskMatter.setGeo({{prim:'{prim}',pa:{a},pb:{bb},icon:{ic},facet:{'.4' if prim=='gem' else '0'}}});TaskMatter.setAppearance({{material:'plastic',background:'white',color:'#86b3a0',shadow:false,core:'none'}});await new Promise(r=>setTimeout(r,50));return Math.round(performance.now()-t0)}})()")
                await pg.wait_for_timeout(2200)
                open(f'/tmp/ic_{prim}_{ic}.png','wb').write(await pg.locator('#matter').screenshot())
        print('icon state',await pg.evaluate("TaskMatter.getState().geo.icon"),'slider exists',await pg.evaluate("!!document.getElementById('geo-icon')"))
        print('errors',errs);await b.close()
asyncio.run(main())
