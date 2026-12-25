# Step 5: write the two files the page loads.
import json
a=json.load(open('work/areas.json'));s=json.load(open('work/stores.json'))
kind=lambda x:x[9] if x[9]!='store' else 'chain' if x[8] else 'local'
s.sort(key=lambda x:(x[3],x[0],x[2]))
pack=lambda x:json.dumps(x,ensure_ascii=False,separators=(',',':'))
rows=[[*x[:5],round(x[5],4),round(x[6],4),kind(x)] for x in s]
open('places.json','w').write('{"places":1,"source":"Overture Maps 2026-12-16","areas":'+pack(a)+',\n"stores":[\n'+',\n'.join(map(pack,rows))+'\n]}\n')
open('postal-shapes.json','w').write(open('work/postal-shapes.json').read())
