import { AVA } from '@antv/ava';
import fs from 'fs';
const out={ava:JSON.parse(fs.readFileSync('node_modules/@antv/ava/package.json','utf8')).version,steps:[]};
const t0=performance.now();
// 不提供任何真实密钥：baseURL 指向本机不存在的端口，只测本地能力
const ava=new AVA({llm:{model:'none',apiKey:'not-a-key',baseURL:'http://127.0.0.1:9/v1',maxRetries:0}});
async function step(name,fn){const t=performance.now();try{const r=await fn();out.steps.push({name,ok:true,ms:+(performance.now()-t).toFixed(0),result:r});}catch(e){out.steps.push({name,ok:false,ms:+(performance.now()-t).toFixed(0),error:String(e.message||e).slice(0,200)});}}
await step('source csv-file',async()=>{await ava.source({type:'csv-file',options:{path:'../samples/demo-sales.csv'}});return 'loaded';});
await step('schema',async()=>{const s=await ava.schema();return JSON.stringify(s).slice(0,300);});
await step('profile',async()=>{const p=await ava.profile();return JSON.stringify(p).slice(0,300);});
await step('recommend（需模型）',async()=>{const r=await ava.recommend({query:'各月销售额趋势',data:[{月份:'2026-01',销售额:647},{月份:'2026-02',销售额:700}]});return JSON.stringify(r).slice(0,200);});
out.total_ms=+(performance.now()-t0).toFixed(0);
fs.writeFileSync('t5_out.json',JSON.stringify(out,null,1));
for(const s of out.steps)console.log(s.name,s.ok,s.ms,(s.result||s.error||'').slice(0,220));
process.exit(0);
