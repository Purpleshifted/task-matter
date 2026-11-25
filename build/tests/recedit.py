import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg=await b.new_page(viewport={'width':1440,'height':1000});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('file:///home/claude/src/task-matter-v17.html?qa');await pg.wait_for_timeout(1200)
        await pg.fill('#task-name','세탁기 필터 청소');await pg.evaluate("TaskMatter.setAxes({angularity:.3,regularity:.2,entanglement:0,porosity:.5,texture:.8});TaskMatter.setGeo({prim:'cluster'})");await pg.wait_for_timeout(800)
        await pg.click('#final-save');await pg.wait_for_timeout(300);await pg.click('#save-confirm');await pg.wait_for_timeout(1500)
        await pg.evaluate("TaskMatter.setGeo({prim:'box'})");await pg.wait_for_timeout(500)
        await pg.click('.record .rec-open');await pg.wait_for_timeout(1200)
        print('rec before',await pg.evaluate('JSON.stringify(TaskMatter.records())'));print('panel visible',await pg.evaluate("!document.getElementById('rec-edit').hidden"),'| name',await pg.evaluate("document.getElementById('rec-edit-name').textContent"),'| prim',await pg.evaluate("TaskMatter.getState().geo.prim"))
        await pg.evaluate("const r=document.getElementById('rec-icon');r.value=80;r.dispatchEvent(new Event('input'))");await pg.wait_for_timeout(1500)
        print('icon',await pg.evaluate("TaskMatter.getState().geo.icon"),'| geo slider shows',await pg.evaluate("document.getElementById('geo-icon')?.value"))
        old=await pg.evaluate("TaskMatter.records()[0]&&JSON.stringify(TaskMatter.records()[0]).length")
        await pg.click('#rec-edit-apply');await pg.wait_for_timeout(2500)
        print('toast',await pg.evaluate("document.getElementById('toast').textContent"))
        print("record",await pg.evaluate("JSON.stringify(TaskMatter.records())"))
        await pg.screenshot(path='/tmp/recedit.png')
        print('errors',errs);await b.close()
asyncio.run(main())
