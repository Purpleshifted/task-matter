import asyncio
from playwright.async_api import async_playwright
async def shot(pg,f,see,bg):
    await pg.goto(f'file:///home/claude/src/{f}?qa');await pg.wait_for_timeout(1200)
    await pg.evaluate(f"TaskMatter.setGeo({{prim:'pebble'}});TaskMatter.setAppearance({{material:'plastic',pattern:'gradient',color:'#4f8dff',color2:'#b08cff',core:'glow',background:'{bg}',see:{see}}})");await pg.wait_for_timeout(1500)
    return await pg.locator('#matter').screenshot()
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg=await b.new_page(viewport={'width':1200,'height':900});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        imgs=[]
        for f in ['task-matter-v15.html','task-matter-v16.html']:
            for see,bg in [(0,'dark'),(.8,'dark'),(.8,'light')]:
                open(f'/tmp/see_{f[12:15]}_{see}_{bg}.png','wb').write(await shot(pg,f,see,bg))
        print('errors',errs);await b.close()
asyncio.run(main())
