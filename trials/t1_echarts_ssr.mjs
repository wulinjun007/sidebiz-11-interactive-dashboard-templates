import * as echarts from 'echarts';
import fs from 'fs';
const t0=performance.now();
const csv=fs.readFileSync('../samples/demo-sales.csv','utf8').trim().split('\n').map(l=>l.split(','));
const [h,...rows]=csv;
const months=[...new Set(rows.map(r=>r[0]))].sort();
const cats=[...new Set(rows.map(r=>r[2]))];
const sum=(f)=>rows.filter(f).reduce((s,r)=>s+ +r[3],0);
const series=cats.map(c=>({type:'line',name:c,data:months.map(m=>+sum(r=>r[0]===m&&r[2]===c).toFixed(1))}));
const out={echarts:echarts.version,charts:[]};
function render(name,option){const t=performance.now();const ch=echarts.init(null,null,{renderer:'svg',ssr:true,width:720,height:360});ch.setOption({animation:false,...option});const svg=ch.renderToSVGString();ch.dispose();
  fs.writeFileSync('out/'+name+'.svg',svg);out.charts.push({name,ms:+(performance.now()-t).toFixed(1),bytes:svg.length,hasTitle:svg.includes('<title')||svg.includes('aria-label')});}
fs.mkdirSync('out',{recursive:true});
render('t1-line',{aria:{enabled:true},legend:{data:cats},xAxis:{type:'category',data:months},yAxis:{type:'value'},series});
// 钻取：先按区域汇总，再筛选「华东」后的品类
const regions=[...new Set(rows.map(r=>r[1]))];
render('t1-bar-region',{aria:{enabled:true},xAxis:{type:'category',data:regions},yAxis:{type:'value'},series:[{type:'bar',data:regions.map(g=>+sum(r=>r[1]===g).toFixed(1))}]});
render('t1-drill-east',{aria:{enabled:true},dataset:[{source:[h,...rows.map(r=>[r[0],r[1],r[2],+r[3],+r[4]])]},{transform:{type:'filter',config:{dimension:'区域',value:'华东'}}}],xAxis:{type:'category'},yAxis:{},series:[{type:'bar',datasetIndex:1,encode:{x:'品类',y:'销售额（万元）'}}]});
const min=fs.statSync('node_modules/echarts/dist/echarts.min.js').size;
out.echarts_min_bytes=min;
out.total_ms=+(performance.now()-t0).toFixed(1);
fs.writeFileSync('t1_out.json',JSON.stringify(out,null,1));console.log(JSON.stringify(out));
