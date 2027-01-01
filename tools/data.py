"""Create a static numerical snapshot, never evaluate downloaded Javascript."""
import csv, io, json, re, sys, urllib.request
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
CSV='0dea45b3a48028f13737384ec870173b799ae418'
MODEL='0b9e9546eb96c369e20afc3f1f3d3677244130d9'
def source(name):
    if len(sys.argv)>1:
        return (Path(sys.argv[1])/name).read_text(encoding="utf-8-sig")
    base=f"TT2_CSV/{CSV}/csv" if name.endswith(".csv") else f"rawrzcookie.github.io/{MODEL}/javascripts"
    with urllib.request.urlopen("https://raw.githubusercontent.com/rawrzcookie/"+base+"/"+name,timeout=25) as res:
        return res.read().decode("utf-8-sig")
def table(name,key):
    return {r[key]:r for r in csv.DictReader(io.StringIO(source(name+".csv")))}
def obj(file,name):
    data=source(file+".js").split("const "+name+" =",1)[1].lstrip()
    return json.JSONDecoder().raw_decode(re.sub(r",(\s*[\]}])",r"\1",data))[0]
def num(s):
    if s in ("-","",None):return 0
    x=float(s.replace(",",""))
    return int(x) if x.is_integer() and x<1e12 else x
skills=table("SkillTreeInfo2.0","TalentID")
abilities=table("ActiveSkillInfo","ActiveSkillID")
gear=table("EquipmentSetInfo","EquipmentSet")
R=obj("reductions","reductions")
SR=obj("spells","spell_reductions")
baseline=obj("qol-baseline","baseline")
keys=['Gold Gun','Clan Ship','Shadow Clone','Pet','Heavenly Strike','Dagger','Fairy','HoG','Chesterson']
def ratios(r):return [r[k] or 0 for k in keys]
D=dict(csv=CSV,model=MODEL,keys=keys,skills=[],spells={},quality=baseline)
classes=["Knight","Pet","Warlord","Sorcerer","Rogue","Alchemist"]
for key,t in skills.items():
    n=int(t["MaxLevel"])
    assert len({t['S'+str(i)] for i in range(n)})==1
    costs=[0]
    for j in range(n):
        cost=int(t['Co'+str(j)])
        assert cost>0
        costs.append(costs[-1]+cost)
    assert t["TalentReq"]=="None" or t["TalentReq"] in skills
    item=dict(id=key,name=t["Name"],branch=classes.index(t["Class"]),tier=int(t["TierNum"]),
        req=int(t["SPReq"]),parent=t["TalentReq"],stage=int(t['S0']),max=n,cost=costs,r=ratios(R[key]))
    for col in "AB":
        item[col]=[0]+[num(t[col+str(i)]) for i in range(1,n+1)]
    if key=="TwilightGatheringMultiCastSkill":
        item['C']=[0]+[num(t['C'+str(i)]) for i in range(1,n+1)]
    D['skills'].append(item)
for key in SR:
    a=abilities[key]
    D["spells"][key]=dict(r=ratios(SR[key]),a=[num(a['A'+str(i)]) for i in range(40)])
D['rate']=[0]+[num(abilities['ShadowClone']['B'+str(i)]) for i in range(40)]
D['chance']=num(skills['CritSkillBoost']['BonusAmountD'])
D['chains']=[num(gear['Chains'][x+'2']) for x in ('Amount','Inc','Expo')]
D['treeBoost']=[num(gear[k]['Amount1']) for k in ('FairyKnight','FireKnight','ElectricWarlord','WaterSorcerer','EarthRogue','SteampunkKnight')]
D['cap']=sum(s['cost'][-1] for s in D['skills'])
assert len(skills)==72 and len(D['keys'])==9
target=ROOT/'src'/'data.json'
target.write_text(json.dumps(D,ensure_ascii=False,separators=(',',':'),allow_nan=False),encoding='utf8')
print('Skills',len(skills),'SP',D['cap'],'snapshot',target.name)
