# Step 4: work out each postal area from the addresses in it, then draw outlines.
import json,re,collections,statistics as st,numpy as np,shapely,random
from scipy.spatial import cKDTree
D='work/';A=json.load(open(D+'places.json'));f=collections.defaultdict(list)
for x in A:
    p=re.sub(r'\W','',(x[6] or '').upper())
    if re.fullmatch(r'[TV]\d[A-Z](\d[A-Z]\d)?',p) and (p[0]=='T')==(x[5]=='AB') and (x[2] or 0)>.4:f[p[:3]].append((x[12],x[11],(x[4] or '').title()))
P=[(a,b,k) for k,v in f.items() if len(v)>=8 for a,b,_ in v];K=sorted({p[2] for p in P});ki={k:i for i,k in enumerate(K)}
X=np.array([[a*.62,b] for a,b,_ in P]);L=np.array([ki[p[2]] for p in P])
# Keep a point only when most of its neighbours share its area: removes mistyped codes.
_,nb=cKDTree(X).query(X,k=12);ok=(L[nb]==L[:,None]).mean(1)>=.6;print(len(P),ok.sum(),len(K),[K[i] for i in range(len(K)) if not (ok&(L==i)).any()])
X=X[ok];L=L[ok];cell=np.round(X*250).astype(int);_,ix=np.unique(np.c_[cell,L],axis=0,return_index=True)
X,L=X[ix],L[ix];r=np.random.default_rng(1);X=X+r.normal(0,1e-6,X.shape);print('sites',len(X))
v=shapely.voronoi_polygons(shapely.MultiPoint(X),extend_to=shapely.box(-90,47,-65,61));v=list(v.geoms);tr=shapely.STRtree(v);a,b=tr.query(shapely.points(X),predicate='within')
g=collections.defaultdict(list)
for i,j in zip(a,b):g[L[i]].append(v[j])
ids=sorted(g);U=[shapely.union_all(g[i]) for i in ids]
U=[shapely.transform(u,lambda c:np.c_[c[:,0]/.62,c[:,1]]) for u in U]
land={'T':shapely.from_wkb(open(D+'CA-AB.wkb','rb').read()).buffer(0),'V':shapely.from_wkb(open(D+'CA-BC.wkb','rb').read()).simplify(.02).buffer(0)}
out={}
U=list(shapely.coverage_simplify(np.array(U),.004))
for i,u in zip(ids,U):
    q=u.buffer(0).intersection(land[K[i][0]]);parts=[x for x in getattr(q,'geoms',[q]) if x.geom_type=='Polygon'];big=max(x.area for x in parts)
    out[K[i]]=[[[round(y,3),round(x,3)] for x,y in s.exterior.coords] for s in parts if s.area>big*.02]
js=json.dumps({'version':1,'areas':out},separators=(',',':'));open(D+'postal-shapes.json','w').write(js);print(len(out),len(js))
ar={}
for k in K:
    m=X[L==ki[k]]
    if not len(m):m=np.array([[a*.62,b] for a,b,_ in f[k]])
    w=[c for _,_,c in f[k] if c];ar[k]=[round(float(np.median(m[:,1])),4),round(float(np.median(m[:,0])/.62),4),collections.Counter(w).most_common(1)[0][0]]
json.dump(ar,open(D+'areas.json','w'));print(len(ar),[(k,ar[k]) for k in('T2G','T5J','V6B','V0N','T0A') if k in ar])
