# 方向 11｜可交互网页版数据汇报页模板

在线：https://wulinjun007.github.io/sidebiz-11-interactive-dashboard-templates/

- 生成器：粘贴或上传 CSV → 识别列类型 → 推荐 4 张图（附理由，可手动换类型）→ 筛选、钻取 → 16:9 讲述模式 → 导出单文件 HTML。
- 引擎 engine.js 自写、无第三方依赖；样式 dash.css 与导出文件共用。
- 3 份示例数据（samples/demo-*.csv）全部由脚本随机生成，内容虚构。
- 试跑：trials/t1–t6（ECharts SSR、Draco 2 推荐、PapaParse 对照、Vega-Lite、AVA、本站引擎基准）。生成网站：python3 _gen_site.py。
- 隐私：数据只在浏览器处理，不上传。
