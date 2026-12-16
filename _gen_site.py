# -*- coding: utf-8 -*-
import json, html, base64, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT))
from _content import REPOS, EXCLUDED
from _sections import S, RISKS, MODELS, EXTRA
E = html.escape
BT = chr(96)
C = dict(paper="#16233f", paper2="#2a3d66", ink="#efe6cf", green="#0d1830", green2="#e3b23c", red="#e58a6a", muted="#a9b6cf", rule="#3c5583", ok="#b9d98a", yellow="#e3b23c")

repos = []
for i, r in enumerate(REPOS):
    name, sha, date, stars, lic, fit, collab, track, maint, status, mech, borrow, where, ev, cmd, ctrl = r
    repos.append(dict(name=name, sha=sha, date=date, stars=stars, lic=lic, fit=fit, collab=collab, track=track, maint=maint,
                      score=fit+collab+track+maint, status=status, mech=mech, borrow=borrow, where=where, ev=ev, cmd=cmd, ctrl=ctrl))
repos.sort(key=lambda x: (-x["score"], -x["stars"]))
for i, r in enumerate(repos, 1): r["rank"] = i
(ROOT/"samples"/"ranked-repos.json").write_text(json.dumps(repos, ensure_ascii=False, indent=1), encoding="utf-8")

def wrap(t, n):
    import re
    toks = re.findall(r'[A-Za-z0-9_.\-/+:()]+ ?|.', t)
    out, cur, w = [], "", 0.0
    for tk in toks:
        tw = sum(0.56 if ord(c) < 128 else 1 for c in tk)
        if w + tw > n and cur:
            out.append(cur.rstrip()); cur, w = "", 0.0
        cur += tk; w += tw
    if cur: out.append(cur.rstrip())
    return out

def repo_svg(r):
    lanes = [x.split("：", 1)[-1] for x in r["where"].split(" / ")]
    heads = ["客户端", "推理", "交接", "存储"]
    st_col = C["ok"] if r["status"] == "实测通过" else (C["red"] if r["status"] == "实测受限" else C["muted"])
    g = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 300" role="img" aria-label="{E(r["name"])} 结构图" font-family="PingFang SC,Noto Sans SC,Microsoft YaHei,sans-serif">',
         f'<rect width="720" height="300" fill="{C["paper"]}"/>',
         f'<rect x="0" y="0" width="720" height="44" fill="{C["green"]}"/>',
         f'<text x="18" y="28" fill="#eef1e4" font-size="15" font-weight="600">#{r["rank"]:02d}  {E(r["name"])}</text>',
         f'<text x="702" y="28" fill="#e3b23c" font-size="12" text-anchor="end" font-family="IBM Plex Mono,ui-monospace,monospace">{r["sha"]} · {r["date"]}</text>']
    for k in range(4):
        x = 18 + k * 176
        g.append(f'<rect x="{x}" y="62" width="156" height="104" fill="#1d2d50" stroke="{C["rule"]}" rx="4"/>')
        g.append(f'<text x="{x+10}" y="82" fill="{C["green2"]}" font-size="12" font-weight="700">{heads[k]}</text>')
        for j, ln in enumerate(wrap(lanes[k] if k < len(lanes) else "—", 11)[:4]):
            g.append(f'<text x="{x+10}" y="{102+j*17}" fill="{C["ink"]}" font-size="12">{E(ln)}</text>')
        if k < 3:
            g.append(f'<path d="M{x+158} 114 l14 0 m-5 -5 l5 5 l-5 5" stroke="{C["ink"]}" fill="none" stroke-width="1.4"/>')
    cx = 18
    for c in r["ctrl"]:
        w = 14 + len(c) * 7.2
        g.append(f'<rect x="{cx}" y="182" width="{w:.0f}" height="22" fill="none" stroke="{C["green2"]}"/>')
        g.append(f'<text x="{cx+7}" y="197" fill="{C["green2"]}" font-size="12" font-family="IBM Plex Mono,ui-monospace,monospace">{E(c)}</text>')
        cx += w + 8
    bars = [("适配", r["fit"], 40), ("协同", r["collab"], 30), ("追踪", r["track"], 20), ("维护", r["maint"], 10)]
    bx = 18
    for lab, v, mx in bars:
        g.append(f'<text x="{bx}" y="232" fill="{C["muted"]}" font-size="11">{lab} {v}/{mx}</text>')
        g.append(f'<rect x="{bx}" y="240" width="120" height="8" fill="{C["paper2"]}"/><rect x="{bx}" y="240" width="{120*v/mx:.0f}" height="8" fill="{C["green2"]}"/>')
        bx += 140
    g.append(f'<text x="590" y="250" fill="{C["ink"]}" font-size="26" font-weight="700" font-family="IBM Plex Mono,ui-monospace,monospace">{r["score"]}</text>')
    g.append(f'<rect x="560" y="262" width="142" height="26" fill="none" stroke="{st_col}" stroke-width="2" transform="rotate(-3 631 275)"/>')
    g.append(f'<text x="631" y="280" fill="{st_col}" font-size="13" font-weight="700" text-anchor="middle" transform="rotate(-3 631 275)">{E(r["status"])}</text>')
    g.append(f'<text x="18" y="282" fill="{C["muted"]}" font-size="11">★{r["stars"]} · {E(r["lic"])}</text>')
    g.append('</svg>')
    return "\n".join(g)

for r in repos:
    (ROOT/"diagrams"/f"repo-{r['rank']:02d}.svg").write_text(repo_svg(r), encoding="utf-8")

NODES = {"in":(20,150,"CSV 输入|粘贴·上传"),"parse":(170,150,"解析|识别列类型"),"gen":(320,150,"remote LLM|讲述文案草稿"),
         "val":(500,150,"硬约束|图表校验"),"gate":(660,150,"interrupt|人工确认"),"out":(820,150,"导出|单文件 HTML"),
         "local":(320,40,"fallback|本地事实句"),"regen":(500,270,"只重做|被退回的一张图")}
EDGES = [("in","parse","n t r"),("parse","gen","n t r"),("gen","val","n r"),("val","gate","n t r"),("gate","out","n t r"),
         ("gen","local","t"),("local","val","t"),("gate","regen","r"),("regen","val","r")]
def branch_svg(inline=False):
    o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 340" role="img" aria-label="正常执行/模型超时/人工退回 三分支总图" class="branch-svg" font-family="PingFang SC,Noto Sans SC,sans-serif">',
         f'<rect width="960" height="340" fill="{C["paper"]}"/>']
    for a, b, cls in EDGES:
        x1, y1, _ = NODES[a]; x2, y2, _ = NODES[b]
        o.append(f'<line class="e {cls}" data-a="{a}" data-b="{b}" x1="{x1+120 if x2>x1 else x1+60}" y1="{y1+20 if x2>x1 else (y1 if y2<y1 else y1+40)}" x2="{x2 if x2>x1 else x2+60}" y2="{y2+20 if x2>x1 else (y2+40 if y2<y1 else y2)}" stroke="{C["rule"]}" stroke-width="2.5"/>')
    for k, (x, y, t) in NODES.items():
        o.append(f'<g class="nd" data-n="{k}"><rect x="{x}" y="{y}" width="120" height="40" rx="5" fill="#1d2d50" stroke="{C["rule"]}" stroke-width="1.6"/>')
        for j, ln in enumerate((t.split("|") if "|" in t else wrap(t, 9))[:2]):
            o.append(f'<text x="{x+60}" y="{y+17+j*15}" text-anchor="middle" font-size="12" fill="{C["ink"]}">{E(ln)}</text>')
        o.append('</g>')
    o.append(f'<text x="20" y="325" font-size="12" fill="{C["muted"]}">米白＝正常 · 红＝模型超时 · 虚线＝人工退回 ｜ 解析、推荐、渲染为本机实测（t1–t6）；文案模型为可选步骤，本站默认走本地事实句</text></svg>')
    return "\n".join(o)
(ROOT/"diagrams"/"branch-flows.svg").write_text(branch_svg(), encoding="utf-8")

def score_chart():
    h = 26 * len(repos) + 30
    o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 {h}" role="img" aria-label="20 个项目加权得分" font-family="PingFang SC,Noto Sans SC,sans-serif">']
    cols = ["#efe6cf", "#e3b23c", "#7f9cc8", "#c9785b"]
    for i, r in enumerate(repos):
        y = 10 + i * 26
        o.append(f'<text x="250" y="{y+14}" text-anchor="end" font-size="12" fill="{C["ink"]}" font-family="IBM Plex Mono,ui-monospace,monospace">{r["rank"]:02d} {E(r["name"])}</text>')
        x = 260
        for v, col in zip([r["fit"], r["collab"], r["track"], r["maint"]], cols):
            w = v * 5.6
            o.append(f'<rect x="{x:.1f}" y="{y+2}" width="{w:.1f}" height="16" fill="{col}"/>'); x += w
        o.append(f'<text x="{x+8:.1f}" y="{y+15}" font-size="12" fill="{C["ink"]}" font-weight="700">{r["score"]}</text>')
        sc = C["red"] if r["status"]=="实测受限" else (C["ok"] if r["status"]=="实测通过" else C["muted"])
        o.append(f'<text x="890" y="{y+15}" text-anchor="end" font-size="11" fill="{sc}">{E(r["status"])}</text>')
    y = 10 + len(repos) * 26
    for j, (lab, col) in enumerate(zip(["业务适配", "本地远程协同", "运行追踪恢复", "维护许可"], cols)):
        o.append(f'<rect x="{260+j*120}" y="{y+4}" width="10" height="10" fill="{col}"/><text x="{274+j*120}" y="{y+13}" font-size="11" fill="{C["muted"]}">{lab}</text>')
    o.append('</svg>')
    return "\n".join(o)

def render_blocks(blocks, md=False):
    out = []
    for b in blocks:
        t = b[0]
        if t == "h3": out.append(f"### {b[1]}" if md else f"<h3>{E(b[1])}</h3>")
        elif t == "p": out.append(b[1] if md else f"<p>{E(b[1])}</p>")
        elif t == "note": out.append(f"> {b[1]}" if md else f'<p class="note">{E(b[1])}</p>')
        elif t in ("ul", "ol"):
            if md: out.append("\n".join((f"{i+1}. " if t == "ol" else "- ") + x for i, x in enumerate(b[1])))
            else: out.append(f"<{t}>" + "".join(f"<li>{E(x)}</li>" for x in b[1]) + f"</{t}>")
        elif t == "table":
            hd, rows = b[1], b[2]
            if md:
                out.append("| " + " | ".join(hd) + " |\n|" + "---|" * len(hd) + "\n" + "\n".join("| " + " | ".join(str(c).replace("|", "/") for c in r) + " |" for r in rows))
            else:
                out.append('<div class="tw"><table class="ledger"><thead><tr><th class="n">#</th>' + "".join(f"<th>{E(h)}</th>" for h in hd) + "</tr></thead><tbody>" +
                           "".join(f'<tr><td class="n">{i+1:02d}</td>' + "".join(f"<td>{E(str(c))}</td>" for c in r) + "</tr>" for i, r in enumerate(rows)) + "</tbody></table></div>")
        md and out.append("")
    return "\n".join(out)






for key, fn in [("hero", "hero-indigo.jpg"), ("meet", "meeting-screen-sm.jpg"), ("hmi", "cockpit-test-sm.jpg")]:
    b = base64.b64encode((ROOT/"assets"/fn).read_bytes()).decode()
    (ROOT/f"assets-data-{key}.js").write_text("window.IMG=window.IMG||{};window.IMG['" + key + "']='data:image/jpeg;base64," + b + "';", encoding="utf-8")
FULL = json.loads((ROOT/"samples"/"full-shas.json").read_text(encoding="utf-8"))
TR = {k: json.loads((ROOT/"trials"/f"{k}_out.json").read_text(encoding="utf-8")) for k in ["t1","t2","t3","t4","t5","t6"]}
T1, T2, T3, T4, T5, T6 = (TR[k] for k in ["t1","t2","t3","t4","t5","t6"])
DEMOS = [("sales","示例：门店季度销售（虚构）","demo-sales.csv"),("sprint","示例：设计团队迭代复盘（虚构）","demo-sprint.csv"),("hmi","示例：座舱任务可用性测试（虚构）","demo-hmi-usability.csv")]
(ROOT/"samples"/"demo-data.js").write_text("window.DEMOS=" + json.dumps([dict(id=i, title=t, source="示例数据（虚构，脚本生成）", csv=(ROOT/"samples"/f).read_text(encoding="utf-8")) for i, t, f in DEMOS], ensure_ascii=False) + ";", encoding="utf-8")
ENG_KB = round((ROOT/"engine.js").stat().st_size/1000, 1)
d2 = [c for c in T2["cases"]]
d2ms = (min(c["ms"] for c in d2), max(c["ms"] for c in d2))

UNIFIED = dict(
  task="输入：一份 CSV（3 份虚构示例：门店销售 144 行、迭代复盘 24 行、座舱可用性测试 15 行）。处理：解析并识别列类型 → 先聚合再推荐图表，硬约束排除错误的图 → 生成可筛选、可钻取的汇报页 → 16:9 讲述模式 → 导出单文件 HTML。可选：远程模型写讲述文案，超时就用本地规则生成的描述性事实句；人工可以退回单张图。输出：汇报页、单文件 HTML、配置 JSON。",
  deliver=["单文件 HTML（含数据、引擎和样式，断网可开）","推荐理由：每张图为什么这样选","讲述模式：封面、KPI、每图一页、结尾","配置 JSON：列类型、图表、筛选字段"],
  passc=["9 种刁钻 CSV 的解析结果与 PapaParse 一致","均值类指标不出现堆叠图","导出的单文件在断网状态下能打开并交互","讲述模式在任意窗口下保持 16:9"])

rounds_path = ROOT/"iterations"/"rounds.json"
ROUNDS = json.loads(rounds_path.read_text(encoding="utf-8")) if rounds_path.exists() else []

VERIFY = [
 ("h3","这个网站的价值"),
 ("ul",["把方向 11 从「卖大屏模板」改写成「CSV 进、单文件汇报页出」的工具型模板，并给出 7 天验证方法与止损线。",
        f"提供一个可用的生成器：粘贴或上传 CSV 即出汇报页，可筛选、钻取、按 16:9 逐页讲述，可导出单文件 HTML；引擎 {ENG_KB} KB，无第三方依赖。",
        "解析、推荐、渲染都用开源项目做了对照实测，结果文件公开在 trials/。",
        "第三份示例是座舱任务可用性测试，可直接用于 HMI 作品集里的测试复盘。"]),
 ("h3","有效性怎么验证"),
 ("table",["要验证什么","指标","数据从哪里来","当前状态"],[
  ["CSV 解析可靠",f"与 PapaParse 对照 {T3['same']}/{T3['total']} 一致","trials/t3_out.json","已实测"],
  ["推荐合理","与 Draco 2 的推荐方向一致；均值不堆叠","trials/t2_out.json、t4_out.json","已实测"],
  ["性能够用",f"1 万行识别 + 推荐 {T6['runs'][2]['build_ms']} ms","trials/t6_out.json","已实测"],
  ["导出文件可用","断网打开、筛选、钻取、讲述模式均可用","iterations/ROUND_LOG.md（R 轮检查）","已实测（本机浏览器）"],
  ["真实表格兼容","2 份真实脱敏表格导入成功率","D2 测试记录","未开始"],
  ["有人愿意付费","7 天咨询 / 数据替换单数","平台后台（本人查看）","未上架"]]),
 ("h3","必要性怎么判断"),
 ("ul",["已知证据（需求原文，邻近外推，全店累计口径）：闲鱼「Lin素材」设计 / 方案 PPT 模板来闲鱼 1 年、全店卖出 65,790、自动发货；「阿里程序员」网站定制全店 10,797 / 1 年；平台口径 AI 编程与建站同比 +1732%。",
        "未知：没有网页版数据大屏模板的直接成交样本；「可交互」能否卖出高于 PPT 模板的价格；数据替换的售后耗时。",
        "止损线与成功线见 01 ④，都是建议值，不是已验证的市场数据。"]),
 ("h3","数据、许可证与隐私"),
 ("ul",["3 份示例数据全部由脚本随机生成，公司、门店、团队、测试结果都是虚构的。",
        "你粘贴或上传的数据只在浏览器里处理，不上传；导出的 HTML 里只包含你自己的数据。",
        "引擎自写，不含第三方图表库代码；如果改用 ECharts，需随文件保留 Apache-2.0 许可声明；Metabase、Grafana 为 AGPL，不要打包进商品。",
        "图上的文字是描述性事实（最高、最低、变化幅度、相关系数），并注明「不代表业务结论」「相关不等于因果」。"]),
 ("h3","证据口径"),
 ("ul",["GitHub 数据取自 2026-12-17 05:10–05:14（上海时间）的查询，Stars 会变化。",
        "试跑耗时为本机单次运行，换机器会有差异。",
        "定价、倍数和耗时估算都是建议值或推断，已在原处标注。"])
]

def H(s):
    return f'<header class="sh"><span class="no">{s["no"]}</span><div><h2>{E(s["title"])}</h2><p class="lead">{E(s["lead"])}</p></div></header>'
def stcls(s): return {"实测通过": "ok", "实测受限": "lim"}.get(s, "doc")

def page():
    sec = {s["id"]: s for s in S}
    gh = sec["github"]
    rows = "".join(f'<tr class="{"hot" if r["rank"]<=3 else ""}"><td class="n">{r["rank"]:02d}</td><td><a href="#r{r["rank"]:02d}">{E(r["name"])}</a><br><span class="small">★{r["stars"]} · {E(r["lic"])}</span></td><td class="mono">{r["sha"]}<br><span class="small">{r["date"]}</span></td><td class="mono b">{r["score"]}</td><td><span class="st st-{stcls(r["status"])}">{E(r["status"])}</span></td><td>{E(r["mech"])}</td></tr>' for r in repos)
    cards = "".join(f'<article class="card" id="r{r["rank"]:02d}"><object data="diagrams/repo-{r["rank"]:02d}.svg" type="image/svg+xml" aria-label="{E(r["name"])} 结构图"></object><dl><dt>仓库</dt><dd><a href="https://github.com/{r["name"]}">github.com/{E(r["name"])}</a> · <a href="https://github.com/{r["name"]}/commit/{FULL.get(r["name"], r["sha"])}">commit {r["sha"]}</a></dd><dt>核心机制</dt><dd>{E(r["mech"])}</dd><dt>可借用</dt><dd>{E(r["borrow"])}</dd><dt>位置与调度</dt><dd>{E(r["where"])}</dd><dt>证据</dt><dd>{E(r["ev"])}</dd><dt>试跑指令</dt><dd><code>{E(r["cmd"])}</code></dd></dl></article>' for r in repos)
    t2rows = "".join(f'<li>{E(c["file"].replace("demo-","").replace(".csv",""))} · {E(" + ".join(c["fields"]))}{" · " + E(c["aggregate"]) if c["aggregate"] else ""} → <b>{E(c["top"][0]["mark"])}</b></li>' for c in T2["cases"])
    gh_html = H(gh) + f'''
<div class="unified"><h3>统一样题</h3><p>{E(UNIFIED["task"])}</p>
<div class="two"><div><h4>交付物</h4><ul>{"".join(f"<li>{E(x)}</li>" for x in UNIFIED["deliver"])}</ul></div>
<div><h4>通过标准</h4><ol>{"".join(f"<li>{E(x)}</li>" for x in UNIFIED["passc"])}</ol></div></div>
<ul class="small"><li>查询方式：按图表库、图表推荐、CSV 解析、演示框架、报表即代码、BI 平台、大屏组件七类列候选，再用 repo: 精确核验 Stars、许可证和归档状态，并用 listCommits 取最新 commit。</li><li>候选 25 个，实纳 20 个。排除 5 个：<ul>{"".join(f"<li>{E(k)}：{E(v)}</li>" for k, v in EXCLUDED.items())}</ul></li><li>评分：业务适配 40 + 本地与远程协同 30 + 运行追踪与恢复 20 + 维护与许可 10。AGPL、长期未更新或只支持旧 Python 的项目在最后一项扣分；Stars 只在同分时排序。</li></ul></div>
<h3>加权得分</h3><div class="chart">{score_chart()}</div>
<h3>排名总表</h3>
<div class="tw"><table class="ledger dense"><thead><tr><th class="n">#</th><th>项目</th><th>commit</th><th>得分</th><th>状态</th><th>核心机制</th></tr></thead><tbody>{rows}</tbody></table></div>
<h3>三分支总图</h3>
<div class="branch" id="branch"><div class="tabs" role="tablist">
<button class="on" data-b="n" role="tab">正常执行</button><button data-b="t" role="tab">模型超时</button><button data-b="r" role="tab">人工退回</button>
<button class="step" id="stepBtn">逐步播放 ▸</button></div>
<div class="svgwrap">{branch_svg(True)}</div>
<p id="branchNote" class="note"></p></div>
<h3>Top 3 试跑结果</h3>
<div class="tw"><table class="ledger"><thead><tr><th class="n">#</th><th>项目</th><th>做了什么</th><th>结果</th></tr></thead><tbody>
<tr><td class="n">01</td><td>Apache ECharts {E(T1["echarts"])}</td><td>Node 中用 SVG 服务端渲染（SSR）画趋势线、区域柱图，并用 dataset filter transform 做「华东」钻取</td><td><span class="st st-ok">实测通过</span> 3 张 SVG，耗时 {" / ".join(str(c["ms"]) for c in T1["charts"])} ms。echarts.min.js {T1["echarts_min_bytes"]/1024/1024:.2f} MB，约是本站引擎（{ENG_KB} KB）的 {T1["echarts_min_bytes"]/1024/ENG_KB:.0f} 倍，所以单文件导出没有内嵌它</td></tr>
<tr><td class="n">02</td><td>PapaParse {E(str(T3["papaparse"]))}</td><td>作为对照组，与本站 engine.js 比较 9 种刁钻 CSV 的解析结果</td><td><span class="st st-ok">实测通过</span> 结构一致 {T3["same"]}/{T3["total"]}。发现：分号分隔文件里的「12,5」，本站第一版读成 125，已改为按小数逗号读成 12.5</td></tr>
<tr><td class="n">03</td><td>Draco 2.0.1（Python 3.11 + clingo 5.7.1）</td><td>对 3 份示例数据的字段组合做约束求解推荐</td><td><span class="st st-ok">实测通过</span> 每组 {d2ms[0]}–{d2ms[1]} ms<ul class="mini">{t2rows}</ul>发现：不聚合时推荐散点或刻度图，加了求和 / 均值才推荐柱状图。新版 clingo 5.8 会报错，需固定 5.7.1</td></tr>
<tr><td class="n">+</td><td>Vega-Lite {E(T4["vegalite"])} / AVA {E(T5["ava"])}</td><td>Vega-Lite 编译 + 渲染 SVG；AVA 本地读 CSV、schema、profile、recommend</td><td><span class="st st-ok">实测通过</span> Vega-Lite 编译 {T4["compile_ms"]} ms、渲染 {T4["render_ms"]} ms，并对「均值堆叠」发出警告。<br><span class="st st-lim">实测受限</span> AVA schema / profile 成功（月份被识别为 VARCHAR），recommend 需要大模型接口，未配置任何真实密钥</td></tr>
</tbody></table></div>
<p class="note">最值得移植的一项机制：<b>Draco 的「硬约束排除 + 代价排序」</b>。先用硬约束把错误的图挡掉（例如均值不堆叠，Vega-Lite 也会对此报警），再给剩下的候选打分，首选和备选都附上理由。本站推荐器就按这个结构写成本地规则，不依赖模型。</p>
<h3>逐项图解与试跑指令</h3><div class="cards">{cards}</div>
'''
    risks_html = H(dict(no="07", title="20 项风险：方向 11 × HMI 主线", lead="每一项给出在本方向上的具体做法和可检测信号。")) + '<div class="tw"><table class="ledger dense"><thead><tr><th class="n">#</th><th>风险</th><th>本方向做法</th><th>检测信号</th></tr></thead><tbody>' + "".join(f'<tr><td class="n">{i+1:02d}</td><td class="b">{E(a)}</td><td>{E(b)}</td><td>{E(c)}</td></tr>' for i, (a, b, c) in enumerate(RISKS)) + "</tbody></table></div>"
    models_html = H(dict(no="08", title="20 个思维模型核对", lead="逐项对照网站内容；原清单缺少可视化专用的模型，补充 6 个。")) + '<div class="tw"><table class="ledger dense"><thead><tr><th class="n">#</th><th>模型</th><th>在方向 11 的落点</th><th>核对</th></tr></thead><tbody>' + "".join(f'<tr><td class="n">{i+1:02d}</td><td class="b">{E(a)}</td><td>{E(b)}</td><td class="mono">{E(c)}</td></tr>' for i, (a, b, c) in enumerate(MODELS)) + '</tbody></table></div><h3>补充模型</h3><div class="tw"><table class="ledger"><thead><tr><th class="n">+</th><th>模型</th><th>怎么用</th></tr></thead><tbody>' + "".join(f'<tr><td class="n">+{i+1}</td><td class="b">{E(a)}</td><td>{E(b)}</td></tr>' for i, (a, b) in enumerate(EXTRA)) + "</tbody></table></div>"
    rounds_html = H(dict(no="09", title="去 AI 味：5 轮迭代记录", lead="每轮写发现、改动和检查结果。检查由脚本或截图完成，原始记录见 iterations/ROUND_LOG.md。")) + '<ol class="rounds">' + "".join(f'<li><b>R{x["r"]} · {E(x["title"])}</b><p>发现：{E(x["found"])}</p><p>改动：{E(x["change"])}</p><p class="mono small">检查：{E(x["check"])} → {E(x["result"])}</p></li>' for x in ROUNDS) + "</ol>"
    tool_html = f'''<header class="sh"><span class="no">05</span><div><h2>CSV → 汇报页生成器</h2><p class="lead">选一份示例数据，或粘贴、上传你自己的 CSV。页面会识别每一列的类型，推荐 4 张图并写明理由；生成的汇报页可以筛选、点击钻取、按 16:9 逐页讲述，还能导出成一个 HTML 文件。所有计算都在浏览器本地完成，数据不上传。</p></div></header>
<div class="gen">
<div class="gen-in">
<div class="demos" role="group" aria-label="示例数据">{"".join(f'<button class="demo" data-demo="{i}">{E(t)}</button>' for i, t, f in DEMOS)}</div>
<label class="lab">报告标题<input id="ttl" type="text" value=""></label>
<label class="lab">粘贴 CSV（第一行是表头）<textarea id="csvIn" rows="7" spellcheck="false" placeholder="月份,区域,销售额&#10;2026-01,华东,120"></textarea></label>
<div class="row"><label class="file">上传 CSV 文件<input id="fileIn" type="file" accept=".csv,.txt,text/csv"></label><button id="go" class="btn">生成汇报页</button></div>
<p class="small" id="parseMsg" aria-live="polite"></p>
</div>
<div class="gen-rec"><h4>列识别</h4><div class="tw"><table class="ledger dense" id="schemaT"><thead><tr><th>列</th><th>类型</th><th>不同值</th><th>汇总方式</th></tr></thead><tbody></tbody></table></div>
<h4>推荐的图表</h4><ol id="recList" class="rec"></ol></div>
</div>
<div id="dash" class="dz"></div>
<div class="btns"><button id="exp" class="btn">导出单文件 HTML</button><button id="cfg" class="btn ghost">下载配置 JSON</button></div>
<p class="small">导出的文件包含数据、引擎（{ENG_KB} KB）和样式，双击即可打开，断网也能用。讲述模式：←/→ 或空格翻页，Esc 退出。</p>'''
    toc = "".join(f'<a href="#{a}">{b}</a>' for a, b in [("tool","05 生成器"),("brief","01 需求"),("salary","02 年薪"),("github","03 GitHub"),("principles","04 七问"),("scale","06 百倍"),("risks","07 风险"),("models","08 模型"),("rounds","09 迭代"),("verify","10 验证")])
    body = [f'''<section id="top" class="hero"><div class="hero-txt"><p class="kicker">SIDEBIZ · 11 · 藍染 DATA REPORT</p>
<h1>表格贴进来，<br>汇报页<span class="cu">自己长出来</span>。</h1>
<p>做季度汇报、项目复盘或答辩时，PPT 里的图是死的，领导一追问「华东呢？上个月呢？」就答不上。这里研究的是：能不能做一个 <b>CSV 进、单文件 HTML 出</b>的汇报页模板，能筛选、能钻取、能按 16:9 逐页讲，不会前端也能用；再用 7 天验证有没有人愿意付钱。</p>
<ul class="facts"><li><b>{T3["same"]}/{T3["total"]}</b><span>种刁钻 CSV<br>与 PapaParse 一致</span></li><li><b>{ENG_KB}</b><span>KB 引擎<br>无第三方依赖</span></li><li><b>20</b><span>个 GitHub 项目<br>4 个本机实测</span></li></ul>
<nav class="toc">{toc}</nav></div>
<figure class="hero-img"><img data-img="hero" alt="靛蓝扎染棉布上，用芥末黄线以刺子绣针法缝出一组柱状图和一条折线" width="1280" height="720"><figcaption>示意图（AI 生成）</figcaption></figure></section>''']
    body.append(f'<section id="tool">{tool_html}</section>')
    body.append(f'<section id="brief">{H(sec["brief"])}{render_blocks(sec["brief"]["blocks"])}<figure class="inline-img"><img data-img="meet" alt="会议室里两个人背对镜头，看投影幕上靛蓝底、米白卡片和芥末黄柱子的数据汇报页" width="720" height="540"><figcaption>汇报现场多为 16:9 投屏（示意图，AI 生成）</figcaption></figure></section>')
    body.append(f'<section id="salary">{H(sec["salary"])}{render_blocks(sec["salary"]["blocks"])}</section>')
    body.append(f'<section id="github">{gh_html}</section>')
    body.append(f'<section id="principles">{H(sec["principles"])}{render_blocks(sec["principles"]["blocks"])}</section>')
    body.append(f'<section id="scale">{H(sec["scale"])}{render_blocks(sec["scale"]["blocks"])}<figure class="inline-img"><img data-img="hmi" alt="黄昏时的车内，中控屏显示靛蓝底的横向条形图，副驾座椅上放着一块空白记录板" width="720" height="540"><figcaption>同一个工具可用于座舱可用性测试复盘（示意图，AI 生成）</figcaption></figure></section>')
    body.append(f'<section id="risks">{risks_html}</section>')
    body.append(f'<section id="models">{models_html}</section>')
    body.append(f'<section id="rounds">{rounds_html}</section>')
    body.append(f'<section id="verify" class="verify">{H(dict(no="10", title="价值、有效性与数据验证", lead="本页是全站唯一的验证说明页。"))}{render_blocks(VERIFY)}<p class="small">长文：<a href="report.md">report.md</a> · 示例数据：<a href="samples/demo-sales.csv">销售</a> / <a href="samples/demo-sprint.csv">迭代</a> / <a href="samples/demo-hmi-usability.csv">可用性测试</a> · 引擎：<a href="engine.js">engine.js</a> · 数据：<a href="samples/ranked-repos.json">ranked-repos.json</a> · <a href="samples/verified-repos.json">verified-repos.json</a> · 试跑：<a href="trials/t1_out.json">t1</a> / <a href="trials/t2_out.json">t2</a> / <a href="trials/t3_out.json">t3</a> / <a href="trials/t4_out.json">t4</a> / <a href="trials/t5_out.json">t5</a> / <a href="trials/t6_out.json">t6</a> · 迭代：<a href="iterations/ROUND_LOG.md">ROUND_LOG.md</a></p></section>')
    return f'''<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>11 · 可交互网页版数据汇报页模板</title>
<meta name="description" content="CSV 进、单文件 HTML 出的可交互汇报页模板：自动识别列类型并推荐图表，筛选、钻取、16:9 讲述模式；20 个 GitHub 项目核验，ECharts / PapaParse / Draco / Vega-Lite 本机实测。">
<link rel="icon" href="data:,"><link rel="stylesheet" href="styles.css"><link rel="stylesheet" href="dash.css"></head><body>
{"".join(body)}
<footer><span>方向 11 · 2026-12-17 · 证据口径见 #verify</span><a href="#top">回到顶部 ↑</a></footer>
<script src="engine.js"></script><script src="samples/demo-data.js"></script><script src="assets-data-hero.js"></script><script src="assets-data-meet.js"></script><script src="assets-data-hmi.js"></script><script src="app.js"></script></body></html>'''
(ROOT/"index.html").write_text(page(), encoding="utf-8")

md = ["# 方向 11｜可交互网页版「数据可视化 / 汇报大屏」模板 — 完整报告", "", "在线：https://wulinjun007.github.io/sidebiz-11-interactive-dashboard-templates/", ""]
for s in S:
    md.append(f"## {s['no']} {s['title']}"); md.append(s["lead"]); md.append("")
    if s["id"] == "github":
        md.append("### 统一样题"); md.append(UNIFIED["task"]); md.append(""); md.append("**交付物**"); md += [f"- {x}" for x in UNIFIED["deliver"]]
        md.append(""); md.append("**通过标准**"); md += [f"{i+1}. {x}" for i, x in enumerate(UNIFIED["passc"])]
        md.append("\n候选 25 个，排除：" + "；".join(f"{k}（{v}）" for k, v in EXCLUDED.items()) + "。实纳 20 个。\n")
        md.append("| # | 项目 | commit | 日期 | ★ | 许可 | 适配/协同/追踪/维护 | 总分 | 状态 |\n|---|---|---|---|---|---|---|---|---|")
        md += [f"| {r['rank']} | {r['name']} | {r['sha']} | {r['date']} | {r['stars']} | {r['lic']} | {r['fit']}/{r['collab']}/{r['track']}/{r['maint']} | {r['score']} | {r['status']} |" for r in repos]
        md.append(f"\n### Top 3 试跑\n- ECharts {T1['echarts']}：SSR 3 张 SVG {[c['ms'] for c in T1['charts']]} ms；echarts.min.js {T1['echarts_min_bytes']} 字节\n- PapaParse 对照：{T3['same']}/{T3['total']} 一致；分号文件小数逗号已修正\n- Draco 2.0.1：" + "；".join(f"{c['file']} {'+'.join(c['fields'])} {c['aggregate'] or ''} → {c['top'][0]['mark']}" for c in T2['cases']) + f"\n- 加测 Vega-Lite {T4['vegalite']}：编译 {T4['compile_ms']} ms，渲染 {T4['render_ms']} ms，均值堆叠警告\n- 加测 AVA {T5['ava']}：schema/profile 成功，recommend 需模型（实测受限）\n- 本站引擎基准：" + "；".join(f"{x['rows']} 行 识别 {x['build_ms']} ms / 渲染 {x['render4_ms']} ms" for x in T6['runs']))
        for r in repos:
            md += ["", f"#### #{r['rank']:02d} {r['name']}", f"- 核心机制：{r['mech']}", f"- 可借用：{r['borrow']}", f"- 位置与调度：{r['where']}", f"- 证据：{r['ev']}", f"- 图：diagrams/repo-{r['rank']:02d}.svg", f"- 试跑：{BT}{r['cmd']}{BT}"]
        md.append("\n最值得移植：Draco 的「硬约束排除 + 代价排序」推荐结构。三分支总图：diagrams/branch-flows.svg。\n")
    else:
        md.append(render_blocks(s["blocks"], md=True)); md.append("")
    if s["id"] == "principles":
        md.append("## 05 网站与生成器"); md.append(f"CSV → 汇报页生成器：3 份虚构示例数据；粘贴或上传 CSV；列类型识别；推荐 4 张图并写理由，可手动换图表类型；类别筛选、点击钻取与面包屑返回；16:9 讲述模式（键盘翻页、自动播放、全屏）；导出单文件 HTML（引擎 {ENG_KB} KB）与配置 JSON。视觉：藍染（深靛青底 + 生成米白 + 芥末黄强调，刺子绣虚线）。部署：gh-pages 分支，无自定义 Actions。\n")
md.append("## 07 20 项风险\n\n| # | 风险 | 做法 | 检测信号 |\n|---|---|---|---|"); md += [f"| {i+1} | {a} | {b} | {c} |" for i, (a, b, c) in enumerate(RISKS)]
md.append("\n## 08 思维模型\n\n| # | 模型 | 落点 | 核对 |\n|---|---|---|---|"); md += [f"| {i+1} | {a} | {b} | {c} |" for i, (a, b, c) in enumerate(MODELS)]
md.append("\n补充："); md += [f"- {a}：{b}" for a, b in EXTRA]
md.append("\n## 09 五轮迭代"); md += [f"- R{x['r']} {x['title']}：{x['change']}（检查：{x['check']} → {x['result']}）" for x in ROUNDS]
md.append("\n## 10 价值、有效性与数据验证\n"); md.append(render_blocks(VERIFY, md=True))
(ROOT/"report.md").write_text("\n".join(md), encoding="utf-8")
print("built", len(repos), ENG_KB, (ROOT/"index.html").stat().st_size, (ROOT/"report.md").stat().st_size)
