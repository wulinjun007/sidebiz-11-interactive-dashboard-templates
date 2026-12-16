import fs from 'fs';
import '../engine.js';
const E=globalThis.DashEngine;
const base=fs.readFileSync('../samples/demo-sales.csv','utf8').trim().split('\n');const head=base[0],body=base.slice(1);
const out={engine_bytes:fs.statSync('../engine.js').size,runs:[]};
for(const n of [144,1000,10000,100000]){
 const lines=[head];for(let i=0;i<n;i++)lines.push(body[i%body.length]);const txt=lines.join('\n');
 const t=performance.now();const M=E.build(txt,'bench');const t1=performance.now();
 let svgBytes=0;for(const c of M.charts)svgBytes+=E.chartSVG(c,M.rows).length;const t2=performance.now();
 out.runs.push({rows:n,csv_kb:+(txt.length/1024).toFixed(0),build_ms:+(t1-t).toFixed(1),render4_ms:+(t2-t1).toFixed(1),svg_kb:+(svgBytes/1024).toFixed(1)});
}
fs.writeFileSync('t6_out.json',JSON.stringify(out,null,1));console.log(JSON.stringify(out));
