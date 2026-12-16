import * as vl from 'vega-lite';
import * as vega from 'vega';
import fs from 'fs';
const t0=performance.now();
const txt=fs.readFileSync('../samples/demo-hmi-usability.csv','utf8');
const values=vega.read(txt,{type:'csv',parse:'auto'});
const spec={$schema:'https://vega.github.io/schema/vega-lite/v6.json',data:{values},width:520,height:260,
 params:[{name:'mode',select:{type:'point',fields:['交互方式']},bind:'legend'}],
 mark:'bar',encoding:{y:{field:'任务',type:'nominal',sort:'-x'},x:{aggregate:'mean',field:'平均用时（秒）',type:'quantitative'},color:{field:'交互方式',type:'nominal'},opacity:{condition:{param:'mode',value:1},value:0.25}}};
const t=performance.now();const compiled=vl.compile(spec).spec;const compileMs=performance.now()-t;
const view=new vega.View(vega.parse(compiled),{renderer:'none'});
const t2=performance.now();const svg=await view.toSVG();const renderMs=performance.now()-t2;
fs.mkdirSync('out',{recursive:true});fs.writeFileSync('out/t4-vegalite.svg',svg);
const out={vegalite:vl.version,vega:vega.version,rows:values.length,compile_ms:+compileMs.toFixed(1),render_ms:+renderMs.toFixed(1),svg_bytes:svg.length,signals:compiled.signals?.map(s=>s.name).slice(0,6),total_ms:+(performance.now()-t0).toFixed(1)};
fs.writeFileSync('t4_out.json',JSON.stringify(out,null,1));console.log(JSON.stringify(out));
