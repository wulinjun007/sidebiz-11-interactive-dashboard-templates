(function(){
var IMG=window.IMG||{};
document.querySelectorAll('img[data-img]').forEach(function(im){var k=im.getAttribute('data-img');if(IMG[k])im.src=IMG[k];});
var $=function(id){return document.getElementById(id);};var E=window.DashEngine,DEMOS=window.DEMOS||[];
var M=null,cur=null,src={kind:'demo',name:''};
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
var TT={num:'数值',time:'时间',cat:'类别',text:'文本'};
function compat(c,M){var x=M.schema.filter(function(s){return s.name===c.x;})[0]||{},y=M.schema.filter(function(s){return s.name===c.y;})[0]||{};
 if(c.type==='scatter')return ['scatter'];var o=[];if(x.type==='time')o.push('line');o.push('bar','hbar');if(c.agg!=='mean'&&x.uniq<=8)o.push('donut');if(c.color&&c.agg!=='mean')o.push('stack');
 if(o.indexOf(c.type)<0)o.unshift(c.type);return o;}
function renderRec(){var tb=$('schemaT').querySelector('tbody');tb.innerHTML=M.schema.map(function(s){return '<tr><td>'+esc(s.name)+'</td><td class="tt-'+s.type+'">'+TT[s.type]+'</td><td class="mono">'+s.uniq+'</td><td>'+(s.agg==='mean'?'平均':s.agg==='sum'?'合计':'—')+'</td></tr>';}).join('');
 $('recList').innerHTML=M.charts.length?M.charts.map(function(c,i){return '<li><b>'+esc(E.label(c))+'</b><select data-i="'+i+'" aria-label="第 '+(i+1)+' 张图的类型">'+compat(c,M).map(function(t){return '<option value="'+t+'"'+(t===c.type?' selected':'')+'>'+E.TN[t]+'</option>';}).join('')+'</select><span class="why">'+esc(c.why||'')+'</span></li>';}).join(''):'<li>没有找到可以画图的列：至少需要一列数值。</li>';}
function gen(text,title,sample,source){if(!text||!text.trim()){$('parseMsg').textContent='请先粘贴或上传 CSV。';return;}
 try{M=E.build(text,title||'数据汇报',{sample:sample,source:source});}catch(e){$('parseMsg').textContent='解析失败：'+e.message;return;}
 var dl={',':'逗号',';':'分号','\t':'Tab','|':'竖线'}[M.delimiter]||M.delimiter;
 $('parseMsg').textContent='已读取 '+M.rows.length+' 行 × '+M.header.length+' 列，分隔符：'+dl+(M.rows.length>20000?'。行数较多，散点图可能较慢。':'');
 renderRec();cur=E.mount($('dash'),M);}
$('recList').addEventListener('change',function(e){var s=e.target.closest('select');if(!s)return;M.charts[+s.dataset.i].type=s.value;renderRec();cur=E.mount(fresh(),M);});
function fresh(){var old=$('dash'),n=old.cloneNode(false);old.parentNode.replaceChild(n,old);return n;}
document.querySelectorAll('.demo').forEach(function(b){b.onclick=function(){var d=DEMOS.filter(function(x){return x.id===b.dataset.demo;})[0];if(!d)return;
 document.querySelectorAll('.demo').forEach(function(x){x.classList.toggle('on',x===b);});$('csvIn').value=d.csv;$('ttl').value=d.title;src={kind:'demo',name:d.title};fresh();gen(d.csv,d.title,true,d.source);};});
$('go').onclick=function(){document.querySelectorAll('.demo').forEach(function(x){x.classList.remove('on');});var isDemo=DEMOS.some(function(d){return d.csv===$('csvIn').value;});fresh();gen($('csvIn').value,$('ttl').value,isDemo,isDemo?'示例数据（虚构，脚本生成）':'本地粘贴的数据');};
$('fileIn').onchange=function(){var f=this.files[0];if(!f)return;if(f.size>20*1024*1024){$('parseMsg').textContent='文件超过 20 MB，请先在表格软件里汇总后再导入。';return;}
 var rd=new FileReader();rd.onload=function(){$('csvIn').value=rd.result;var t=f.name.replace(/\.(csv|txt)$/i,'');$('ttl').value=t;fresh();gen(rd.result,t,false,'本地文件：'+f.name);};rd.readAsText(f,'utf-8');};
function dl(name,text,type){var b=new Blob([text],{type:type});var a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},800);}
function slug(s){return (s||'report').replace(/[\\/:*?"<>|\s]+/g,'-').slice(0,40);}
$('exp').onclick=function(){if(!M){$('parseMsg').textContent='请先生成汇报页。';return;}var btn=this;btn.disabled=true;
 Promise.all([fetch('engine.js').then(function(r){return r.text();}),fetch('dash.css').then(function(r){return r.text();})]).then(function(a){
  var data=JSON.stringify(M).replace(/</g,'\\u003c');var eng=a[0].split('</'+'script').join('<\\'+'/script');
  var html='<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(M.title)+'</title><style>body{margin:0;background:#0d1830;padding:16px}'+a[1]+'</style></head><body><div id="dash" class="dz"></div><script>'+eng+'</'+'script><script>var M='+data+';DashEngine.mount(document.getElementById("dash"),M);</'+'script></body></html>';
  dl(slug(M.title)+'.html',html,'text/html;charset=utf-8');$('parseMsg').textContent='已导出单文件 HTML（'+(new Blob([html]).size/1024).toFixed(0)+' KB）。';}).catch(function(e){$('parseMsg').textContent='导出失败：'+e.message+'（需要通过网址打开本页，直接双击本页无法读取引擎文件）';}).then(function(){btn.disabled=false;});};
$('cfg').onclick=function(){if(!M)return;var c={title:M.title,schema:M.schema,charts:M.charts,kpis:M.kpis,filters:M.filters};dl(slug(M.title)+'-config.json',JSON.stringify(c,null,1),'application/json');};
var first=document.querySelector('.demo');if(first)first.click();
var PATHS={n:['in','parse','gen','val','gate','out'],t:['in','parse','gen','local','val','gate','out'],r:['in','parse','gen','val','gate','regen','val','gate','out']};
var NOTE={n:'正常执行：粘贴或上传 CSV → 解析并识别列类型 → 推荐图表，可选用远程模型写讲述文案草稿 → 硬约束校验（均值不堆叠、类别过多改横向条形图）→ 人确认每张图 → 导出单文件 HTML。',
 t:'模型超时：文案请求失败或没有配置模型时，改用本地规则生成描述性事实句（最高、最低、变化幅度、相关系数），汇报页照常生成。本站默认就走这条路，不调用任何模型。',
 r:'人工退回：觉得某张图不合适，就在推荐列表里给这一张换类型，只重画这一张，其他图和筛选状态不变；硬约束仍然生效（例如均值类指标不提供堆叠选项）。'};
var svg=document.querySelector('.branch-svg'),bc='n',timer=null;
function lit(b,upto){var p=PATHS[b],n=upto==null?p.length:upto;
 svg.querySelectorAll('.e').forEach(function(e){e.setAttribute('class',e.getAttribute('class').replace(/ lit-\w/g,''));});
 svg.querySelectorAll('.nd').forEach(function(g){g.setAttribute('class','nd');});
 for(var i=0;i<n;i++){var g=svg.querySelector('.nd[data-n="'+p[i]+'"]');if(g)g.setAttribute('class','nd lit'+((p[i]==='local'||p[i]==='regen')?' warn':'')+(i===n-1&&upto!=null?' cur':''));
  if(i>0){var e=svg.querySelector('.e[data-a="'+p[i-1]+'"][data-b="'+p[i]+'"]');if(e)e.setAttribute('class',e.getAttribute('class')+' lit-'+b);}}
 $('branchNote').textContent=NOTE[b];}
document.querySelectorAll('#branch .tabs button[data-b]').forEach(function(btn){btn.onclick=function(){clearInterval(timer);bc=btn.getAttribute('data-b');document.querySelectorAll('#branch .tabs button[data-b]').forEach(function(x){x.className=x===btn?'on':'';});lit(bc);};});
$('stepBtn').onclick=function(){clearInterval(timer);var k=1;lit(bc,k);timer=setInterval(function(){k++;if(k>PATHS[bc].length){clearInterval(timer);lit(bc);return;}lit(bc,k);},700);};
lit('n');
})();
