"""Browser-Test des Dashboards mit nachgestellter Datenbank. Start: python3 tests/dashboard_test.py"""
import json, os, threading, http.server, functools, datetime as dt
from playwright.sync_api import sync_playwright, expect
os.chdir(os.path.join(os.path.dirname(__file__), '..'))
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), H); threading.Thread(target=s.serve_forever, daemon=True).start()
P = f'http://127.0.0.1:{s.server_port}/'
now = dt.datetime.now(dt.timezone.utc).isoformat()
B = dict(id='b1', name='Praxis Test', branche='hausarzt', oeffnungszeiten='', adresse='', infos='', bereitschaft='', meldung_email=None, loeschfrist_tage=90, telefonnummer=None)
A = [dict(id='1', betrieb_id='b1', art='rezept', dringlichkeit='normal', warnzeichen=None, name='=1+1', telefon='+4917155', geburtsdatum=None, zusammenfassung='<img src=x onerror="window.xss=1"> Ramipril', sprache='tr', status='offen', erstellt_am=now),
     dict(id='2', betrieb_id='b1', art='notfall', dringlichkeit='notfall', warnzeichen='Atemnot', name='Huber', telefon=None, geburtsdatum=None, zusammenfassung='Atemnot, 112 genannt', sprache='de', status='offen', erstellt_am=now)]
posts = []
def api(r):
    q = r.request; u = q.url; m = q.method; j = lambda o, c=200: r.fulfill(status=c, content_type='application/json', body=json.dumps(o), headers={'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*'})
    if m == 'OPTIONS': return j({})
    if '/token' in u: return j(dict(access_token='t', refresh_token='r', expires_in=3600)) if 'richtig' in q.post_data else j(dict(error_code='invalid_credentials'), 400)
    if '/anliegen_arten' in u: return j([dict(id='rezept', name='Rezept'), dict(id='notfall', name='Notfall')])
    if '/branchen' in u: return j([dict(id='hausarzt', name='Hausarztpraxis', gruppe='Arztpraxis')])
    if '/betriebe' in u:
        if m == 'PATCH': B.update(q.post_data_json); return j([B])
        return j([B])
    if '/anliegen' in u:
        if m == 'PATCH': next(a for a in A if 'eq.' + a['id'] in u).update(q.post_data_json); return r.fulfill(status=204, headers={'access-control-allow-origin': '*'})
        return j(A)
    if '/termine' in u:
        if m == 'POST': posts.extend(q.post_data_json); return j(None, 201)
        return j([])
    return j({})
with sync_playwright() as p:
    b = p.chromium.launch(); c = b.new_context(viewport=dict(width=390, height=800), timezone_id='Europe/Berlin', locale='de-DE', accept_downloads=True); g = c.new_page(); f = []
    g.on('pageerror', lambda e: f.append(str(e))); g.on('console', lambda m: f.append(m.text) if 'Content Security' in m.text else None)
    c.route('https://zzqthowcgucgqwtapxpv.supabase.co/**', api); g.goto(P + 'dashboard.html')
    g.fill('#mail', 'a@b.de'); g.fill('#pw', 'falsch12345'); g.click('#f-login button.p'); g.wait_for_selector('text=stimmt nicht')
    g.fill('#pw', 'richtig12345'); g.click('#f-login button.p'); g.wait_for_selector('.a')
    assert 'Notfall' in g.locator('.a').first.inner_text(), 'Notfall muss oben stehen'
    assert g.evaluate('window.xss') is None and g.locator('.a img').count() == 0, 'XSS'
    assert g.evaluate('document.documentElement.scrollWidth<=innerWidth'), 'läuft seitlich über'
    g.screenshot(path='/tmp/dash.png')
    with g.expect_download() as d: g.click('#csv')
    t = open(d.value.path(), encoding='utf-8-sig').read(); assert '"\'=1+1"' in t, 'CSV-Formelschutz'
    g.locator('.a').first.locator('text=Erledigt').click(); expect(g.locator('.a')).to_have_count(1); assert A[1]['status'] == 'erledigt'
    g.fill('#such', 'gibtsnicht'); g.wait_for_selector('text=Nichts gefunden'); g.fill('#such', '')
    g.click('[data-t=termine]'); mo = dt.date.today() + dt.timedelta(days=7 + (7 - dt.date.today().weekday()) % 7)
    g.fill('#d1', str(mo)); g.fill('#d2', str(mo + dt.timedelta(days=6))); g.click('#f-term button.p'); g.wait_for_selector('text=Zeiten angelegt')
    assert len(posts) == 80, len(posts)
    g.click('[data-t=einst]'); g.fill('#e-infos', 'Parken im Hof'); g.click('#f-einst button.p'); g.wait_for_selector('text=Gespeichert'); assert B['infos'] == 'Parken im Hof'
    g.click('#raus'); assert g.is_visible('#login') and g.evaluate("sessionStorage.length") == 0
    h = c.new_page(); h.goto(P + 'medizin.html'); assert h.evaluate('document.documentElement.scrollWidth<=innerWidth'); h.set_viewport_size(dict(width=1100, height=900)); h.screenshot(path='/tmp/med.png')
    w = c.new_page(); w.on('pageerror', lambda e: f.append(str(e))); w.goto(P + 'werbung.html'); w.locator('#preis').screenshot(path='/tmp/werb.png')
    assert not f, f; print('Alle Dashboard-Prüfungen bestanden'); b.close()
