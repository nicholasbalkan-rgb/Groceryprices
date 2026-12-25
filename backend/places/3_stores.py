# Step 3: keep grocery stores, name chains the way flyers do, and drop duplicates.
import json,re,math,collections
D='work/'
A=json.load(open(D+'places.json'))
CH=[('Chalo FreshCo',r'chalo'),('FreshCo',r'\bfresh ?co\b'),('Calgary Co-op',r'calgary co-?op'),('Save-On-Foods',r'save[- ]?on[- ]?foods?'),('Real Canadian Superstore',r'canadian superstore|^superstore$'),('Your Independent Grocer',r'independent grocer'),('Wholesale Club and Club Entrepôt',r'(canadian )?wholesale club|^wholesale club'),('No Frills',r'no ?frills'),('Loblaws',r'loblaws?\b|city market'),('Extra Foods',r'extra foods'),('T&T Supermarket',r't ?& ?t super'),('Walmart',r'wal-?mart'),('Costco',r'costco'),('Safeway',r'safeway'),('Sobeys',r'sobeys'),('Thrifty Foods',r'thrifty foods'),('IGA',r'\biga\b'),('PriceSmart foods',r'price ?smart'),('Urban Fare',r'urban fare'),('Buy-Low Foods',r'buy[- ]?low'),('Nesters Market',r'nesters? market'),('Quality Foods',r'^quality foods'),('Country Grocer',r'country grocer'),('Fairway Markets',r'fairway market'),('AG Foods',r'\ba\.?g\.? foods'),('Tru Value Foods',r'tru ?value foods'),('SuperValu',r'super ?valu\b'),('Freshmart',r'^fresh ?mart'),('Family Foods',r'^(.* )?family foods'),("Askew's Foods",r'askew'),("Nature's Fare Markets",r"nature'?s fare"),('Community Natural Foods',r'community natural foods'),('Fruiticana',r'fruiticana'),('H Mart',r'^h[- ]?mart'),('Giant Tiger',r'giant tiger'),('M&M Food Market',r'm ?& ?m (food|meat)'),('Freson Bros.',r'freson'),('Bulk Barn',r'bulk barn'),('Choices Markets',r'^choices market'),('Whole Foods Market',r'^whole foods'),('Fresh St. Market',r'fresh st\.?'),('Sabzi Mandi',r'sabzi mandi'),('Quality Greens',r'quality greens'),('88 Supermarket',r'^88 super'),('Blush Lane',r'blush lane'),('Planet Organic',r'planet organic'),('Basha Foods International',r'basha'),('Italian Centre Shop',r'italian centre'),('Pomme Produce',r'pomme (natural|produce)'),('Greens Organic and Natural Market',r'^greens (organic|market)'),('The Root Cellar',r'root cellar'),('Urban Grocer',r'urban grocer'),('Shaganappi Mediterranean Market',r'shaganappi med'),('Co-op',r'\bco-?op\b.*(food|groc|market)|(food|groc|market).*\bco-?op\b'),
 ('London Drugs',r'^london drugs'),('Shoppers Drug Mart',r'shoppers drug|shoppers simply'),('Rexall',r'^rexall'),('Pharmasave',r'pharmasave'),('Dollarama',r'^dollarama')]
drug={'London Drugs','Shoppers Drug Mart','Rexall','Pharmasave'}
sub=re.compile(r'pharmac|gas\b|fuel|liquor|wine|beer|optic|vision|tire|hearing|photo|photo|clinic|medical|bakery|deli\b|floral|pickup|pick-up|auto|cannabis|insurance|travel|bank|financ|money|starbucks|head office|office|distribution|warehouse s|card ?lock|agro|c-?store|convenience|restaurant|cafe|kitchen|catering|joe fresh|test merchant|garden|beauty|walk-in|esso|petro|shell\b|bar\b|test\b|sushi|ltd\.? corporate|school|studio',re.I)
good=re.compile(r"grocer|market|\bmart\b|supermart|foods?\b|super ?(market|store|a\b|save)|\bproduce|bazaar|general store|halal|meats?\b|butcher|asian|oriental|indian|filipino|african|mexican|latin|persian|korean|chinese|spices?\b|farm",re.I)
types={'grocery_store','organic_grocery_store','international_grocery_store','wholesale_grocer','warehouse_club_store','farmers_market'}
bad=re.compile(r'7-?eleven|circle k|liquor|wine|beer|vape|smoke|tobacco|cannabis|gas\b|esso|petro|shell\b|husky|convenience|\bc-?store|confectionery|corner store|pharmac|drug|sears|zellers|target|winners|pizza|restaurant|cafe|coffee|catering|bistro|sushi|test merchant|supplement|vitamin|nutrition|popeye|herbal|wellness|hydropon|pet\b|pets\b|feed|floral|flower|scaffold|cold storage|depot|remed|natural health|health food|health store|to-go|jamaican|marketing|marketplace mall|mall\b|flea|night market|christmas|artisan|honey|jam\b|jams\b|eggs\b|ranch|products|processing|processor|services|solutions|technolog|recycl|bottle|video|massage|pepper palace|low carb|sausage house|pie co|association|centre for|distribut|import|export|wholesale|supply|supplies|\binc\b.*foods inc|manufactur|packag|consult|logistic|transport|trading|equipment|clothing|jewel|gift|antique|thrift|craft|books?|laundry|salon|spa\b|bakery|cheesecake|chocolat|candy|cake|donut|water\b|tea\b|kombucha|juice|instacart|delivery|meal|vending|marketing|agency|headquarter|head office|office|real estate|society|church|food bank|online|crossfit|gym|fitness|music|theatre|parking|hotel|motel|campground|electronics|cell|phone|computer|print|dental|clinic|medical|rental|auto|car wash|equine|tire',re.I)
def km(a,b):
    r=math.pi/180;h=math.sin((b[0]-a[0])*r/2)**2+math.cos(a[0]*r)*math.cos(b[0]*r)*math.sin((b[1]-a[1])*r/2)**2;return 12742*math.asin(math.sqrt(h))
out=[]
for n,b,c,ad,city,pr,pc,st,bc,ty,h,la,ln,src in A:
    if not n or st=='permanently_closed':continue
    k=re.sub(r"[’`]","'",n).lower();B=(b or '').lower();h=h or []
    shop=any(w in h for w in('shopping','retail')) or 'store' in str(ty) or 'market' in str(ty) or 'pharmacy' in str(ty) or ty in types
    chain=next((x for x,r in CH if re.search(r,k)),None)
    if chain:
        if (c or 0)<.6 or not shop:continue
        if sub.search(k) and not(chain in drug and re.search('pharm',k) and not re.search('clinic|office|beauty',k)):continue
        if chain=='Co-op' and 'calgary' in (city or '').lower():chain='Calgary Co-op'
        if chain in('Family Foods','Loblaws','Quality Foods') and ty not in types:continue
        name=chain
    else:
        if ty not in types or (c or 0)<.75 or bad.search(k) or len(n)>60 or not good.search(k):continue
        name=re.sub(r'\s+',' ',n).strip()
    out.append([name,re.sub(r'\s+',' ',(ad or '')).strip()[:70],(city or '').title().replace("'S","'s"),pr,re.sub(r'\W','',(pc or '').upper())[:3],la,ln,c or 0,bool(chain),'market' if ty=='farmers_market' else 'drug' if chain in drug else 'store'])
for ch,bs in json.load(open('backend/places/directory.json')).items():
    nm={'Wholesale Club':'Wholesale Club and Club Entrepôt','IGA BC':'IGA'}.get(ch,ch)
    for _,ad,city,pr,la,ln in bs:
        if pr in('AB','BC'):out.append([nm,ad,city,pr,'',la,ln,1.5,True,'store'])
out.sort(key=lambda x:-x[7])
key=lambda s:re.sub(r'\b(the|ltd|inc|market|store|foods?|grocery|supermarket|and|calgary|edmonton|vancouver)\b|\W','',s.lower())
grid=collections.defaultdict(list);keep=[]
for x in out:
    c=(int(x[5]*50),int(x[6]*50));dup=None
    for i in range(-3,4):
        for j in range(-4,5):
            for y in grid[c[0]+i,c[1]+j]:
                d=km(x[5:7],y[5:7]);num=re.match(r'\d+',x[1]);same=x[0]==y[0] or(key(x[0]) and key(x[0])==key(y[0]))
                if same and d<(.45 if x[8] else .8) or (d<.06 and num and y[1].startswith(num.group()+' ') and not(x[8] and y[8])) or (same and x[8] and d<6 and num and y[1].startswith(num.group()+' ')):dup=y
    if dup:
        if not dup[4]:dup[4]=x[4]
        if not re.match(r'\d',dup[1]) and re.match(r'\d',x[1]):dup[1]=x[1]
        continue
    keep.append(x);grid[c].append(x)
json.dump(keep,open(D+'stores.json','w'))
print(len(out),len(keep),collections.Counter(x[3] for x in keep),collections.Counter(x[9] for x in keep))
C=collections.Counter(x[0] for x in keep if x[8]);print(C.most_common())
import random;random.seed(3);I=[x for x in keep if not x[8]];print(len(I));print(' | '.join(x[0]+' ('+x[2]+')' for x in random.sample(I,90)))
