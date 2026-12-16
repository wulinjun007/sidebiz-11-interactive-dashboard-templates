/* DashEngine · 单文件汇报页引擎（无依赖，MIT 风格自写代码）· 方向 11 */
(function(G){
'use strict';
var PAL=['#e3b23c','#efe6cf','#7f9cc8','#c9785b','#9fbf8f','#d7c08a'];
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
/* ---------- CSV ---------- */
function detectDelim(text){var line='',q=false;for(var i=0;i<text.length;i++){var c=text[i];if(c==='"')q=!q;if(!q&&(c==='\n'||c==='\r'))break;line+=q?'':c;}
 var best=',',n=-1;[',',';','\t','|'].forEach(function(d){var k=line.split(d).length-1;if(k>n){n=k;best=d;}});return best;}
function parseCSV(text,delim){text=String(text||'').replace(/^\uFEFF/,'');var d=delim||detectDelim(text);var rows=[],row=[],f='',q=false,i=0,c;
 while(i<text.length){c=text[i];
  if(q){if(c==='"'){if(text[i+1]==='"'){f+='"';i+=2;continue;}q=false;i++;continue;}f+=c;i++;continue;}
  if(c==='"'&&f===''){q=true;i++;continue;}
  if(c===d){row.push(f);f='';i++;continue;}
  if(c==='\r'){i++;continue;}
  if(c==='\n'){row.push(f);rows.push(row);row=[];f='';i++;continue;}
  f+=c;i++;}
 if(f!==''||row.length){row.push(f);rows.push(row);}
 rows=rows.filter(function(r){return r.some(function(x){return String(x).trim()!=='';});});
 var header=(rows.shift()||[]).map(function(h,k){h=String(h).trim();return h||('列'+(k+1));});
 var seen={};header=header.map(function(h){if(seen[h]){seen[h]++;return h+'_'+seen[h];}seen[h]=1;return h;});
 var dec=d===';';return {delimiter:d,decimalComma:dec,header:header,rows:rows.map(function(r){var o={};header.forEach(function(h,k){var v=r[k]==null?'':String(r[k]).trim();if(dec&&/^-?\d{1,3}(\.\d{3})*,\d+$|^-?\d+,\d+$/.test(v))v=v.replace(/\./g,'').replace(',','.');o[h]=v;});return o;})};}
function toNum(s){if(typeof s==='number')return s;s=String(s).trim();if(!s)return NaN;var pct=/%$/.test(s);
 s=s.replace(/[,，\s¥￥$€]/g,'').replace(/%$/,'').replace(/^\((.*)\)$/,'-$1');if(!/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(s))return NaN;var v=parseFloat(s);return pct?v/100:v;}
var TIME_RE=/^(\d{4}[-\/.]\d{1,2}([-\/.]\d{1,2})?|\d{4}年\d{1,2}月(\d{1,2}日)?|\d{4}[-\s]?Q[1-4]|\d{4})$/i,SEQ_RE=/^(S|Sprint\s?|V|R|W|第)\d{1,3}(期|周|轮|天)?$/i;
function timeKey(s){s=String(s);if(SEQ_RE.test(s))return +s.match(/\d+/)[0];var m=s.match(/(\d{4})\D*(\d{1,2})?\D*(\d{1,2})?/);if(/Q([1-4])/i.test(s))return +s.match(/\d{4}/)[0]*100+(+s.match(/Q([1-4])/i)[1])*3;return m?(+m[1])*10000+(+(m[2]||0))*100+(+(m[3]||0)):0;}
function natCmp(a,b){return String(a).localeCompare(String(b),'zh-CN',{numeric:true});}
function infer(p){var n=p.rows.length;return p.header.map(function(h){
 var vals=p.rows.map(function(r){return r[h];}).filter(function(v){return v!=='';});var u={};vals.forEach(function(v){u[v]=1;});var uniq=Object.keys(u).length;
 var numOk=vals.filter(function(v){return !isNaN(toNum(v));}).length,timeOk=vals.filter(function(v){return TIME_RE.test(v)||SEQ_RE.test(v);}).length;
 var type;if(vals.length&&timeOk/vals.length>=0.9&&!(uniq===vals.length&&/^\d{4}$/.test(vals[0])&&n>40))type='time';
 else if(vals.length&&numOk/vals.length>=0.9)type='num';else if(uniq<=Math.max(30,n*0.05)&&uniq<n)type='cat';else type='text';
 if(type==='num'&&uniq<=8&&vals.every(function(v){return /^\d+$/.test(v);})&&/(编号|ID|id|序号|年级)$/.test(h))type='cat';
 var avg=/率|均|平均|占比|比例|%|分数|评分|满意|人数|样本量|被试|单价/.test(h)||(type==='num'&&vals.every(function(v){var x=toNum(v);return x>=0&&x<=1;}));
 var cv=0;if(type==='num'){var xs=vals.map(toNum).filter(function(x){return !isNaN(x);}),mu=xs.reduce(function(a,b){return a+b;},0)/(xs.length||1);cv=mu?Math.sqrt(xs.reduce(function(a,b){return a+(b-mu)*(b-mu);},0)/(xs.length||1))/Math.abs(mu):0;}
 var al=vals.reduce(function(a,v){return a+String(v).length;},0)/(vals.length||1);
 return {name:h,type:type,uniq:uniq,missing:n-vals.length,agg:type==='num'?(avg?'mean':'sum'):null,cv:+cv.toFixed(3),avgLen:+al.toFixed(1)};});}
/* ---------- 推荐 ---------- */
function recommend(schema){
 var T=schema.filter(function(c){return c.type==='time';}),N=schema.filter(function(c){return c.type==='num';}),
     K=schema.filter(function(c){return c.type==='cat'&&c.uniq>=2;}).sort(function(a,b){return a.uniq-b.uniq;});
 var cands=[];var m0=N[0],m1=N[1]||N[0];
 if(T[0]&&m0)cands.push({type:'line',x:T[0].name,y:m0.name,agg:m0.agg,color:(K[0]&&K[0].uniq<=5)?K[0].name:null,score:.92,why:'有时间列「'+T[0].name+'」和数值列：看趋势用折线'+(K[0]&&K[0].uniq<=5?'，按「'+K[0].name+'」分线':'')});
 var kb=K.filter(function(k){return k.uniq<=15;});
 if(kb[0]&&m0){var long=kb[0].uniq>6||kb[0].avgLen>5;cands.push({type:long?'hbar':'bar',x:kb[0].name,y:m0.name,agg:m0.agg,color:null,score:.88,why:'「'+kb[0].name+'」有 '+kb[0].uniq+' 个类别：比较大小用'+(long?'横向条形图（类别多，标签放得下）':'柱状图')});}
 var sm=N.filter(function(c){return c.agg==='sum'&&c.cv>0.05;}).sort(function(a,b){return b.cv-a.cv;})[0];if(kb[1]&&sm&&kb[1].uniq<=6)cands.push({type:'stack',x:kb[0].name,y:sm.name,agg:'sum',color:kb[1].name,score:.78,why:'两个类别列：用堆叠柱看「'+kb[0].name+'」内部的「'+kb[1].name+'」构成'});
 if(kb[0]&&m0&&m0.agg==='sum'&&kb[0].uniq<=6)cands.push({type:'donut',x:(kb[1]&&kb[1].uniq<=6?kb[1]:kb[0]).name,y:m0.name,agg:'sum',color:null,score:.62,why:'可加总的数值、类别不超过 6 个：可以看占比（环形图）'});
 if(N.length>=2)cands.push({type:'scatter',x:N[0].name,y:N[1].name,agg:null,color:(kb[0]&&kb[0].uniq<=6)?kb[0].name:null,score:.7,why:'两个数值列：看「'+N[0].name+'」与「'+N[1].name+'」的关系用散点（只看关系，不代表因果）'});
 var k2=kb[1]||kb[0];if(!T[0]&&k2&&N.length>=2&&k2.uniq<=15){var l2=k2.uniq>6||k2.avgLen>5;cands.push({type:l2?'hbar':'bar',x:k2.name,y:N[1].name,agg:N[1].agg,color:null,score:.6,why:'第二个数值「'+N[1].name+'」按「'+k2.name+'」比较'+(l2?'（标签较长，用横向条形图）':'')});}
 var seen={},out=[];cands.sort(function(a,b){return b.score-a.score;}).forEach(function(c){var k=c.type+c.x+c.y;if(!seen[k]){seen[k]=1;out.push(c);}});
 return {charts:out.slice(0,4),kpis:N.slice(0,4).map(function(c){return {col:c.name,agg:c.agg};}),filters:K.filter(function(k){return k.uniq<=12;}).slice(0,3).map(function(k){return k.name;}),alts:out};}
function build(csvText,title,opts){var p=parseCSV(csvText);var s=infer(p);var r=recommend(s);
 return {v:1,title:title||'数据汇报',sample:!!(opts&&opts.sample),source:(opts&&opts.source)||'',header:p.header,rows:p.rows,schema:s,charts:r.charts,kpis:r.kpis,filters:r.filters,delimiter:p.delimiter};}
/* ---------- 聚合 ---------- */
function agg(rows,key,val,how,color){var g={};rows.forEach(function(r){var k=r[key],c=color?r[color]:'_';var v=toNum(r[val]);if(isNaN(v)&&how!=='count')return;
 g[k]=g[k]||{};var o=g[k][c]=g[k][c]||{s:0,n:0};o.s+=isNaN(v)?0:v;o.n++;});
 var keys=Object.keys(g),cols={};keys.forEach(function(k){Object.keys(g[k]).forEach(function(c){cols[c]=1;});});
 return {keys:keys,series:Object.keys(cols).sort(natCmp),get:function(k,c){var o=g[k]&&g[k][c];if(!o)return null;return how==='mean'?o.s/o.n:how==='count'?o.n:o.s;}};}
function fmt(v){if(v==null||isNaN(v))return '—';var a=Math.abs(v);if(a>0&&a<1)return (v*100).toFixed(1)+'%';if(a>=1e8)return (v/1e8).toFixed(2)+'亿';if(a>=1e4)return (v/1e4).toFixed(1)+'万';return a>=100?Math.round(v).toLocaleString('zh-CN'):(+v.toFixed(2)).toLocaleString('zh-CN');}
function axf(max){return max<=1?function(v){return Math.round(v*100)+'%';}:fmt;}
function nice(max){if(max<=0)return 1;var e=Math.pow(10,Math.floor(Math.log10(max))),m=max/e;return (m<=1?1:m<=2?2:m<=5?5:10)*e;}
/* ---------- SVG 图表 ---------- */
function chartSVG(c,rows,W,H){W=W||560;H=H||300;var P={l:56,r:16,t:(c.color&&c.type!=='donut')?34:14,b:44};var iw=W-P.l-P.r,ih=H-P.t-P.b;
 var g=['<svg viewBox="0 0 '+W+' '+H+'" class="dz-svg" role="img" aria-label="'+esc(label(c))+'">'];
 if(!rows.length){return g.concat(['<text x="'+W/2+'" y="'+H/2+'" text-anchor="middle" class="dz-ax">筛选后没有数据</text></svg>']).join('');}
 if(c.type==='donut'){var a=agg(rows,c.x,c.y,'sum');var ks=a.keys.sort(natCmp),tot=0;ks.forEach(function(k){tot+=a.get(k,'_')||0;});var ang=-Math.PI/2,cx=W*0.36,cy=H/2,R=Math.min(ih,iw)/2*0.95,r0=R*0.58;
  ks.forEach(function(k,i){var v=a.get(k,'_')||0,da=tot?v/tot*Math.PI*2:0,a1=ang+da;var lg=da>Math.PI?1:0;
   var p=function(rr,t){return (cx+rr*Math.cos(t)).toFixed(1)+' '+(cy+rr*Math.sin(t)).toFixed(1);};
   g.push('<path class="dz-hit" tabindex="0" role="button" data-k="'+esc(k)+'" d="M'+p(R,ang)+' A'+R+' '+R+' 0 '+lg+' 1 '+p(R,a1-1e-4)+' L'+p(r0,a1-1e-4)+' A'+r0+' '+r0+' 0 '+lg+' 0 '+p(r0,ang)+'Z" fill="'+PAL[i%PAL.length]+'"><title>'+esc(k)+'：'+fmt(v)+'（'+(tot?(v/tot*100).toFixed(1):0)+'%）</title></path>');ang=a1;
   g.push('<rect x="'+(W*0.68)+'" y="'+(P.t+10+i*24)+'" width="12" height="12" fill="'+PAL[i%PAL.length]+'"/><text x="'+(W*0.68+18)+'" y="'+(P.t+21+i*24)+'" class="dz-lg">'+esc(k)+' '+(tot?(v/tot*100).toFixed(0):0)+'%</text>');});
  g.push('<text x="'+cx+'" y="'+(cy+5)+'" text-anchor="middle" class="dz-big">'+fmt(tot)+'</text></svg>');return g.join('');}
 if(c.type==='scatter'){var pts=rows.map(function(r){return [toNum(r[c.x]),toNum(r[c.y]),c.color?r[c.color]:''];}).filter(function(p){return !isNaN(p[0])&&!isNaN(p[1]);});
  function dom(a){var mn=Math.min.apply(0,a),mx=Math.max.apply(0,a),span=(mx-mn)||Math.abs(mx)||1;var st=nice(span/4),lo=Math.floor(mn/st)*st,hi;while(true){hi=lo+4*st;if(hi>=mx)break;st=nice(st*1.01);lo=Math.floor(mn/st)*st;}if(mn>=0&&lo<0)lo=0;hi=lo+4*st;if(mx<=1&&mn>=0&&hi>1){lo=Math.max(0,1-4*st);if(lo>mn){lo=0;st=nice(.25);}hi=lo+4*st;}return [lo,hi];}
  var dx=dom(pts.map(function(p){return p[0];})),dy=dom(pts.map(function(p){return p[1];}));var x0=dx[0],xm=dx[1],y0=dy[0],ym=dy[1];var FX=axf(xm);var cs=c.color?Object.keys(pts.reduce(function(o,p){o[p[2]]=1;return o;},{})).sort(natCmp):[''];
  axes(g,P,iw,ih,ym,c.y,y0);for(var t=0;t<=4;t++){var xv=x0+(xm-x0)*t/4;g.push('<text x="'+(P.l+iw*t/4)+'" y="'+(P.t+ih+18)+'" text-anchor="middle" class="dz-ax">'+FX(xv)+'</text>');}
  g.push('<text x="'+(P.l+4)+'" y="'+(P.t+12)+'" class="dz-ax">↑ '+esc(c.y)+'</text>');
  g.push('<text x="'+(P.l+iw)+'" y="'+(H-6)+'" text-anchor="end" class="dz-ax">'+esc(c.x)+' →</text>');
  pts.forEach(function(p){var i=cs.indexOf(p[2]);g.push('<circle class="dz-dot" cx="'+(P.l+(p[0]-x0)/(xm-x0)*iw).toFixed(1)+'" cy="'+(P.t+ih-(p[1]-y0)/(ym-y0)*ih).toFixed(1)+'" r="5" fill="'+PAL[i%PAL.length]+'" fill-opacity=".85"><title>'+esc(p[2]?p[2]+' · ':'')+esc(c.x)+' '+fmt(p[0])+'，'+esc(c.y)+' '+fmt(p[1])+'</title></circle>');});
  legend(g,cs,W,P);g.push('</svg>');return g.join('');}
 var A=agg(rows,c.x,c.y,c.agg||'sum',c.color);var keys=A.keys.slice();
 if(c.type==='line')keys.sort(function(a,b){return timeKey(a)-timeKey(b)||natCmp(a,b);});else if(c.type==='bar'||c.type==='stack'){if(/^(S|Q|第|V|R)?\d/.test(keys[0]||''))keys.sort(natCmp);else keys.sort(function(a,b){return tot(b)-tot(a);});}else keys.sort(function(a,b){return tot(b)-tot(a);});
 function tot(k){return A.series.reduce(function(s,c2){return s+(A.get(k,c2)||0);},0);}
 var ser=A.series;var vmax=0;keys.forEach(function(k){if(c.type==='stack')vmax=Math.max(vmax,tot(k));else ser.forEach(function(s){vmax=Math.max(vmax,A.get(k,s)||0);});});var ym2=nice(vmax*1.05);
 if(c.type==='hbar'){P.l=Math.min(150,12+Math.max.apply(0,keys.map(function(k){return String(k).length;}))*13);iw=W-P.l-P.r;var bh=ih/keys.length;
  for(var t2=0;t2<=4;t2++){var xx=P.l+iw*t2/4;g.push('<line x1="'+xx+'" x2="'+xx+'" y1="'+P.t+'" y2="'+(P.t+ih)+'" class="dz-grid"/><text x="'+xx+'" y="'+(P.t+ih+18)+'" text-anchor="middle" class="dz-ax">'+axf(ym2)(ym2*t2/4)+'</text>');}
  keys.forEach(function(k,i){var v=A.get(k,'_')||0,y=P.t+i*bh+bh*0.18;g.push('<g class="dz-hit" tabindex="0" role="button" data-k="'+esc(k)+'"><rect x="'+P.l+'" y="'+y.toFixed(1)+'" width="'+(v/ym2*iw).toFixed(1)+'" height="'+(bh*0.64).toFixed(1)+'" fill="'+PAL[0]+'"/><text x="'+(P.l-8)+'" y="'+(y+bh*0.42).toFixed(1)+'" text-anchor="end" class="dz-ax">'+esc(k)+'</text><text x="'+(P.l+v/ym2*iw+6).toFixed(1)+'" y="'+(y+bh*0.42).toFixed(1)+'" class="dz-val">'+fmt(v)+'</text><title>'+esc(k)+'：'+fmt(v)+'</title></g>');});
  g.push('<text x="'+(P.l+iw)+'" y="'+(H-6)+'" text-anchor="end" class="dz-ax">'+esc(c.y)+(c.agg==='mean'?'（平均）':'（合计）')+'</text></svg>');return g.join('');}
 axes(g,P,iw,ih,ym2,c.y+(c.agg==='mean'?'（平均）':'（合计）'));var bw=iw/keys.length,step=Math.ceil(keys.length/10);
 keys.forEach(function(k,i){if(i%step===0)g.push('<text x="'+(P.l+bw*(i+.5)).toFixed(1)+'" y="'+(P.t+ih+18)+'" text-anchor="middle" class="dz-ax">'+esc(shortK(k))+'</text>');});
 if(c.type==='line'){ser.forEach(function(s,si){var d='';keys.forEach(function(k,i){var v=A.get(k,s);if(v==null)return;d+=(d?'L':'M')+(P.l+bw*(i+.5)).toFixed(1)+' '+(P.t+ih-v/ym2*ih).toFixed(1);});
   g.push('<path d="'+d+'" fill="none" stroke="'+PAL[si%PAL.length]+'" stroke-width="2.6"/>');
   keys.forEach(function(k,i){var v=A.get(k,s);if(v==null)return;g.push('<circle class="dz-hit" data-k="'+esc(k)+'" cx="'+(P.l+bw*(i+.5)).toFixed(1)+'" cy="'+(P.t+ih-v/ym2*ih).toFixed(1)+'" r="4" fill="'+PAL[si%PAL.length]+'"><title>'+esc(k)+(s!=='_'?' · '+esc(s):'')+'：'+fmt(v)+'</title></circle>');});});
  legend(g,ser,W,P);}
 else{keys.forEach(function(k,i){var x=P.l+bw*i+bw*0.16,w=bw*0.68;
   if(c.type==='stack'){var acc=0;ser.forEach(function(s,si){var v=A.get(k,s)||0;var h=v/ym2*ih;g.push('<rect class="dz-hit" data-k="'+esc(k)+'" x="'+x.toFixed(1)+'" y="'+(P.t+ih-acc-h).toFixed(1)+'" width="'+w.toFixed(1)+'" height="'+h.toFixed(1)+'" fill="'+PAL[si%PAL.length]+'"><title>'+esc(k)+' · '+esc(s)+'：'+fmt(v)+'</title></rect>');acc+=h;});}
   else{var v=A.get(k,'_')||0,h=v/ym2*ih;g.push('<g class="dz-hit" tabindex="0" role="button" data-k="'+esc(k)+'"><rect x="'+x.toFixed(1)+'" y="'+(P.t+ih-h).toFixed(1)+'" width="'+w.toFixed(1)+'" height="'+h.toFixed(1)+'" fill="'+PAL[0]+'"/>'+(keys.length<=12?'<text x="'+(x+w/2).toFixed(1)+'" y="'+(P.t+ih-h-5).toFixed(1)+'" text-anchor="middle" class="dz-val">'+fmt(v)+'</text>':'')+'<title>'+esc(k)+'：'+fmt(v)+'</title></g>');}});
  if(c.type==='stack')legend(g,ser,W,P);}
 g.push('</svg>');return g.join('');}
function shortK(k){k=String(k);return /^\d{4}-\d{2}$/.test(k)?k.slice(5)+'月':k.length>6?k.slice(0,5)+'…':k;}
function axes(g,P,iw,ih,ym,lab,y0){y0=y0||0;var F=axf(ym);for(var t=0;t<=4;t++){var y=P.t+ih-ih*t/4;g.push('<line x1="'+P.l+'" x2="'+(P.l+iw)+'" y1="'+y+'" y2="'+y+'" class="dz-grid"/><text x="'+(P.l-8)+'" y="'+(y+4)+'" text-anchor="end" class="dz-ax">'+F(y0+(ym-y0)*t/4)+'</text>');}
 g.push('<text x="'+P.l+'" y="'+(P.t-2)+'" class="dz-ax" dy="-2"></text>');}
function legend(g,ser,W,P){if(ser.length<2||ser[0]==='_')return;var x=P.l;ser.slice(0,6).forEach(function(s,i){g.push('<rect x="'+x+'" y="6" width="10" height="10" fill="'+PAL[i%PAL.length]+'"/><text x="'+(x+14)+'" y="15" class="dz-lg">'+esc(s)+'</text>');x+=24+String(s).length*12;});}
var TN={line:'折线图',bar:'柱状图',hbar:'横向条形图',stack:'堆叠柱状图',donut:'环形图',scatter:'散点图'};
function label(c){return c.type==='scatter'?c.x+' × '+c.y:(c.y+(c.agg==='mean'?'平均':'')+' · 按'+c.x+(c.color?'、'+c.color:''));}
/* ---------- 描述性事实 ---------- */
function facts(c,rows){if(!rows.length)return [];if(c.type==='scatter'){var pts=rows.map(function(r){return [toNum(r[c.x]),toNum(r[c.y])];}).filter(function(p){return !isNaN(p[0])&&!isNaN(p[1]);});var n=pts.length;if(n<3)return [];
  var mx=pts.reduce(function(s,p){return s+p[0];},0)/n,my=pts.reduce(function(s,p){return s+p[1];},0)/n,sxy=0,sx=0,sy=0;pts.forEach(function(p){sxy+=(p[0]-mx)*(p[1]-my);sx+=(p[0]-mx)*(p[0]-mx);sy+=(p[1]-my)*(p[1]-my);});var r=sxy/Math.sqrt(sx*sy||1);
  return [n+' 个数据点','相关系数 r = '+r.toFixed(2)+'（'+(Math.abs(r)<.3?'弱':Math.abs(r)<.7?'中等':'强')+(r<0?'负':'正')+'相关；相关不等于因果）'];}
 var A=agg(rows,c.x,c.y,c.agg||'sum',null);var ks=A.keys.slice(),vs=ks.map(function(k){return A.get(k,'_')||0;});var tot=vs.reduce(function(a,b){return a+b;},0);
 var iMax=vs.indexOf(Math.max.apply(0,vs)),iMin=vs.indexOf(Math.min.apply(0,vs));var w=c.agg==='mean'?'平均':'合计';var out=[w+'最高：'+ks[iMax]+'（'+fmt(vs[iMax])+'）',w+'最低：'+ks[iMin]+'（'+fmt(vs[iMin])+'）'];
 if(c.type==='line'){var o=ks.map(function(k,i){return [k,vs[i]];}).sort(function(a,b){return timeKey(a[0])-timeKey(b[0]);});var f=o[0],l=o[o.length-1];if(f[1])out.push('从 '+f[0]+' 到 '+l[0]+'：'+(l[1]>=f[1]?'+':'')+((l[1]/f[1]-1)*100).toFixed(1)+'%');}
 else if(c.agg!=='mean'&&tot)out.push('第一名占合计 '+(vs[iMax]/tot*100).toFixed(1)+'%');return out;}
function kpiVal(k,rows){var v=rows.map(function(r){return toNum(r[k.col]);}).filter(function(x){return !isNaN(x);});if(!v.length)return null;var s=v.reduce(function(a,b){return a+b;},0);return k.agg==='mean'?s/v.length:s;}
/* ---------- 挂载 ---------- */
function mount(el,M,opt){opt=opt||{};var st={f:{},path:[]};
 function cur(){return M.rows.filter(function(r){for(var k in st.f){if(st.f[k]&&st.f[k].length&&st.f[k].indexOf(r[k])<0)return false;}for(var i=0;i<st.path.length;i++){if(r[st.path[i].col]!==st.path[i].val)return false;}return true;});}
 function vals(col){var u={};M.rows.forEach(function(r){u[r[col]]=1;});return Object.keys(u).sort(natCmp);}
 function draw(){var rows=cur();var h=[];
  h.push('<div class="dz-head"><div><h2 class="dz-title">'+esc(M.title)+'</h2><p class="dz-meta" aria-live="polite">'+(M.sample?'<span class="dz-sample">示例数据 · 虚构</span>':'')+'当前 '+rows.length+' / '+M.rows.length+' 行'+(M.source&&!M.sample?' · '+esc(M.source):'')+'</p></div><div class="dz-acts">'+(opt.noStory?'':'<button class="dz-btn" data-act="story">▶ 讲述模式</button>')+'</div></div>');
  if(M.filters.length)h.push('<div class="dz-filters">'+M.filters.map(function(col){var sel=st.f[col]||[];return '<div class="dz-fg"><span class="dz-fl">'+esc(col)+'</span>'+vals(col).map(function(v){return '<button class="dz-chip'+(sel.indexOf(v)>=0?' on':'')+'" data-col="'+esc(col)+'" data-v="'+esc(v)+'" aria-pressed="'+(sel.indexOf(v)>=0)+'">'+esc(v)+'</button>';}).join('')+'</div>';}).join('')+'</div>');
  h.push('<div class="dz-crumb"><button class="dz-link" data-act="root">全部</button>'+st.path.map(function(p,i){return ' › <button class="dz-link" data-act="up" data-i="'+i+'">'+esc(p.col)+'：'+esc(p.val)+'</button>';}).join('')+(st.path.length?'<span class="dz-hint">点「全部」回到总览</span>':'<span class="dz-hint">点击柱子 / 扇区 / 折线点可以钻取</span>')+'</div>');
  h.push('<div class="dz-kpis">'+M.kpis.map(function(k){return '<div class="dz-kpi"><b>'+fmt(kpiVal(k,rows))+'</b><span>'+esc(k.col)+(k.agg==='mean'?'（平均）':'（合计）')+'</span></div>';}).join('')+'</div>');
  h.push('<div class="dz-grid">'+M.charts.map(function(c,i){var F=facts(c,rows);return '<figure class="dz-card" data-i="'+i+'"><figcaption><b>'+esc(label(c))+'</b><span class="dz-type">'+TN[c.type]+'</span></figcaption>'+chartSVG(c,rows)+(F.length?'<ul class="dz-facts">'+F.map(function(x){return '<li>'+esc(x)+'</li>';}).join('')+'</ul>':'')+'</figure>';}).join('')+'</div>');
  el.innerHTML=h.join('');}
 el.addEventListener('click',function(e){var b=e.target.closest('[data-act],[data-col],.dz-hit');if(!b||!el.contains(b))return;
  if(b.dataset.col){var col=b.dataset.col,v=b.dataset.v,a=st.f[col]=st.f[col]||[];var i=a.indexOf(v);if(i>=0)a.splice(i,1);else a.push(v);draw();return;}
  var act=b.dataset.act;if(act==='root'){st.path=[];draw();return;}if(act==='up'){st.path=st.path.slice(0,+b.dataset.i+1);draw();return;}
  if(act==='story'){story(M,cur());return;}
  if(b.classList.contains('dz-hit')){var card=b.closest('.dz-card');var c=M.charts[+card.dataset.i];if(c&&c.type!=='scatter'){var k=b.getAttribute('data-k');if(!st.path.some(function(p){return p.col===c.x;})){st.path.push({col:c.x,val:k});draw();}}}});
 el.addEventListener('keydown',function(e){if((e.key==='Enter'||e.key===' ')&&e.target.classList&&e.target.classList.contains('dz-hit')){e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}));}});
 draw();return {redraw:draw,state:st,rows:cur};}
/* ---------- 讲述模式（16:9） ---------- */
function story(M,rows){var slides=[];
 slides.push('<div class="st-cover"><p class="st-k">'+(M.sample?'示例数据 · 虚构':'数据汇报')+'</p><h1>'+esc(M.title)+'</h1><p>'+rows.length+' 行 · '+M.header.length+' 列 · '+M.charts.length+' 张图</p></div>');
 slides.push('<div class="st-kpis">'+M.kpis.map(function(k){return '<div><b>'+fmt(kpiVal(k,rows))+'</b><span>'+esc(k.col)+(k.agg==='mean'?'（平均）':'（合计）')+'</span></div>';}).join('')+'</div>');
 M.charts.forEach(function(c){var F=facts(c,rows);slides.push('<div class="st-chart"><h2>'+esc(label(c))+'</h2><div class="st-body">'+chartSVG(c,rows,800,430)+'<ul>'+F.map(function(x){return '<li>'+esc(x)+'</li>';}).join('')+'<li class="st-note">以上为数据的描述性事实，不代表业务结论</li></ul></div></div>');});
 slides.push('<div class="st-cover"><h1>谢谢</h1><p>数据：'+esc(M.source||'本地文件')+(M.sample?'（示例数据，虚构）':'')+'</p></div>');
 var ov=document.createElement('div');ov.className='st-ov';ov.setAttribute('role','dialog');ov.setAttribute('aria-label','讲述模式');ov.setAttribute('aria-modal','true');ov.tabIndex=-1;var opener=document.activeElement;
 ov.innerHTML='<div class="st-stage"><div class="st-slide"></div><div class="st-bar"><span class="st-prog"></span></div></div><div class="st-ctl"><button data-s="prev" aria-label="上一页">←</button><span class="st-n"></span><button data-s="next" aria-label="下一页">→</button><button data-s="play">自动播放</button><button data-s="fs">全屏</button><button data-s="close" aria-label="退出">退出 Esc</button></div>';
 document.body.appendChild(ov);var i=0,tm=null,stage=ov.querySelector('.st-stage');
 function fit(){var w=window.innerWidth,h=window.innerHeight-56;var W=Math.min(w*0.96,h*16/9);stage.style.width=W+'px';stage.style.height=(W*9/16)+'px';stage.style.fontSize=(W/1280*16)+'px';}
 function show(){ov.querySelector('.st-slide').innerHTML=slides[i];ov.querySelector('.st-n').textContent=(i+1)+' / '+slides.length;ov.querySelector('.st-prog').style.width=((i+1)/slides.length*100)+'%';}
 function go(d){i=Math.max(0,Math.min(slides.length-1,i+d));show();}
 function close(){clearInterval(tm);window.removeEventListener('resize',fit);document.removeEventListener('keydown',key);if(document.fullscreenElement)document.exitFullscreen();ov.remove();if(opener&&opener.focus)opener.focus();}
 function key(e){if(e.key==='ArrowRight'||e.key===' '||e.key==='PageDown'){e.preventDefault();go(1);}else if(e.key==='ArrowLeft'||e.key==='PageUp')go(-1);else if(e.key==='Escape')close();}
 ov.addEventListener('click',function(e){var b=e.target.closest('[data-s]');if(!b)return;var s=b.dataset.s;if(s==='prev')go(-1);if(s==='next')go(1);if(s==='close')close();
  if(s==='fs'){if(ov.requestFullscreen)ov.requestFullscreen();}
  if(s==='play'){if(tm){clearInterval(tm);tm=null;b.textContent='自动播放';}else{b.textContent='暂停';tm=setInterval(function(){if(i>=slides.length-1){clearInterval(tm);tm=null;b.textContent='自动播放';return;}go(1);},5000);}}});
 window.addEventListener('resize',fit);document.addEventListener('keydown',key);fit();show();ov.focus();return {go:go,close:close,count:slides.length};}
G.DashEngine={parseCSV:parseCSV,infer:infer,recommend:recommend,build:build,mount:mount,story:story,chartSVG:chartSVG,facts:facts,toNum:toNum,TN:TN,label:label,version:'1.0'};
})(typeof window!=='undefined'?window:globalThis);
