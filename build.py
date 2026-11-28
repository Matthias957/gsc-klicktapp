"""Build the portable index.html with Python 3's standard library."""
from base64 import b64encode
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parent


def read(name):
    return (ROOT / name).read_text(encoding='utf-8')


def data_url(name, media_type):
    return 'data:' + media_type + ';base64,' + b64encode((ROOT / name).read_bytes()).decode('ascii')


def inline_js(path):
    source = read(path.name)
    source = re.sub(r'^import .*?;\n', '', source, flags=re.M)
    source = re.sub(r'^export (?=(?:function|const) )', '', source, flags=re.M)
    if '</script' in source.lower():
        raise ValueError(f'{path.name} contains an HTML script closing tag')
    return source


sources = sorted(ROOT.glob('*.mjs'))
brand = read('brand.css').replace('inter-latin.woff2', data_url('inter-latin.woff2', 'font/woff2'))
data = {
    '{{STYLE}}': brand + '\n' + read('tools.css') + '\n* { box-sizing: border-box; }\nbody { margin: 0; }\n',
    '{{LOGO}}': data_url('moreillon-logo.png', 'image/png'),
    '{{ICON}}': data_url('moreillon-icon.png', 'image/png'),
    '{{TOOL_HTML}}': read('tool.html'),
    '{{TOOL_JS}}': '\n'.join(inline_js(path) for path in sources),
}
page = read('template.html')
for marker, value in data.items():
    if page.count(marker) != 1:
        raise ValueError(f'Expected one occurrence of {marker}')
    page = page.replace(marker, value)
(ROOT / 'index.html').write_text(page, encoding='utf-8')
