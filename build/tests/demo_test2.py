import asyncio,json,base64
from playwright.async_api import async_playwright
kit=json.load(open('/tmp/stub/kit.json'))
mine={'v':1,'live':True,'kinds':{'weekly':kit['kinds']['classes'],'chores':kit['kinds']['chores']}}
async def run(p,signed):
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    ctx=await b.new_context(viewport={'width':1280,'height':900});errs=[];calls=[]
    html=open('/tmp/demo3/index.html').read()
    await ctx.route('https://task-matter-demo.vercel.app/**',lambda r:r.fulfill(status=200,content_type='text/html',body=html))
    await ctx.route('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js',lambda r:r.fulfill(status=200,content_type='application/javascript',body=open('/tmp/stub/three.js').read()))
    await ctx.route('**/RoomEnvironment.js',lambda r:r.fulfill(status=200,content_type='application/javascript',body=open('/tmp/stub/room.js').read()))
    await ctx.route('**/RoundedBoxGeometry.js',lambda r:r.fulfill(status=200,content_type='application/javascript',body=open('/tmp/stub/rbox.js').read()))
    await ctx.route('https://fonts.googleapis.com/**',lambda r:r.fulfill(status=200,body=''))
    await ctx.route('https://task-matter-psi.vercel.app/planner-kit.js',lambda r:r.fulfill(status=200,content_type='application/javascript',body=open('/home/claude/task-matter/task-matter-deploy/planner-kit.js').read()))
    cors={'Access-Control-Allow-Origin':'https://task-matter-demo.vercel.app','Access-Control-Allow-Headers':'Authorization'}
    pk='pk_test_'+base64.b64encode(b'fake.clerk.test$').decode()
    async def api(r):
        u=r.request.url;calls.append(u.split('vercel.app')[1]+(' auth' if r.request.headers.get('authorization') else ''))
        if r.request.method=='OPTIONS':return await r.fulfill(status=204,headers={**cors,'Access-Control-Allow-Methods':'GET'})
        if '/api/config' in u:return await r.fulfill(status=200,content_type='application/json',headers=cors,body=json.dumps({'auth':True,'db':True,'clerkPublishableKey':pk}))
        if 'me=1' in u:return await r.fulfill(status=200,content_type='application/json',headers=cors,body=json.dumps(mine))
        return await r.fulfill(status=200,content_type='application/json',headers=cors,body=json.dumps(kit))
    await ctx.route('https://task-matter-psi.vercel.app/api/**',api)
    await ctx.route('https://fake.clerk.test/npm/@clerk/ui@1/**',lambda r:r.fulfill(status=200,content_type='application/javascript',body=open('/tmp/stub/fakeui.js').read()))
    await ctx.route('https://fake.clerk.test/npm/@clerk/clerk-js@6/**',lambda r:r.fulfill(status=200,content_type='application/javascript',body=(f"window.__FAKE_USER={{id:'u1'}};" if signed else '')+open('/tmp/stub/fakeclerk.js').read()))
    pg=await ctx.new_page();pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:m.type=='error' and errs.append(m.text))
    await pg.goto('https://task-matter-demo.vercel.app/'+('' if signed else '?kit=AbCdEfGhIjKl')+'#demo');await pg.wait_for_timeout(1500)
    await pg.evaluate("document.querySelectorAll('#steps li')[9].click()");await pg.wait_for_timeout(800)
    st=await pg.evaluate("JSON.stringify(window.TMKit&&TMKit.state)")
    print('signed' if signed else 'anon','| state',st,'| chip:',await pg.evaluate("document.getElementById('tm-acct')?.innerText"),'| kit imgs',await pg.evaluate("document.querySelectorAll('img.kit').length"))
    print('  note:',(await pg.evaluate("document.getElementById('tm-kitnote')?.innerText||''"))[:70],'| calls',calls,'| errors',errs)
    await pg.screenshot(path=f"/tmp/demo3_{'signed' if signed else 'anon'}.png")
    if not signed:
        await pg.click('#tm-acct button');print('  sign-in opened',await pg.evaluate('window.__opened'))
    await b.close()
async def main():
    async with async_playwright() as p:
        await run(p,False);await run(p,True)
asyncio.run(main())
