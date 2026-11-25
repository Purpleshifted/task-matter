import asyncio, json, base64, io
from playwright.async_api import async_playwright
from PIL import Image
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        ctx=await b.new_context(viewport={'width':1440,'height':1000});pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        posted={}
        async def kit(route):
            posted['body']=route.request.post_data;await route.fulfill(status=200,content_type='application/json',body='{"id":"AbCdEfGhIjKl"}')
        await ctx.route('**/api/kit',kit)
        await ctx.route('https://task-matter-demo.vercel.app/**',lambda r:r.fulfill(status=200,content_type='text/html',body='<p>demo</p>'))
        await pg.goto('file:///home/claude/src/task-matter-v15.html?qa');await pg.wait_for_timeout(1500)
        E=pg.evaluate
        for t,setup in [('빨래 개기',"TaskMatter.setGeo({prim:'box'});TaskMatter.setAppearance({material:'plastic',color:'#3fae8f'})"),('교수님 메일 답장',"TaskMatter.setGeo({prim:'pebble'})"),('논문 3장 초안',"TaskMatter.setGeo({prim:'knot'});TaskMatter.setAppearance({material:'pearl',color:'#f4f0ea'})")]:
            await pg.fill('#task-name',t);await E(setup);await pg.wait_for_timeout(700)
            await pg.click('#final-save');await pg.wait_for_timeout(300)
            print(t,'-> kind chip:',await E("document.querySelector('#save-kinds [aria-checked=true]').textContent"))
            if t=='교수님 메일 답장': await pg.click('#save-kinds [data-kind=classes]')
            await pg.click('#save-confirm');await pg.wait_for_timeout(400)
        print('records kinds',await E("JSON.stringify(TaskMatter.records().map(r=>[r.task,r.kind]))"))
        await pg.screenshot(path='/tmp/kit-save.png')
        async with ctx.expect_page() as pop:
            await pg.click('#records-demo')
        newp=await pop.value;await pg.wait_for_timeout(6000)
        print('popup url',newp.url,'| toast',await E("document.getElementById('toast').textContent"))
        body=json.loads(posted['body']);
        for k,l in body['kinds'].items():
            for r in l:
                mime=r['thumb'][5:r['thumb'].index(';')];raw=base64.b64decode(r['thumb'].split(',')[1]);im=Image.open(io.BytesIO(raw)).convert('RGBA')
                a=im.getchannel('A');corner=a.getpixel((2,2));centre=a.getpixel((im.width//2,im.height//2))
                print(k,r['task'],mime,len(r['thumb']),'corner α',corner,'centre α',centre,'opaque%',round(sum(1 for v in a.getdata() if v>200)/(im.width*im.height)*100))
                im.save(f"/tmp/kit_{k}.png")
        await pg.locator('#records').scroll_into_view_if_needed();await pg.locator('#records').screenshot(path='/tmp/kit-records.png')
        print('errors',errs);await b.close()
asyncio.run(main())
