import os,threading,http.server,functools,tempfile
from playwright.sync_api import sync_playwright
from pathlib import Path
root=Path(__file__).resolve().parent
output=Path(tempfile.mkdtemp(prefix='ops-reconcile-qa-'))
handler=functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(root))
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/'
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or None,headless=True,args=['--no-sandbox'])
 page=browser.new_page(viewport={'width':1440,'height':1100},accept_downloads=True)
 errs=[]; page.on('pageerror',lambda e: errs.append(str(e)))
 page.goto(url,wait_until='networkidle')
 assert page.locator('#result').is_visible()
 assert page.locator('#rows tr').count()==7
 assert page.locator('#stats .stat strong').all_text_contents()==['7','3','1','1','1','1']
 assert page.locator('#totals tr').count()==3
 page.screenshot(path=str(root/'demo-desktop.png'),full_page=True)
 page.select_option('#filter','exceptions'); assert page.locator('#rows tr').count()==4
 with page.expect_download() as d:
  page.click('#export')
 download=d.value; download.save_as(str(output/'result.csv'))
 assert 'ambiguous' in (output/'result.csv').read_text()
 page.click('#clear'); assert not page.locator('#result').is_visible()
 page.fill('#expected','reference,currency,amount\nX,USD,1.001')
 page.fill('#actual','reference,currency,amount\nX,USD,1.00')
 page.click('#run'); assert 'Unable to compare' in page.locator('#message').inner_text()
 assert not page.locator('#result').is_visible()
 page.click('#load'); page.click('#run'); assert page.locator('#rows tr').count()==7
 # File inputs and formula-like reference rendering as text.
 page.locator('#expected-file').set_input_files(str(root/'expected.csv'))
 page.locator('#actual-file').set_input_files(str(root/'actual.csv'))
 page.click('#run'); assert page.locator('#stats .stat strong').first.inner_text()=='7'
 page.fill('#expected','reference,currency,amount\n<script>,USD,-1.00')
 page.fill('#actual','reference,currency,amount\n<script>,USD,-1.00')
 page.click('#run'); assert page.locator('#rows tr td').first.inner_text()=='<script>'
 assert not errs,errs
 mobile=browser.new_page(viewport={'width':390,'height':844},is_mobile=True,device_scale_factor=1,has_touch=True)
 mobile.goto(url,wait_until='networkidle'); assert mobile.locator('#result').is_visible()
 assert mobile.evaluate('document.documentElement.scrollWidth <= innerWidth')
 mobile.screenshot(path=str(root/'demo-mobile.png'),full_page=True)
 browser.close()
 server.shutdown()
 print('PASS: initial results, counters, currency totals, filtering, download, clear, errors, reload, file upload, text-only rendering, mobile layout')
