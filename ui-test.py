from playwright.sync_api import sync_playwright
import json, os
from datetime import datetime, timezone
from pathlib import Path
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
 ctx=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=2,accept_downloads=True)
 page=ctx.new_page(); errs=[]; page.on('pageerror',lambda e:errs.append(str(e)))
 folder=Path(__file__).resolve().parent; previews=folder/'test-previews'; previews.mkdir(exist_ok=True); page.clock.install(time=datetime(2026,12,11,7,0,tzinfo=timezone.utc)); html=(folder/'index.html').read_text().replace('<link rel="stylesheet" href="style-v2.css">','<style>'+(folder/'style-v2.css').read_text()+'</style>').replace('<script src="engine-v2.js"></script>','<script>Object.defineProperty(window,"localStorage",{value:{_data:{},getItem(k){return this._data[k]??null},setItem(k,v){this._data[k]=v}}});</script><script>'+(folder/'engine-v2.js').read_text()+'</script>').replace('<script src="storage-v2.js"></script>','<script>'+(folder/'storage-v2.js').read_text()+'</script>').replace('<script src="app-v2.js"></script>','<script>'+(folder/'app-v2.js').read_text()+'</script>'); page.set_content(html); page.locator('#setup-skip').click(); page.wait_for_selector('.hero')
 page.locator('button[data-nav=accounts]').first.click(); page.locator('button[data-account=bank]').click(); page.locator('[name=opening]').fill('50000'); page.locator('[name=date]').fill('2026-11-30'); page.locator('#editor button[type=submit]').click(); page.locator('dialog').wait_for(state='hidden')
 page.locator('#tabs button[data-nav=more]').click();page.locator('button[data-nav=income]').click();page.locator('button[data-source=salary]').click();page.locator('[name=expected]').fill('150000');page.locator('[name=rate]').fill('30');page.locator('#editor button[type=submit]').click();page.locator('dialog').wait_for(state='hidden')
 page.locator('button[data-act=new-income]').click();page.locator('[name=amount]').fill('150000');page.locator('[name=account]').select_option('bank');page.locator('#editor button[type=submit]').click();page.locator('dialog').wait_for(state='hidden')
 page.locator('button[data-act=new-income]').click();page.locator('[name=amount]').fill('65000');page.locator('[name=account]').select_option('bank');page.locator('[name=source]').select_option('freelance');page.locator('#editor button[type=submit]').click();page.locator('dialog').wait_for(state='hidden')
 page.locator('#tabs button[data-nav=savings]').click();page.locator('button[data-act=goal-new]').click();page.locator('[name=name]').fill('Emergency fund');page.locator('[name=target]').fill('500000');page.locator('#editor button[type=submit]').click();page.locator('dialog').wait_for(state='hidden')
 page.locator('button[data-save-goal]').click();page.locator('[name=amount]').fill('80000');page.locator('[name=account]').select_option('bank');page.locator('#editor button[type=submit]').click();page.locator('dialog').wait_for(state='hidden')
 page.locator('button[data-act=plan]').click();page.locator('[name=budget]').fill('100000');page.locator('[name=target]').fill('100000');page.locator('#editor button[type=submit]').click();page.locator('dialog').wait_for(state='hidden')
 page.locator('#tabs button[data-nav=home]').click();page.locator('button[data-act=new-expense]').first.click();page.locator('[name=amount]').fill('4250.75');page.locator('[data-pick]').first.click();page.locator('[name=account]').select_option('bank');page.locator('#editor details.optional summary').click();page.locator('[name=note]').fill('Groceries');page.locator('#editor button[type=submit]').click();page.locator('dialog').wait_for(state='hidden')
 assert page.locator('.hero .big').inner_text()=='Rs. 180,749.25',page.locator('.hero .big').inner_text()
 page.evaluate("document.querySelector('#toast').classList.remove('show')"); page.screenshot(path=str(previews/'dashboard.png')); page.locator('#tabs button[data-nav=savings]').click(); page.screenshot(path=str(previews/'savings.png')); page.locator('#tabs button[data-nav=home]').click()
 page.locator('#tabs button[data-nav=activity]').click();page.locator('#search').fill('Groceries');assert page.locator('#activity-results button.entry').count()==1
 page.locator('#activity-results button.entry').click();page.locator('[name=amount]').fill('4250.25');page.locator('#editor button[type=submit]').click();page.locator('dialog').wait_for(state='hidden')
 page.locator('#tabs button[data-nav=home]').click();assert page.locator('.hero .big').inner_text()=='Rs. 180,749.75'
 page.locator('#tabs button[data-nav=more]').click();page.locator('button[data-nav=planner]').click();page.locator('button[data-act=cat-budget]').click();page.locator('[name=cat0]').fill('30000');page.locator('#editor button[type=submit]').click();page.locator('dialog').wait_for(state='hidden')
 page.locator('button[data-nav=recurring]').first.click();page.locator('button[data-act=rule-new]').click();page.locator('[name=name]').fill('Electricity');page.locator('[name=amount]').fill('5000');page.locator('[name=account]').select_option('bank');page.locator('#editor button[type=submit]').click();page.locator('dialog').wait_for(state='hidden')
 page.locator('button[data-post]').click();page.locator('#editor button[type=submit]').click();page.locator('dialog').wait_for(state='hidden');assert page.locator('button[data-post]').is_disabled()
 page.locator('#settings').click();
 page.evaluate("downloadFile=(content,name,type)=>{window.testDownload={content,name,type}}")
 page.locator('button[data-act=backup]').click(); obj=page.evaluate('JSON.parse(window.testDownload.content)');assert len(obj['transactions'])==5
 page.locator('button[data-act=csv]').click();assert '4250.25' in page.evaluate('window.testDownload.content')
 page.locator('#tabs button[data-nav=home]').click();assert page.locator('.hero .big').inner_text()=='Rs. 175,749.75'
 page.locator('button[data-act=new-expense]').first.click();page.locator('[name=amount]').fill('0.10');assert page.locator('[name=account]').input_value()=='bank';page.locator('[name=category]').select_option('Fuel');page.locator('[name=account]').select_option('bank');page.locator('#editor button[type=submit]').click();page.locator('dialog').wait_for(state='hidden');assert page.locator('.hero .big').inner_text()=='Rs. 175,749.65';
 # V2: keypad, pin/repeat, dark mode and planner estimates
 page.locator('#tabs button[data-nav=home]').click();page.locator('button[data-act=new-expense]').first.click()
 page.locator('[name=amount]').fill('');
 for key in ['1','.','2','5']: page.locator(f'#editor [data-key="{key}"]').click()
 assert page.locator('[name=amount]').input_value()=='1.25'
 page.locator('[data-pick]').first.click()
 page.locator('[name=account]').select_option('bank');page.locator('#editor details.optional summary').click();page.locator('[name=note]').fill('Keypad test');page.locator('#editor button[type=submit]').click();page.locator('dialog').wait_for(state='hidden')
 assert page.locator('.hero .big').inner_text()=='Rs. 175,748.40'
 page.locator('#tabs button[data-nav=activity]').click();page.locator('#search').fill('Keypad test');page.locator('#activity-results button.entry').click();page.get_by_role('button',name='Pin original as template').click();page.locator('dialog').wait_for(state='hidden')
 page.locator('#tabs button[data-nav=home]').click();page.get_by_text('Repeat a transaction',exact=True).click();page.locator('.template').filter(has_text='Keypad test').click();assert page.locator('[name=amount]').input_value()=='1.25';page.locator('#sheet button[data-act=close]').click()
 assert 'Safe to spend' in page.locator('.hero').inner_text()
 page.locator('#settings').click();page.locator('#theme').select_option('dark');page.wait_for_function("document.documentElement.dataset.theme === 'dark'")
 page.locator('#tabs button[data-nav=home]').click();page.evaluate("document.querySelector('#toast').classList.remove('show');window.scrollTo(0,0)");page.screenshot(path=str(previews/'dark.png'))
 page.locator('button[data-act=new-expense]').first.click();page.evaluate("document.querySelector('#toast').classList.remove('show')");page.wait_for_timeout(350);page.screenshot(path=str(previews/'entry.png'));page.locator('#sheet button[data-act=close]').click()
 page.set_viewport_size({'width':320,'height':700});assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
 page.locator('.ledger-item').first.press('ArrowLeft')
 assert page.locator('.revealed [data-remove-row]').is_visible()
 page.locator('.revealed [data-edit-row]').press('Escape')
 assert page.locator('.revealed').count()==0
 page.locator('button[data-act=new-expense]').first.click()
 page.locator('#editor .fast-options summary').click()
 page.locator('[data-date-choice=yesterday]').click()
 assert page.locator('#editor [name=date]').input_value()=='2026-12-10'
 page.locator('[data-date-choice=today]').click()
 assert page.locator('#editor [name=date]').input_value()=='2026-12-11'
 page.locator('#sheet button[data-act=close]').click()
 page.emulate_media(reduced_motion='reduce')
 page.evaluate("document.documentElement.style.fontSize='125%'")
 assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
 assert not errs,errs
 print('PASS: isolated mobile Chromium — opening balance, multiple incomes, goals, plan, exact expenses, search/edit, category budgets, recurring, JSON/CSV export generation. V2 keypad, pinned repeat template, dark mode, safe-to-spend, 320px width. Simulated storage, no service worker or physical iPhone test.')
 b.close()
