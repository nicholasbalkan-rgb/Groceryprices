# Step 2: read the province outlines.
import requests,re,io,json,concurrent.futures as cf,pyarrow.parquet as pq,shapely
import requests,io,json,concurrent.futures as cf,pyarrow.parquet as pq,collections,time
B='https://overturemaps-us-west-2.s3.amazonaws.com/'
s=requests.Session();s.mount('https://',requests.adapters.HTTPAdapter(pool_maxsize=16))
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

t=s.get(B+'?list-type=2&prefix=release/2026-12-16.0/theme=divisions/type=division_area/').text
F=[(k,int(n)) for k,n in re.findall(r'<Key>([^<]+\.parquet)</Key>.*?<Size>(\d+)</Size>',t,re.S)];print(len(F),sum(n for _,n in F)/1e9)
def go(f):
    p=pq.ParquetFile(R(*f),pre_buffer=False);m=p.metadata;ix={m.schema.column(i).path:i for i in range(m.num_columns)};out=[]
    for g in range(m.num_row_groups):
        G=m.row_group(g);q=lambda c:G.column(ix[c]).statistics
        if not(q('bbox.xmin').min<-113 and q('bbox.xmax').max>-120 and q('bbox.ymax').max>=59.9 and q('bbox.ymin').min<49.5 and q('country').min<='CA'<=q('country').max):continue
        t=p.read_row_group(g,columns=['subtype','country','region','class'])
        idx=[i for i,r in enumerate(t.to_pylist()) if r['country']=='CA' and r['subtype']=='region' and r['region'] in('CA-BC','CA-AB')]
        if idx:
            z=p.read_row_group(g,columns=['region','class','geometry']).take(idx).to_pylist();out+=[(r['region'],r['class'],r['geometry']) for r in z]
    return out
with cf.ThreadPoolExecutor(6) as e:A=[x for r in e.map(go,F) for x in r]
for r,c,g in A:
    q=shapely.from_wkb(g);print(r,c,q.area,q.bounds)
    if c=='land':open('work/'+r+'.wkb','wb').write(shapely.to_wkb(q.simplify(.003)))
