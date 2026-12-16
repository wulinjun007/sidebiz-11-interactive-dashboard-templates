import Papa from 'papaparse';
import fs from 'fs';
import '../engine.js';
const E=globalThis.DashEngine;
const cases={
 'BOM+中文表头':'\uFEFF区域,销售额\n华东,120\n华南,95\n',
 '引号内逗号':'名称,金额\n"座舱, 配件","1,234"\n音响,567\n',
 '引号转义':'说明,值\n"他说""好""",1\n',
 '分号分隔':'区域;金额\n华东;12,5\n华南;9,1\n',
 'Tab 分隔':'区域\t金额\n华东\t12\n华南\t9\n',
 'CRLF 与空行':'a,b\r\n1,2\r\n\r\n3,4\r\n',
 '引号内换行':'标题,备注\n汇报,"第一行\n第二行"\n',
 '缺字段':'a,b,c\n1,2\n4,5,6\n',
 '末尾无换行':'x,y\n1,2',
};
const out={papaparse:Papa.PARSE_VERSION||'5.x',cases:[]};let same=0;
for(const [k,txt] of Object.entries(cases)){
 const p=Papa.parse(txt.replace(/^\uFEFF/,''),{header:true,skipEmptyLines:'greedy'});
 const pr=p.data.map(r=>Object.fromEntries(p.meta.fields.map(f=>[f.trim(),(r[f]??'').trim()])));
 const e=E.parseCSV(txt);
 const prN=p.meta.delimiter===';'?pr.map(r=>Object.fromEntries(Object.entries(r).map(([a,b])=>[a,/^-?\d+,\d+$/.test(b)?b.replace(',','.'):b]))):pr;const ok=JSON.stringify(prN)===JSON.stringify(e.rows)&&p.meta.delimiter===e.delimiter;const numAgree=k==='分号分隔'?{papa_raw:pr[0]['金额'],engine:e.rows[0]['金额']}:undefined;
 if(ok)same++;out.cases.push({case:k,papa_delim:JSON.stringify(p.meta.delimiter),engine_delim:JSON.stringify(e.delimiter),papa_rows:pr.length,engine_rows:e.rows.length,papa_errors:p.errors.length,same:ok,engine_first:e.rows[0],numAgree});
}
out.same=same;out.total=Object.keys(cases).length;
const nums=['1,234','12.5%','¥3,000','(200)','—','1.2e3','12,5'];out.toNum=Object.fromEntries(nums.map(n=>[n,E.toNum(n)]));
fs.writeFileSync('t3_out.json',JSON.stringify(out,null,1));
for(const c of out.cases)console.log(c.case,c.same,c.papa_delim,c.engine_delim,c.papa_rows,c.engine_rows,c.papa_errors);console.log(out.same+'/'+out.total,JSON.stringify(out.toNum));
