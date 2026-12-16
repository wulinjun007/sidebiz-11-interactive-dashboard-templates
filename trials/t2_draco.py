import json, time, pandas as pd
from draco import Draco, dict_to_facts, answer_set_to_dict
from draco.schema import schema_from_dataframe
t0=time.time()
d=Draco()
cases=[
 ("demo-sales.csv",{"月份":"month","区域":"region","品类":"category","销售额（万元）":"revenue","订单数":"orders"},[["month","revenue"],["region","revenue"]]),
 ("demo-sprint.csv",{"迭代":"sprint","团队":"team","计划点数":"planned","完成点数":"done","缺陷数":"bugs"},[["sprint","done"],["planned","done"]]),
 ("demo-hmi-usability.csv",{"任务":"task","交互方式":"mode","完成率":"completion","平均用时（秒）":"seconds","错误次数":"errors","被试人数":"n"},[["task","completion"],["completion","seconds"]]),
]
out=[]
for fn,ren,pairs in cases:
  df=pd.read_csv("../samples/"+fn).rename(columns=ren)
  if "month" in df: df["month"]=pd.to_datetime(df["month"])
  facts=dict_to_facts(schema_from_dataframe(df))
  for pair0 in pairs:
   for agg in dict.fromkeys([None,"sum" if pair0[0] in ("month","region","sprint") else ("mean" if pair0[0]=="task" else None)]):
    if agg is None and pair0 is None: continue
    pair=pair0
    spec=facts+["entity(view,root,v0).","entity(mark,v0,m0)."]
    for i,f in enumerate(pair): spec+= [f"entity(encoding,m0,e{i}).", f"attribute((encoding,field),e{i},{f})."]
    if agg: spec+=[f"attribute((encoding,aggregate),e1,{agg})."]
    t=time.time(); recs=[]; seen=set()
    for model in d.complete_spec(spec, 8):
      sd=answer_set_to_dict(model.answer_set)
      v=sd["view"][0]; m=v["mark"][0]
      enc=[(e.get("channel"),e.get("field"),e.get("aggregate")) for e in m.get("encoding",[])]
      key=(m["type"],str(enc))
      if key in seen: continue
      seen.add(key); recs.append(dict(cost=model.cost[0], mark=m["type"], enc=enc))
    out.append(dict(file=fn, fields=pair, aggregate=agg, ms=round((time.time()-t)*1000), top=recs[:3]))
res=dict(draco="2.0.1", python="3.11", cases=out, total_s=round(time.time()-t0,2))
json.dump(res, open("t2_out.json","w"), ensure_ascii=False, indent=1)
for c in out: print(c["file"], c["fields"], c["aggregate"], c["ms"], [(r["mark"], r["cost"], r["enc"]) for r in c["top"]])
print(res["total_s"])
