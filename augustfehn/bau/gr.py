import json,os
Z='/home/claude/rundgang-3d/augustfehn/'; o={}; g=lambda p:os.path.getsize(p)
for n in('plan','vorschlag'):
    if os.path.exists(Z+n+'.json'): m=json.load(open(Z+n+'.json'))['material']; o[n]=sum(g(Z+n+e) for e in('.glb','.json','_tag.jpg','_lampe.jpg','_stimm.jpg'))+sum(g(Z+'tex/'+t+'.jpg') for t in {x['tex'] for x in m.values() if 'tex' in x})+(g(Z+'../himmel.jpg')+g(Z+'tex/backstein_hell.jpg') if n=='plan' else 0)
json.dump(o,open(Z+'groessen.json','w')); print(o)
