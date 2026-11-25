import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg=await b.new_page(viewport={'width':1200,'height':900});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('file:///home/claude/src/task-matter-v16.html?qa');await pg.wait_for_timeout(1200)
        print('cores',await pg.evaluate("[...document.querySelectorAll('[data-key=core] button, #core-options button')].map(b=>b.textContent.trim())"))
        await pg.evaluate("TaskMatter.setGeo({prim:'ribbed'});TaskMatter.setAppearance({material:'pearl',background:'light',color:'#e07a5f'})")
        for v in [0,50,100]:
            await pg.evaluate(f"const r=document.getElementById('rough');r.value={v};r.dispatchEvent(new Event('input'))");await pg.wait_for_timeout(1200)
            open(f'/tmp/rough_{v}.png','wb').write(await pg.locator('#matter').screenshot())
        print('rough label',await pg.evaluate("document.getElementById('rough-value').textContent"),'state',await pg.evaluate("TaskMatter.getState().appearance.rough"))
        # legacy seed config
        await pg.evaluate("TaskMatter.setAppearance({core:'seed'})");print('seed->',await pg.evaluate("TaskMatter.getState().appearance.core"))
        await pg.evaluate("document.querySelector('#rough').scrollIntoView()");await pg.wait_for_timeout(300)
        await pg.locator('.rough-block').screenshot(path='/tmp/rough_ui.png')
        print('errors',errs);await b.close()
asyncio.run(main())
