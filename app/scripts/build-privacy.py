# Пересборка app/public/privacy/index.html из app/content/privacy.md (5 языков, разделены строкой ---). Запуск из папки app/: python3 scripts/build-privacy.py
import html,re,sys
md=open('content/privacy.md').read()
parts=[p.strip() for p in re.split(r'\n---\n',md)]
LANGS=[('ru','Русский','На сайт','Вернуться на pro-wildrift.com'),('en','English','Back to site','Back to pro-wildrift.com'),
       ('es','Español','Volver al sitio','Volver a pro-wildrift.com'),('tr','Türkçe','Siteye dön','pro-wildrift.com\'a dön'),
       ('pt','Português','Voltar ao site','Voltar para pro-wildrift.com')]
assert len(parts)==5, len(parts)
def inline(t):
    t=html.escape(t,quote=False)
    t=t.replace('pro.wildrift.help@gmail.com','<a href="mailto:pro.wildrift.help@gmail.com">pro.wildrift.help@gmail.com</a>')
    t=t.replace('myaccount.google.com','<a href="https://myaccount.google.com/permissions" rel="noopener">myaccount.google.com</a>')
    t=re.sub(r'(?<![\w./@-])pro-wildrift\.com(?![\w/])','<a href="https://pro-wildrift.com/">pro-wildrift.com</a>',t)
    return t
def conv(src,lang,back):
    out=[];lst=False;para=[]
    def flush():
        nonlocal para
        if para: out.append('<p>'+'<br>\n'.join(inline(x) for x in para)+'</p>'); para=[]
    for line in src.split('\n'):
        if line.startswith('- '):
            flush()
            if not lst: out.append('<ul>'); lst=True
            out.append('<li>'+inline(line[2:])+'</li>'); continue
        if lst: out.append('</ul>'); lst=False
        if not line.strip(): flush(); continue
        if line.startswith('# '): flush(); out.append('<h1>'+inline(line[2:])+'</h1>')
        elif line.startswith('## '): flush(); out.append('<h2>'+inline(line[3:])+'</h2>')
        else: para.append(line)
    flush()
    if lst: out.append('</ul>')
    out.append(f'<p class="sback"><a href="https://pro-wildrift.com/">← {back}</a></p>')
    return f'<section lang="{lang}" id="{lang}">\n'+'\n'.join(out)+'\n</section>'
nav=' · '.join(f'<a href="#{c}" lang="{c}">{n}</a>' for c,n,_,_ in LANGS)
secs='\n'.join(conv(p,c,b) for p,(c,n,b,_) in zip(parts,LANGS))
page=f'''<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Политика конфиденциальности / Privacy Policy — PRO-WILDRIFT</title>
<meta name="description" content="Политика конфиденциальности PRO-WILDRIFT (pro-wildrift.com). Privacy Policy · Política de privacidad · Gizlilik Politikası · Política de Privacidade.">
<link rel="canonical" href="https://pro-wildrift.com/privacy/">
<style>
:root{{color-scheme:dark}}
*{{box-sizing:border-box}}
html{{scroll-behavior:smooth}}
body{{margin:0;background:#0b1014;color:#e8edf0;font:16px/1.6 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;overflow-wrap:break-word}}
.wrap{{max-width:760px;margin:0 auto;padding:24px 20px 56px}}
.top{{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px 16px;margin-bottom:28px}}
.brand{{font-weight:700;letter-spacing:.02em;color:#fff;text-decoration:none}}
.back{{display:inline-block;padding:8px 14px;border-radius:10px;background:#eef2f4;color:#0b1014;font-weight:600;text-decoration:none;font-size:14px}}
.langs{{flex-basis:100%;order:3;font-size:14px;color:#8a979f}}
a{{color:#7cc4ff}}
h1{{font-size:28px;line-height:1.25;margin:0 0 8px}}
h2{{font-size:19px;margin:28px 0 8px}}
p,ul{{margin:0 0 12px;color:#c9d3d9}}
ul{{padding-left:22px}}
li{{margin:4px 0}}
section{{scroll-margin-top:16px}}
section+section{{margin-top:48px;padding-top:32px;border-top:1px solid #24303a}}
.sback{{margin-top:20px;font-size:14px}}
</style>
</head>
<body>
<div class="wrap">
<header class="top">
<a class="brand" href="https://pro-wildrift.com/">PRO-WILDRIFT</a>
<a class="back" href="https://pro-wildrift.com/">← На сайт / Back to site</a>
<nav class="langs" aria-label="Language">{nav}</nav>
</header>
<main>
{secs}
</main>
</div>
</body>
</html>
'''
open('public/privacy/index.html','w').write(page)
