"""Visit a project-path build in Chromium with no network dependencies."""
import os
import shutil
import tempfile
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import Error, sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def capture(page, path):
    """Retry only the transient compositor failure seen on headless Chromium."""
    for attempt in range(3):
        try:
            page.screenshot(path=str(path), full_page=attempt < 2, animations="disabled")
            return
        except Error as error:
            if "Page.captureScreenshot" not in str(error) or "Unable to capture screenshot" not in str(error) or attempt == 2:
                raise
            page.wait_for_timeout(250 * (attempt + 1))


def main():
    checks = ROOT/'browser-checks'
    checks.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as root:
        shutil.copytree(ROOT/'dist', Path(root)/'moneyplayground')
        handler = partial(Quiet, directory=root)
        with ThreadingHTTPServer(('127.0.0.1', 0), handler) as http:
            threading.Thread(target=http.serve_forever, daemon=True).start()
            with sync_playwright() as pw:
                browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
                url = f'http://127.0.0.1:{http.server_port}/moneyplayground/'
                for w in (1280, 768, 390, 320):
                    p = browser.new_page(viewport={'width':w,'height':900})
                    p.set_default_timeout(3500)
                    p.route('**/assets/tool-metrics.js', lambda r:r.fulfill(body='',content_type='text/javascript'))
                    errors = []
                    p.on('pageerror',lambda e: errors.append(str(e)))
                    requests = []
                    p.on('request', lambda req:requests.append(req.url))
                    p.goto(url+'?scene=bike')
                    assert p.inner_text('#short') == 'May'
                    assert p.inner_text('#gap') == '$120 short'
                    assert p.inner_text('#finish') == '$160'
                    assert p.locator('#rows tr').count() == 12
                    assert p.locator('#slider').bounding_box()['y'] < 760
                    assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
                    assert p.evaluate("""() => {
                      const labels = [...document.querySelectorAll('#axis, .month')];
                      return labels.length === 13 && labels.every(node =>
                        node.getBoundingClientRect().height <= parseFloat(getComputedStyle(node).lineHeight) + 1);
                    }""")
                    capture(p, checks/f'challenge-{w}.png')
                    before = list(requests)
                    p.click('#solve')
                    p.click('#apply')
                    assert p.input_value('#cost') == '76'
                    assert p.inner_text('#short') == 'None'
                    assert p.inner_text('#finish') == '$448'
                    p.click('#month-5')
                    assert p.inner_text('#equation').endswith('= $0')
                    p.click('#month-12')
                    assert p.inner_text('#relative').startswith('+$288')
                    p.fill('#cost','76.01')
                    assert p.inner_text('#gap') == '$0.05 short'
                    p.fill('#cost','68.03')
                    p.click('#transfer')
                    assert p.input_value('#deposit') == '31.97'
                    p.fill('#rate','0')
                    p.fill('#inflation','0')
                    assert p.inner_text('#nominal') == '$3,836.40'
                    assert p.inner_text('#purchasing') == p.inner_text('#nominal')
                    p.fill('#years','')
                    assert p.locator('#lab-error').is_visible() and p.locator('#lab-result').is_hidden()
                    p.fill('#years','1')
                    p.fill('#cost','-1')
                    assert p.locator('#invalid').is_visible()
                    assert p.locator('#results').is_hidden()
                    p.click('#reset')
                    p.locator('#slider').press('ArrowLeft')
                    assert p.input_value('#cost') == '99'
                    p.click('#assumptions summary')
                    p.select_option('#month','1')
                    assert p.inner_text('#short') == 'January'
                    p.click('#solve')
                    assert p.locator('#apply').is_hidden()
                    p.fill('#opening','98765.43')
                    p.fill('#other','99876.54')
                    p.fill('#pay','7')
                    p.click('#ledger summary')
                    assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
                    assert '98765' not in p.url
                    assert all(u==url+'favicon.svg' for u in requests[len(before):]),requests
                    assert p.evaluate('!localStorage.length && !sessionStorage.length')
                    p.locator('#scenes a[href$="scene=move"]').click()
                    p.wait_for_url('**/?scene=move')
                    p.locator('#short',has_text='March').wait_for()
                    assert p.input_value('#deposit')=='24'
                    assert p.locator('#month-3').get_attribute('aria-pressed')=='true'
                    p.goto(url+'?scene=laptop')
                    p.click('#solve')
                    p.click('#apply')
                    assert p.input_value('#cost') == '54.44'
                    assert p.inner_text('#short') == 'None'
                    assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
                    p.goto(url+'?scene=unknown&cost=0')
                    assert p.locator('#warning').is_visible()
                    assert p.input_value('#cost') == '100'
                    p.emulate_media(media='print')
                    p.evaluate("dispatchEvent(new Event('beforeprint'))")
                    assert p.locator('#ledger table').is_visible() and p.locator('#slider').is_hidden()
                    assert not errors, errors
                    p.close()
                    print('Browser verified at width',w)
                browser.close()
            http.shutdown()


if __name__ == '__main__':
    main()
