#!/usr/bin/env python3
"""Contact visual review: turn existing Playwright evidence ZIPs into named contact sheets.
Read-only, no game launch, no network and no test pass/fail claims.
"""
import argparse, base64, hashlib, io, json, re, zipfile
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

MAX_BYTES = 24 * 1024 * 1024
MAX_PIXELS = 12_000_000
Image.MAX_IMAGE_PIXELS = MAX_PIXELS

def digest(data):
    return hashlib.sha256(data).hexdigest()

def label(text):
    return re.sub(r'[^a-zA-Z0-9_.-]+', '-', text).strip('-')[:85] or 'image'

def attachments(node):
    if isinstance(node, dict):
        for a in node.get('attachments', []):
            if isinstance(a, dict) and a.get('contentType') == 'image/png' and isinstance(a.get('body'), str):
                yield a
        for value in node.values():
            yield from attachments(value)
    elif isinstance(node, list):
        for value in node:
            yield from attachments(value)

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('archives', nargs='+', type=Path)
    p.add_argument('--sha', required=True, help='Exact commit identified by actual CI artifact provenance')
    p.add_argument('--out', required=True, type=Path)
    p.add_argument('--per-sheet', type=int, default=8, choices=range(2, 13))
    o = p.parse_args()
    if not re.fullmatch(r'[0-9a-f]{40}', o.sha):
        p.error('--sha must be the full commit hash')
    o.out.mkdir(parents=True, exist_ok=True)
    seen, order = {}, []

    def add(data, name, source, priority):
        if len(data) > MAX_BYTES or not data.startswith(b'\x89PNG\r\n\x1a\n'):
            return
        key = digest(data)
        if key in seen:
            rec = seen[key]
            rec['sources'].append(source)
            if priority > rec['priority']:
                rec.update(name=name, priority=priority)
            return
        with Image.open(io.BytesIO(data)) as im:
            if im.width * im.height > MAX_PIXELS:
                return
            rec = dict(sha256=key, width=im.width, height=im.height, name=name,
                       priority=priority, sources=[source])
            im.verify()
        seen[key] = rec
        order.append((key, data))

    for archive in o.archives:
        with zipfile.ZipFile(archive) as z:
            items = [i for i in z.infolist() if not i.is_dir() and i.file_size <= MAX_BYTES]
            # Embedded Playwright result names identify otherwise hashed report images.
            for i in items:
                if i.filename.endswith(('playwright-result.json', 'result.json')):
                    try:
                        info = json.loads(z.read(i))
                    except (ValueError, UnicodeDecodeError):
                        continue
                    for a in attachments(info):
                        try:
                            data = base64.b64decode(a['body'], validate=True)
                        except ValueError:
                            continue
                        add(data, str(a.get('name', 'attachment')), archive.name+':'+i.filename, 3)
            for i in items:
                if i.filename.lower().endswith('.png'):
                    path = Path(i.filename)
                    priority = 2 if 'results' in path.parts and 'attachments' not in path.parts else 1
                    add(z.read(i), path.stem, archive.name+':'+i.filename, priority)
    if not order:
        raise SystemExit('No valid PNG evidence; no visual judgement possible')
    records = []
    sheet_size = o.per_sheet
    font = ImageFont.load_default()
    for start in range(0, len(order), sheet_size):
        group = order[start:start+sheet_size]
        cw, ch = 680, 510
        sheet = Image.new('RGB', (cw*2, ch*((len(group)+1)//2)), '#20252a')
        draw = ImageDraw.Draw(sheet)
        for j, (key, data) in enumerate(group):
            rec = seen[key]
            index = start+j+1
            name = f'{index:03d}-{label(rec["name"])}.png'
            (o.out/name).write_bytes(data)
            rec.update(file=name, sheet=start//sheet_size+1, index=index)
            rec.pop('priority')
            records.append(rec)
            with Image.open(io.BytesIO(data)) as im:
                image = im.convert('RGB')
                image.thumbnail((cw-24, ch-60))
                x,y = (j%2)*cw, (j//2)*ch
                draw.text((x+10,y+8), f'{index:03d} {label(rec["name"])} [{rec["width"]}x{rec["height"]}]', font=font, fill='white')
                sheet.paste(image, (x+(cw-image.width)//2, y+34+(ch-48-image.height)//2))
        sheet.save(o.out/f'sheet-{start//sheet_size+1:02d}.jpg', quality=88)
    (o.out/'manifest.json').write_text(json.dumps({'commit':o.sha,'images':records}, ensure_ascii=False,indent=2)+'\n', encoding='utf-8')
    print(f'{len(records)} unique screenshots; {((len(records)+sheet_size-1)//sheet_size)} contact sheets. No new browser scenarios.')

if __name__ == '__main__':
    main()
