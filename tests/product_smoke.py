"""Run with Playwright and its headless Chromium installed. No remote requests."""
from pathlib import Path
import threading,http.server,functools,os
from playwright.sync_api import sync_playwright
class Server(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a): pass
def preview():
 return http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Server,directory=Path(__file__).resolve().parents[1]))
server=preview()
threading.Thread(target=server.serve_forever,daemon=True).start()
base='http://127.0.0.1:'+str(server.server_port)
errors=[]
with sync_playwright() as p:
 b=p.chromium.launch(headless=True,executable_path=os.environ.get('CHROMIUM_PATH'),args=['--disable-background-networking','--disable-extensions'])
 def make(w=1200):
  x=b.new_page(viewport={'width':w,'height':842},service_workers='block',reduced_motion='reduce')
  x.route('**/*',lambda route: route.continue_() if route.request.url.startswith(base) else route.abort())
  x.on('pageerror',lambda e: errors.append((x.url.split('#')[0],str(e)[:140])))
  x.on('dialog',lambda d: (print('Alert',d.message,flush=True),d.accept()))
  x.set_default_timeout(6500)
  return x
 x=make()
 def check(name,fn):
  try:fn();print('pass',name,flush=True)
  except Exception as e:print('FAIL',name,str(e)[:320],errors,flush=True);errors.append(name)
 def post():
  x.goto(base+'/lyfe/connect.html')
  x.click('#compose')
  x.fill('[name=display]','Lyfe test')
  x.fill('[name=headline]','Design research')
  x.click('#editor .primary')
  x.fill('input[name=subject]','Travel drawing')
  x.fill('textarea[name=body]','A drawing of the sea.')
  x.click('#writer .primary')
  x.locator('article').first.get_by_text('Share',exact=True).click()
  url=x.input_value('#share textarea')
  assert url.startswith(base+'/lyfe/connect.html#read=')
  y=make(390)
  y.goto(url);y.wait_for_selector('text=Travel drawing')
  y.get_by_text('Follow',exact=True).first.click()
  y.get_by_text('Save',exact=True).first.click()
  for name in ['Following','Saved']:
   y.locator('nav').get_by_text(name,exact=True).click()
   y.wait_for_selector('text=Travel drawing')
  y.reload();y.wait_for_selector('text=Travel drawing')
  y.goto(url[:-9]+'k3dA3abcd');y.wait_for_selector('text=Invalid or altered')
  assert y.locator('article').count()==0
  y.close()
 check('signed post, verified link, follow, save, reload and tampering rejection',post)
 def menu():
  x.goto(base+'/')
  x.click('.menu'); assert x.locator('#panel').is_visible()
  x.click('#panel summary:text-is("Devices")')
  assert x.locator('#panel a[href="/devices/zen/"]').is_visible()
  x.click('#panel summary:text-is("Research")')
  assert not x.locator('#panel a[href="/devices/zen/"]').is_visible()
  x.keyboard.press('Escape'); x.wait_for_selector('#panel',state='hidden')
  assert x.evaluate("document.querySelector('.hero video').paused && !document.querySelector('.motion,.rolling')")
 check('menu, reduced motion and film',menu)
 def paper():
  x.goto(base+'/papers.html')
  x.fill('#find-paper','gauge cycles')
  assert x.locator('article:visible').count()==1
  x.fill('#paperPassword','dummy-input-for-rejection')
  x.click('#gauge-cycles button')
  x.wait_for_selector('text=That passphrase did not unlock')
  x.fill('#find-paper','')
  for k in ['#sensor-noise','#calif']:
   x.click(k+' button')
   x.wait_for_selector(k+' button:enabled')
   assert 'did not unlock' in x.locator('[data-vault-message]').inner_text()
 check('paper filter and wrong password, three archive formats',paper)
 x.goto(base+'/devices/')
 for id in ['glasses','view','locket','dock','earphones','beanie']:
  def view(id=id):
   if id=='glasses':x.click('#rotate')
   else:x.click('[data-model='+id+']')
   f='#glasses' if id=='glasses' else '#parts-viewer'
   canvas=x.locator(f+' canvas')
   canvas.wait_for(state='visible')
   canvas.press('ArrowLeft');x.wait_for_timeout(260)
   assert canvas.evaluate("c=>c.width>300&&c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(n=>n>0)")
   assert not x.locator('[data-surface]').count()
   assert x.locator(f+' .photo').first.evaluate("e=>getComputedStyle(e).backgroundColor==='rgb(0, 0, 0)'")
   x.locator(f+' select').select_option(index=1)
   x.locator(f+' .reset-cad').click()
   if id!='glasses': x.keyboard.press('Escape')
   else:x.click('#rotate')
  check('3D '+id,view)
  if x.locator('#parts-viewer').is_visible():x.keyboard.press('Escape')
 def mounts():
  x.click('[data-mount=watch]');x.click('[data-pic=core]')
  assert 'watch-core' in x.locator('#zen .photo .shown').get_attribute('src')
  x.click('#beanie .switches button:last-child')
  assert x.locator('#beanie .apart').is_visible()
 check('mounts and liner',mounts)
 def starter():
  x.goto(base+'/focus/')
  x.click('a[href="/aero/?start=plan"]')
  x.wait_for_selector('#sol-input')
  assert x.input_value('#sol-input')=='Plan my day'
  assert not x.locator('#chat-log .bubble').count()
 check('Aero starter opens an unsent draft',starter)
 def lyfe():
  x.goto(base+'/aero/')
  x.wait_for_selector('#sol-input')
  x.fill('#sol-input','Plan my day');x.press('#sol-input','Enter')
  x.wait_for_selector('#chat-log .bubble')
  x.reload();x.wait_for_selector('#chat-log .bubble')
 check('guest Aero message survives reload',lyfe)
 def people():
  x.goto(base+'/lyfe/people.html')
  x.click('#new');x.fill('input[name=name]','Private contact')
  x.locator('dialog button.primary').click()
  x.wait_for_selector('text=Private contact')
  x.goto(base+'/lyfe/connect.html')
  x.wait_for_selector('#compose:enabled')
  assert 'Private contact' not in x.locator('#timeline').inner_text()
 check('contact separation',people)
 b.close()
 print('errors',errors)
server.shutdown()
if errors:raise SystemExit(1)