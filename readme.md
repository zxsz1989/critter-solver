# TT2 工具箱 · Skill Tree · Monuments · Alchemy Lab · Critter Haven

**[打开网页版](https://zxsz1989.github.io/critter-solver/)** · [单独打开 Critter V7](https://zxsz1989.github.io/critter-solver/critter.html) · [下载单文件](https://raw.githubusercontent.com/zxsz1989/critter-solver/main/index.html)

手机和电脑都可以用。四个工具共用顶部导航，可以直接收藏对应页。下载 `index.html` 后用浏览器打开，离线也能计算。

| 工具 | 怎么用 |
| --- | --- |
| [Skill Tree](https://zxsz1989.github.io/critter-solver/#skills) | 六棵树同时显示。选择伤害流派、金币来源和技能点，再点任意技能调整等级。 |
| [Monuments](https://zxsz1989.github.io/critter-solver/#monuments) | 按当前流派、等级、可用 Mementos 和升级步长规划支出，查看附魔候选。 |
| [Alchemy Lab](https://zxsz1989.github.io/critter-solver/#alchemy) | 上传截图或输入材料库存，选首选和次选奖励，按图标和顺序合成。支持逐项对比奖励和检索配方。 |
| [Critter Haven](https://zxsz1989.github.io/critter-solver/#critter) | 上传截图，校对 10×10 棋盘，计算路线并逐步回放，支持导出 GIF。[完整说明](CRITTER.md) |

## 自动保存

游戏内容使用英文名称，工具操作保留中文。打开上方主页时回到上次使用的工具，带有 `#alchemy` 等后缀的链接会优先打开指定工具。

- **Skill Tree** 记住流派、SP、分配方式、手调等级和视图。导入的 Skills 代码也可以继续试算。「模拟设置 → 重置」回到档案起点。
- **Monuments** 与技能树共享流派和金币来源，单独保存等级、Enchanted、预算、步长及加成参数。「还原等级」重新读取档案。更新或更换账号时重置这两个模块的试算。
- **Alchemy Lab** 保存本期库存、奖励偏好和配方筛选。再次打开时按上次选择重新计算。原始炼金截图不会存入档案。
- **Critter Haven** 记住棋盘、截图、求解和回放进度、识别容差与速度设置。使用「清除存档」清理棋盘数据。公用设备请留意本地存储。

## 导入和更新同一个账号

1. 首次在游戏中打开「Options → Services」里的导出功能，在网页点「导入账号」，粘贴导出或选择文件。预览无误后保存。
2. 后续可以用新的游戏导出、[Bagu 纪念碑](https://tt2.bagu.biz/monuments/?lang=cn) 的「复制导出数据」或官方 API 的 JSON 更新。Bagu 是第三方网站，仅在信任该站时向它提供令牌。工具箱不会自动向 Bagu 请求账号数据。
3. 查看新旧数值、来源和导入时间。确认同一账号后合并。常用字段缺失时沿用旧值，列表按新快照更新，空套装列表保留旧值。缺少锻造等级时请补齐。账号标识不一定存在，换账号或跨赛季时请选择「换号或重建」以免沿用旧数据。
4. 技能树点「档案」，或纪念碑点「账号档案」，可下载合并后的 JSON、恢复起点、撤回上一次导入或清除本地档案。单独导入 Skills 技能代码只用于试算，不替换账号档案。

档案及上一版保存在当前浏览器本地。炼金库存和 Critter 棋盘独立保存，不随账号清除。不同浏览器、页面路径和本机文件不自动互通。浏览器若限制本地存储，建议主动下载备份。请勿公开玩家数据、带个人预设的页面、令牌和截图。

## Skill Tree

- Gold Gun、Clan Ship、Shadow Clone、Pet、Heavenly Strike、Dagger 可搭配 Fairy、Heart of Gold 或 Chesterson。当前 72 项技能全满合计 315,709 点。实际可用点数受关卡、前置和单级费用限制。
- 「仅补已点技能」保留当前等级，仅在已有技能上分配余量。换流派请选「全树重算」。点职业名放大，点图标调级。手动修改后如需继续重算，可先设为补点起点。
- 评分使用对数收益和可调金币权重。日常和冲层默认分别估算 1 秒和 10 秒的 Boss 战。全树重算先选前置路径，再用动态规划分配余量。Heavenly Strike 及 Dagger 搭配 Chesterson 时沿用对应的 Fairy 辅助模板并去掉 Fairy 概率。未逐项模拟宝石、词条、纪念碑、回蓝、法术覆盖或每小时收益。
- 技能代码格式版本可修改。实机导入前请先保存原有方案，核对游戏版本及导入预览。

## Monuments · S14

33 张图标来自当季游戏内 Monuments 列表的图案区域。蓝色 Pirates of the Neverseas、绿色 Journey of the Vipers、金色 Celestial Temples。按游戏中的排列习惯先列出 26 座无上限项，最后集中显示 7 座 Max Lv. 40。点升级、效率或 Enchant 建议中的名称或图标可定位到对应等级。金色星标跟随当前 Enchanted 勾选状态。

使用本季 33 座纪念碑数据，与技能树共用账号、伤害流派和金币来源。等级支持 `159000` 或 `159.00k`，金额显示如 `5.26e81`，编辑时可查看精确值。直接手调等级、余额和附魔仅用于试算。

- **优先填写游戏显示的可用余额。** 完整导出里的 Mementos 是累计值。若没有官方收支数据，页面从累计值扣除估算升级成本、发现与附魔成本。导出精度和版本会影响结果。
- 根据每座纪念碑的累积费用曲线计算差价，比较独立收益和全纪念碑伤害合计，分批搜索可行方案。收益分是模型中的对数增量。附魔候选不计入升级支出，可以预留下一笔费用。部分计数和附魔倍率采用估算，结果不保证实战最优。

## Alchemy Lab · 2026 年 12 月活动

在 Ingredients 点击上传、拖放或粘贴 JPG / PNG 截图。保留两侧木框和三排数量，支持本期 6、6、4 格固定顺序。浏览器按格读取数字，灰色纸签视为零。请对照预览检查图标、橙色项和数量，空白保留原库存。确认后可在本次页面中撤回。其他赛季、不同材料顺序或裁切图请手填。

采用 2026-12-27 的配方快照。16 种材料，13 种材料合成，123 种奖励配方，共 136 个不重复组合。每行图标对应同一种材料或奖励，数字为合成次数和所得总量。

算法从目标奖励倒推中间材料，优先用库存。用线性规划松弛和分支定界搜索整数方案。次选仅用于首选相同时的比较。对比页每种奖励均单独使用全部库存，不能相加。达到搜索限时会显示当前可行方案。默认配方已解锁且能重复制作，限领和首制要求请以游戏为准。

## 数据与维护

- [Rawrzcookie 游戏数值表](https://github.com/rawrzcookie/TT2_CSV/tree/0dea45b3a48028f13737384ec870173b799ae418/csv) 提供技能、法术、套装和纪念碑的数值表。[技能系数和辅助模板](https://github.com/rawrzcookie/rawrzcookie.github.io/tree/0b9e9546eb96c369e20afc3f1f3d3677244130d9/javascripts) 的许可见 [第三方声明](THIRD-PARTY-NOTICES.txt)。
- [Bagu 本季纪念碑数据](https://tt2.bagu.biz/monuments/saison-monuments.json) 和[纪念碑工具](https://tt2.bagu.biz/monuments/?lang=cn) 用于核对费用、流派权重和赛季参数。[炼金配方资料](https://tt2.bagu.biz/alchemy/?lang=cn) 与 [TT2 Wiki](https://tt2.wiki/en/alchemy-lab) 用于核对材料组合。英文名参考 [Skill Tree](https://tt2.wiki/en/skill-tree) 和 [Equipment](https://tt2.wiki/en/equipment)。16 张材料图来自 TT2Optimiser-2 的本地素材，见 [许可文件](src/ingredients/LICENSE.txt)。奖励和技能图标为自绘示意。
- 仓库提供的是玩家工具，非 Game Hive 官方产品。数据为固定快照，换季后需核对 `src/season.json` 和界面说明。技能表和模型在 `src/data.json`，可用 `python tools/data.py` 按固定版本重新生成技能数据。
- `critter.html` 保留独立求解器。运行 `python tools/build.py` 把页面、数值表、求解器打包为公开版 `index.html`。发布 GitHub Pages 时使用 main 分支根目录。普通网页无需后端或 npm。
- 完整回归测试使用 Node.js 22+，先 `npm ci --ignore-scripts`，再 `npm test`。接口测试使用虚构数据。

<details>
<summary>可选的 Game Hive 官方 API 本机服务</summary>

如有开发者应用令牌，可在项目根目录安装上述依赖后，在 Windows PowerShell 运行 `.\tools\start-local.ps1`，按提示输入应用令牌。打开 http://127.0.0.1:17862/ ，点「导入账号 → 官方 API 同步」，输入玩家令牌并核对合并预览。用 Ctrl+C 停止本机服务。

服务仅监听本机地址，向 Game Hive 请求技能树、技能点、最高关卡、套装、纪念碑和赛季收支。请求后冷却两分钟。GitHub Pages 没有托管令牌服务。请勿把应用令牌放在网页或版本库中。详见 [Game Hive API](https://tt2-docs.gamehivegames.com/)。

</details>
