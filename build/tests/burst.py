import asyncio,sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg=await b.new_page(viewport={'width':1200,'height':900});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        for f,tag in [('task-matter-v15.html','old'),('task-matter-v16.html','new')]:
            await pg.goto(f'file:///home/claude/src/{f}?qa');await pg.wait_for_timeout(1200)
            for a,bb in [(.3,.4),(.8,.7)]:
                await pg.evaluate(f"TaskMatter.setQuality&&TaskMatter.setQuality(96);TaskMatter.setGeo({{prim:'burst',pa:{a},pb:{bb}}});TaskMatter.setAppearance({{material:'plastic',background:'white',color:'#e9a23b',shadow:false,core:'none'}})");await pg.wait_for_timeout(2500)
                open(f'/tmp/burst_{tag}_{a}.png','wb').write(await pg.locator('#matter').screenshot())
        print('errors',errs);await b.close()
asyncio.run(main())
