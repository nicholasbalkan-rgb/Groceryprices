# Step 1: read BC and Alberta places from the public Overture Maps release.
import requests,re,io,concurrent.futures as cf,pyarrow.parquet as pq,json,time
B='https://overturemaps-us-west-2.s3.amazonaws.com/';P='release/2026-12-16.0/theme=places/type=place/'
s=requests.Session();s.mount('https://',requests.adapters.HTTPAdapter(pool_maxsize=16))
t=s.get(B+'?list-type=2&prefix='+P).text
F=[(k,int(n)) for k,n in re.findall(r'<Key>([^<]+\.parquet)</Key>.*?<Size>(\d+)</Size>',t,re.S)]
print(len(F),sum(n for _,n in F)/1e9,'GB')
def foot(f):
    k,n=f;r=s.get(B+k,headers={'Range':f'bytes={n-8}-{n-1}'}).content;L=int.from_bytes(r[:4],'little')
    d=s.get(B+k,headers={'Range':f'bytes={n-8-L}-{n-1}'}).content
    m=pq.read_metadata(io.BytesIO(b'PAR1'+d));out=[]
    idx={m.schema.column(i).path:i for i in range(m.num_columns)}
    for g in range(m.num_row_groups):
        R=m.row_group(g);st=lambda p:R.column(idx[p]).statistics
        if st('bbox.xmin').min<=-109.9 and st('bbox.xmax').max>=-139.1 and st('bbox.ymax').max>=48.2 and st('bbox.ymin').min<=60.1:
            out.append((k,n,g,R.num_rows,st('bbox.xmin').min,st('bbox.xmax').max,st('bbox.ymin').min,st('bbox.ymax').max))
    return out,list(idx),m.num_row_groups
t0=time.time()
with cf.ThreadPoolExecutor(8) as e: r=list(e.map(foot,F))
H=[x for o,_,_ in r for x in o];print(sum(x[2] for x in r),'groups; hit',len(H),sum(x[3] for x in H),time.time()-t0);print(r[0][1]);print(H[:4])
json.dump(H,open('work/hits.json','w'))

import requests,io,json,concurrent.futures as cf,pyarrow.parquet as pq,collections,time
B='https://overturemaps-us-west-2.s3.amazonaws.com/'
H=json.load(open('work/hits.json'));s=requests.Session();s.mount('https://',requests.adapters.HTTPAdapter(pool_maxsize=16))
class R(io.RawIOBase):
    def __init__(z,k,n):z.k,z.n,z.p=k,n,0
    def seekable(z):return True
    def readable(z):return True
    def tell(z):return z.p
    def seek(z,o,w=0):z.p=o if w==0 else z.p+o if w==1 else z.n+o;return z.p
    def read(z,c=-1):
        c=z.n-z.p if c<0 else min(c,z.n-z.p)
        if c<=0:return b''
        d=s.get(B+z.k,headers={'Range':f'bytes={z.p}-{z.p+c-1}'}).content;z.p+=len(d);return d
    def readinto(z,b):d=z.read(len(b));b[:len(d)]=d;return len(d)
C=['id','names.primary','brand.names.primary','brand.wikidata','confidence','addresses','operating_status','basic_category','taxonomy.primary','taxonomy.hierarchy','sources.list.element.dataset','bbox.xmin','bbox.ymin']
def go(x):
    k,n,g=x[:3];t=pq.ParquetFile(R(k,n),pre_buffer=False).read_row_group(g,columns=C).to_pylist();out=[]
    for r in t:
        a=(r['addresses'] or [{}])[0]
        if a.get('region') in('BC','AB','CA-BC','CA-AB') and a.get('country')=='CA':
            out.append([r['names']['primary'],((r['brand'] or {}).get('names') or {}).get('primary'),r['confidence'],a.get('freeform'),a.get('locality'),a['region'][-2:],a.get('postcode'),r['operating_status'],r['basic_category'],(r['taxonomy'] or {}).get('primary'),(r['taxonomy'] or {}).get('hierarchy'),round(r['bbox']['ymin'],5),round(r['bbox']['xmin'],5),[y['dataset'] for y in r['sources']]])
    return out
t0=time.time()
with cf.ThreadPoolExecutor(8) as e: A=[y for r in e.map(go,H) for y in r]
json.dump(A,open('work/places.json','w'));print(len(A),time.time()-t0)
c=collections.Counter((x[8],x[9]) for x in A if 'groc' in str(x[8:11]) or 'food' in str(x[9]) or 'market' in str(x[9]) or 'pharm' in str(x[9]) or 'butcher' in str(x[9]) or 'warehouse' in str(x[9]) or 'department' in str(x[9]) or 'discount' in str(x[9]));print(c.most_common(45))
