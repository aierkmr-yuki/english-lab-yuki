import csv,json,re
from pathlib import Path
groups=[]
for line in Path('scenes.tsv').read_text('utf8').splitlines():
    if line.startswith('@'):
        groups.append([])
    elif '|' in line:
        title, items=line.split('|',1)
        groups[-1].append([title, items.split()])
ox=json.loads(Path('oxford.json').read_text('utf8'))[1]
wanted={w.lower() for book in groups for _,words in book for w in words}-ox.keys()
extra={}
csv.field_size_limit(4000000)
with open('../ecdict.csv',encoding='utf-8-sig',newline='') as f:
    for row in csv.DictReader(f):
        w=row['word'].lower()
        if w not in wanted or w in extra:continue
        ipa=row['phonetic'].strip()
        zh=row['translation'].split('\\n')[0].strip()
        en=row['definition'].split('\\n')[0].strip()
        if ipa and zh and en:extra[w]={'ipa':'/'+ipa+'/','defs':[[zh,en]],'uses':[]}
print('Existing Oxford or supplemental dictionary',len(wanted),len(extra))
Path('scenes.json').write_text(json.dumps([groups,extra],ensure_ascii=False,separators=(',',':')),'utf8')
