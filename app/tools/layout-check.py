import sys,os,json
from playwright.sync_api import sync_playwright
S=sys.argv[1]; url="file://"+os.getcwd()+"/dist-shell/index.html"
VPS=[(360,740),(390,844),(740,360),(768,1024),(834,1194),(1024,768),(1280,800),(1440,900),(1920,1080),(2560,1440)]
JS_INNER="""[...document.querySelectorAll('body *')].filter(e=>{const c=getComputedStyle(e);return (/(auto|scroll)/.test(c.overflowY)&&e.scrollHeight>e.clientHeight+1)||(/(auto|scroll)/.test(c.overflowX)&&e.scrollWidth>e.clientWidth+1)}).map(e=>e.tagName+'.'+(e.className.baseVal??e.className).toString().slice(0,50))"""
with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path="/opt/pw-browsers/chromium")
  for w,h in VPS:
    touch = w<1200
    ctx=b.new_context(viewport={"width":w,"height":h},has_touch=touch,is_mobile=touch and w<900)
    p=ctx.new_page(); errs=[]; p.on("pageerror",lambda e: errs.append(str(e)))
    out=[]
    for r in ["meta","champions","champions-stats","champion-Ahri","calc","items","tiers"]:
      p.goto(url+"#"+r.replace("-stats","")); p.wait_for_timeout(150)
      if r=="champions-stats":
        p.get_by_role("radio",name="Статы").click(); p.wait_for_timeout(150)
      ov=p.evaluate("document.documentElement.scrollWidth-innerWidth")
      inner=p.evaluate(JS_INNER)
      inner=[i for i in inner if not i.startswith("NAV")]
      if ov>0: out.append(f"{r}: OVERFLOW {ov}")
      if inner: out.append(f"{r}: inner-scroll {inner[:3]}")
      if r.startswith("champions"):
        p.mouse.wheel(0,900); p.wait_for_timeout(200)
        hdr=p.evaluate("(()=>{const g=document.querySelector('[role=table] [role=rowgroup]');return g?Math.round(g.getBoundingClientRect().top):null})()")
        exp=p.evaluate("parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sticky-top'))")
        if hdr is None or abs(hdr-exp)>1: out.append(f"{r}: sticky header at {hdr}, expected {exp}")
        p.screenshot(path=f"{S}/qa2/{w}x{h}_{r}_scrolled.png")
        p.evaluate("scrollTo(0,0)")
      p.screenshot(path=f"{S}/qa2/{w}x{h}_{r}.png")
    # layout shift WR<->Stats
    p.goto(url+"#champions"); p.wait_for_timeout(150)
    box=lambda: p.evaluate("(()=>{const g=document.querySelector('[role=group][aria-label=\"Роль\"]');const t=document.querySelector('[role=table]');const a=g.getBoundingClientRect(),c=t.getBoundingClientRect();return [Math.round(a.x),Math.round(a.y),Math.round(a.width),Math.round(c.y)]})()")
    b1=box(); p.get_by_role("radio",name="Статы").click(); p.wait_for_timeout(150); b2=box()
    if b1!=b2: out.append(f"shift WR->Stats {b1} -> {b2}")
    # small tap targets on touch
    if touch:
      small=p.evaluate("""[...document.querySelectorAll('main button, main a, nav button, [role=radio], [role=tab]')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&r.height<40}).map(e=>(e.innerText||e.getAttribute('aria-label')||'').trim().slice(0,15)+':'+Math.round(e.getBoundingClientRect().height))""")
      if small: out.append(f"small targets {small[:6]}")
    print(f"{w}x{h}", "OK" if not out and not errs else "", *out, *(["ERR "+e for e in errs]), sep="\n  ")
    ctx.close()
  b.close()
