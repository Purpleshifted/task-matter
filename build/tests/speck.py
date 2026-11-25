import asyncio
from playwright.async_api import async_playwright
CASES=[("burst",.8,.7,{}),("link",.5,.5,{}),("stack",.6,.5,{}),("coil",.5,.3,{}),("blob",.5,.5,{"texture":.9,"porosity":.6})]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg=await b.new_page(viewport={'width':1200,'height':900});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        for f in ['task-matter-v15.html','task-matter-v16.html']:
            await pg.goto(f'file:///home/claude/src/{f}?qa');await pg.wait_for_timeout(1200)
            for prim,a,bb,ax in CASES:
                axs=('TaskMatter.setAxes({...TaskMatter.getState().axes,'+','.join(f'{k}:{v}' for k,v in ax.items())+'});') if ax else ''
                await pg.evaluate(f"{axs}TaskMatter.setGeo({{prim:'{prim}',pa:{a},pb:{bb}}});TaskMatter.setAppearance({{material:'plastic',background:'white',color:'#7aa6e8',shadow:false,core:'none'}})");await pg.wait_for_timeout(2200)
                tc=await pg.evaluate("(()=>{const r=window.TaskMatter?.renderer;return null})()")
                open(f'/tmp/sp_{f[12:15]}_{prim}.png','wb').write(await pg.locator('#matter').screenshot())
        print('errors',errs);await b.close()
asyncio.run(main())
