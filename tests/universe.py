"""Run with Python Playwright against a local static server in another terminal."""
from playwright.sync_api import sync_playwright
import os

base = os.getenv('WORLD_URL', 'http://127.0.0.1:39706/')
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='chrome', args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width':1280,'height':850}, reduced_motion='reduce')
    page.set_default_timeout(12000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(base)
    assert page.locator('#motion').count() == 0
    assert page.locator('#sound').get_attribute('aria-pressed')=='false'
    for state in ['true','false']:
        page.locator('#sound').click()
        assert page.locator('#sound').get_attribute('aria-pressed')==state
    page.locator('#story button').first.click()
    page.wait_for_function("document.querySelector('#story').scrollTop > 0")
    page.locator('nav a[href="#map"]').click()
    links = page.locator('.world-label')
    assert links.count() == 11
    for label in links.all():
        destination = label.get_attribute('href')
        label.click()
        page.wait_for_selector('#panel:not([hidden])')
        if page.locator('#content iframe').count():
            page.frame_locator('iframe').locator('.wrap').wait_for()
        else:
            page.locator('#content > *').first.wait_for()
        assert page.url.endswith(destination)
        page.locator('.panel-head a').first.click()
        page.locator('#map').wait_for()
    page.locator('a.world-label[href="#life"]').click()
    page.locator('.life-primary').click()
    page.locator('[data-save]').click()
    page.locator('[data-share]').click()
    link = page.locator('input[readonly]').input_value()
    name = page.locator('.life-lab h3').inner_text()
    def tab(name):
        page.locator('[data-tab-name='+name+']').click()
    tab('Communicate')
    for i in range(3):
        page.locator(f'[data-mode="{i}"]').click()
        page.locator('[data-send]').click()
    assert '3 memories' in page.locator('.life-identity').inner_text()
    tab('Resonate')
    page.get_by_role('button',name='Scientific').click()
    page.locator('[data-view-art]').click(timeout=14000)
    page.locator('.art-collection canvas').wait_for()
    tab('Evolve')
    page.locator('[data-born]').click()
    assert 'Gen 2' in page.locator('.life-identity').inner_text()
    page.goto(base+'#culture')
    page.frame_locator('iframe').locator('.art-collection canvas').wait_for()
    page.goto(link)
    page.reload()
    assert page.locator('.life-lab h3').inner_text()==name
    assert page.locator('.life-saved button').count()==2
    assert '4 memories' in page.locator('.life-identity').inner_text()
    page.set_viewport_size({'width':360,'height':780})
    for t in ['Create','Observe','Communicate','Resonate','Evolve','Artifacts']:
        tab(t)
        assert page.locator('#content').evaluate('el=>el.scrollWidth<=el.clientWidth'),t
    for channel in ['signals','probes','genesis','civilizations','life']:
        page.goto(base+'#'+channel)
        page.wait_for_function("id=>document.querySelector('#heading').textContent.toLowerCase().includes(id)",arg=channel)
        assert page.locator('#content').evaluate('el=>el.scrollWidth<=el.clientWidth'),channel
    page.add_init_script("HTMLCanvasElement.prototype.getContext = new Proxy(HTMLCanvasElement.prototype.getContext,{apply(t,o,a){return a[0].startsWith('webgl')?null:Reflect.apply(t,o,a)}})")
    page.goto(base+'#map')
    page.reload()
    page.locator('#fallback').wait_for()
    page.locator('.world-label[href="#signals"]').click()
    page.get_by_role('button',name='Waves').click()
    assert not errors,errors
    print('11 worlds, life, signal lab, sharing, narrow viewports and fallback passed')
    browser.close()
