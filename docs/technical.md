<a id="technical"></a>

## ⚙️ 技术文档

以下为进阶查阅内容，普通用户完成配置无需阅读。各模块标注适用版本，数据按版本分别查阅。

<a id="full-defaults"></a>

<details>
<summary><strong>🟣 Full 完整版策略组及默认出口（36 组）</strong></summary>

默认选中按地区存在性在生成时决定。地区状态分三态：静态节点已确认存在、已确认缺失、动态 Provider 尚未确认。

普通业务优先已确认存在的地区。指定地区均未确认存在时（未确认或全部缺失），默认「默认代理」。

Netflix、Disney、TikTok、PayPal 为地区受限业务。无已确认地区时，取优先顺序中第一个尚未确认的地区；指定地区全部确认缺失时，默认指向首选空地区组（REJECT），不自动回退通用代理。

动态 Provider 存在时，无静态节点的地区一律视为尚未确认，实际成员由内核按 filter 筛选。

界面可选项排列顺序、生成配置时的默认地区优先顺序、运行时自动故障转移是三个不同概念：Select 策略组不会按照生成时的地区优先顺序自动切换，当前选中成员失效时也不会自动改选。客户端已保存的历史选择可能影响首次应用后的实际显示结果，与生成时的默认选中不完全一致。

地区优先顺序表（生成时默认选择顺序）：

| 策略组 | 地区优先顺序 |
|---|---|
| Threads | 香港 → 新加坡 → 美国 |
| instagram | 香港 → 新加坡 → 美国 |
| X | 香港 → 新加坡 → 日本 → 美国 |
| Reddit | 香港 → 新加坡 → 美国 |
| Telegram | 新加坡 → 香港 |
| Youtube | 香港 → 新加坡 → 日本 → 台湾 → 美国 |
| Netflix | 新加坡 → 香港 → 日本 → 台湾 → 美国 |
| Disney | 香港 → 新加坡 → 日本 → 台湾 → 美国 |
| TikTok | 日本 → 新加坡 → 台湾 → 美国 |
| Github | 香港 → 新加坡 → 日本 |
| GooglePlay | 香港 → 日本 → 台湾 → 美国 |
| Google | 香港 → 新加坡 → 日本 → 美国 |
| Steam | 香港 → 日本 → 美国 |
| PayPal | 香港 → 美国 |
| GlobalMedia | 香港 → 新加坡 → 日本 → 美国 |

Spotify 固定默认「默认代理」；BiliBili、Apple、Microsoft、SteamCN 固定默认 DIRECT；五个 AI 组固定默认 ⭐ AI专线。Telegram、Netflix、TikTok 的界面选项排列顺序与优先顺序不同，默认选中由生成结果决定。

| 策略组 | 类型 | 默认选中 | 选项 |
|---|---|---|---|
| 默认代理 | select | 智能优选 | 手动选择、延迟优选、故障转移、智能优选、🇭🇰 Hong Kong、🇸🇬 Singapore、🇯🇵 Japan、🇨🇳 Taiwan、🇺🇸 United States、DIRECT |
| 手动选择 | select | 首个有效节点 | 全部有效节点 |
| 延迟优选 | url-test | 自动 | 全部有效节点 |
| 故障转移 | fallback | 自动 | 全部有效节点 |
| 智能优选 | smart | 自动 | 全部有效节点 |
| ChatGPT | select | ⭐ AI专线 | ⭐ AI专线、🇺🇸 United States、🇸🇬 Singapore、🇯🇵 Japan |
| Claude | select | ⭐ AI专线 | ⭐ AI专线、🇺🇸 United States、🇸🇬 Singapore、🇯🇵 Japan |
| Muse | select | ⭐ AI专线 | ⭐ AI专线、🇺🇸 United States、🇸🇬 Singapore、🇯🇵 Japan |
| Gemini | select | ⭐ AI专线 | ⭐ AI专线、🇺🇸 United States、🇸🇬 Singapore、🇯🇵 Japan |
| AI服务 | select | ⭐ AI专线 | ⭐ AI专线、🇺🇸 United States、🇸🇬 Singapore、🇯🇵 Japan |
| Threads | select | 🇭🇰 Hong Kong | 默认代理、🇭🇰 Hong Kong、🇸🇬 Singapore、🇺🇸 United States |
| instagram | select | 🇭🇰 Hong Kong | 默认代理、🇭🇰 Hong Kong、🇸🇬 Singapore、🇺🇸 United States |
| X | select | 🇭🇰 Hong Kong | 默认代理、🇭🇰 Hong Kong、🇸🇬 Singapore、🇯🇵 Japan、🇺🇸 United States |
| Reddit | select | 🇭🇰 Hong Kong | 默认代理、🇭🇰 Hong Kong、🇸🇬 Singapore、🇺🇸 United States |
| Telegram | select | 🇸🇬 Singapore | 默认代理、🇭🇰 Hong Kong、🇸🇬 Singapore、手动选择 |
| Youtube | select | 🇭🇰 Hong Kong | 默认代理、🇭🇰 Hong Kong、🇸🇬 Singapore、🇯🇵 Japan、🇨🇳 Taiwan、🇺🇸 United States |
| Netflix | select | 🇸🇬 Singapore | 🇭🇰 Hong Kong、🇸🇬 Singapore、🇯🇵 Japan、🇨🇳 Taiwan、🇺🇸 United States、手动选择 |
| Disney | select | 🇭🇰 Hong Kong | 🇭🇰 Hong Kong、🇸🇬 Singapore、🇯🇵 Japan、🇨🇳 Taiwan、🇺🇸 United States、手动选择 |
| TikTok | select | 🇯🇵 Japan | 🇸🇬 Singapore、🇯🇵 Japan、🇨🇳 Taiwan、🇺🇸 United States、手动选择 |
| Spotify | select | 默认代理 | 默认代理、🇭🇰 Hong Kong、🇸🇬 Singapore、🇯🇵 Japan、🇺🇸 United States |
| BiliBili | select | DIRECT | DIRECT、🇭🇰 Hong Kong、🇨🇳 Taiwan |
| Github | select | 🇭🇰 Hong Kong | 默认代理、🇭🇰 Hong Kong、🇸🇬 Singapore、🇯🇵 Japan |
| GooglePlay | select | 🇭🇰 Hong Kong | 默认代理、🇭🇰 Hong Kong、🇯🇵 Japan、🇨🇳 Taiwan、🇺🇸 United States |
| Google | select | 🇭🇰 Hong Kong | 默认代理、🇭🇰 Hong Kong、🇸🇬 Singapore、🇯🇵 Japan、🇺🇸 United States |
| Apple | select | DIRECT | DIRECT、默认代理、🇭🇰 Hong Kong、🇺🇸 United States |
| Microsoft | select | DIRECT | DIRECT、默认代理、🇭🇰 Hong Kong、🇺🇸 United States |
| SteamCN | select | DIRECT | DIRECT、默认代理 |
| Steam | select | 🇭🇰 Hong Kong | 默认代理、🇭🇰 Hong Kong、🇯🇵 Japan、🇺🇸 United States、DIRECT |
| PayPal | select | 🇭🇰 Hong Kong | 🇭🇰 Hong Kong、🇺🇸 United States、DIRECT、手动选择 |
| GlobalMedia | select | 🇭🇰 Hong Kong | 默认代理、🇭🇰 Hong Kong、🇸🇬 Singapore、🇯🇵 Japan、🇺🇸 United States |
| 🇭🇰 Hong Kong | select | 首个该地区节点 | 该地区全部节点 |
| 🇸🇬 Singapore | select | 首个该地区节点 | 该地区全部节点 |
| 🇯🇵 Japan | select | 首个该地区节点 | 该地区全部节点 |
| 🇨🇳 Taiwan | select | 首个该地区节点 | 该地区全部节点 |
| 🇺🇸 United States | select | 首个该地区节点 | 该地区全部节点 |
| ⭐ AI专线 | fallback | 自动 | 美/日/新取样节点（静态 5/3/2） |

</details>

<details>
<summary><strong>🔵 Standard 通用版策略组及默认出口（15 组）</strong></summary>

Standard 默认值固定，不做地区存在性选择。分类合并关系如下：

| 分类组 | 合并的业务 |
|---|---|
| AI服务 | ChatGPT、Claude、Muse、Gemini 与 AI 综合规则 |
| 社交媒体 | Threads、Instagram、X、Reddit、Telegram |
| 流媒体 | YouTube、Netflix、Disney、TikTok、Spotify 与 GlobalMedia |
| Google服务 | Google、Google Play |
| 系统服务 | Apple、Microsoft |
| 游戏平台 | Steam |

BiliBili 与 SteamCN 命中规则集时默认直连，GitHub 指向默认代理，PayPal 无独立组。

| 策略组 | 类型 | 默认选中 | 选项 |
|---|---|---|---|
| 默认代理 | select | 智能优选 | 手动选择、智能优选、🇭🇰 Hong Kong、🇸🇬 Singapore、🇯🇵 Japan、🇨🇳 Taiwan、🇺🇸 United States、DIRECT |
| 手动选择 | select | 首个有效节点 | 全部有效节点 |
| 智能优选 | smart | 自动 | 全部有效节点 |
| AI服务 | select | ⭐ AI专线 | ⭐ AI专线、🇺🇸 United States、🇸🇬 Singapore、🇯🇵 Japan |
| 社交媒体 | select | 默认代理 | 默认代理、🇭🇰 Hong Kong、🇸🇬 Singapore、🇯🇵 Japan、🇺🇸 United States |
| 流媒体 | select | 默认代理 | 默认代理、🇭🇰 Hong Kong、🇸🇬 Singapore、🇯🇵 Japan、🇨🇳 Taiwan、🇺🇸 United States、手动选择 |
| Google服务 | select | 默认代理 | 默认代理、🇭🇰 Hong Kong、🇸🇬 Singapore、🇯🇵 Japan、🇺🇸 United States |
| 系统服务 | select | DIRECT | DIRECT、默认代理、🇭🇰 Hong Kong、🇺🇸 United States |
| 游戏平台 | select | 默认代理 | 默认代理、🇭🇰 Hong Kong、🇯🇵 Japan、🇺🇸 United States、DIRECT |
| 🇭🇰 Hong Kong | select | 首个该地区节点 | 该地区全部节点 |
| 🇸🇬 Singapore | select | 首个该地区节点 | 该地区全部节点 |
| 🇯🇵 Japan | select | 首个该地区节点 | 该地区全部节点 |
| 🇨🇳 Taiwan | select | 首个该地区节点 | 该地区全部节点 |
| 🇺🇸 United States | select | 首个该地区节点 | 该地区全部节点 |
| ⭐ AI专线 | fallback | 自动 | 美/日/新取样节点（静态 5/3/2） |

</details>

<details>
<summary><strong>🟢 Lite 精简版策略组及默认出口（3 组）</strong></summary>

| 策略组 | 类型 | 默认选中 | 选项 |
|---|---|---|---|
| 默认代理 | select | 自动选择 | 自动选择、手动选择、DIRECT |
| 手动选择 | select | 首个有效节点 | 全部有效节点 |
| 自动选择 | url-test | 自动 | 全部有效节点 |

</details>

<details>
<summary><strong>🌍 地区识别与节点筛选机制</strong></summary>

地区关键词由统一数据源 `PORTABLE_REGION_DEFS` 维护，静态分类、动态地区 `filter` / `exclude-filter` 与 AI 专线动态歧义排除同源生成。关键词按旗帜与国名、城市名、国家/地区缩写、机场代码、运营商关键词与弱识别词分组；台湾新增 `taipei` 与 `臺灣`，香港保留单字「港」但排除「南港」「小港」（避免台北南港、臺北南港、高雄小港等台湾地名触发港台双命中），美国保留机场代码 `SEA`（`SG-SEA` 等歧义组合保守排除）。静态节点必须恰好命中一个地区才进入该地区组；多地区中转/歧义节点不进入任一地区组与 AI 专线，但保留在通用组。名称识别不等于真实出口 IP 地理位置验证。

公告/伪节点排除规则（三版一致）：`reset`、`expir`、`traffic`、`remaining`、`website` 均带严格英文边界；`telegram` / `tg` 仅在群组、频道、客服、公告等通知语境下排除（保留 `Telegram专线`、`TG 日本专线` 等真实节点）；`GB`/`TB` 仅在流量/配额语境、比例格式或纯容量公告中排除（保留 `香港 10GB 专线`、`US 1Gbps` 等速率/规格节点）；纯链接公告行会被排除。节点重名、与策略组或内置保留名重名、失效的 `dialer-proxy` / Provider 代理引用与确定性循环依赖会报错中止；Provider 内部节点的链式引用在脚本阶段不可见，无法完整验证。

</details>

<details>
<summary><strong>🔎 完整正则表达式</strong></summary>

香港：

```regex
(?i)🇭🇰|香港|hong\s*kong|九龙|九龍|新界|沙田|荃湾|荃灣|观塘|觀塘|kowloon|(?:^|[^南小])港|(?:^|[^a-z])(?:hkg?|hkt|hkbn|hkix)(?:[^a-z]|$)
```

新加坡：

```regex
(?i)🇸🇬|新加坡|狮城|獅城|singapore|樟宜|changi|(?:^|[^a-z])(?:sgp?|sin)(?:[^a-z]|$)
```

日本：

```regex
(?i)🇯🇵|日本|japan|东京|東京|大阪|埼玉|名古屋|福冈|福岡|札幌|神户|神戶|京都|横滨|橫濱|仙台|tokyo|osaka|nagoya|fukuoka|sapporo|kobe|kyoto|yokohama|sendai|软银|軟銀|softbank|(?:^|[^a-z])(?:jpn?|tyo|nrt|kix|ngo|fuk|cts|iij)(?:[^a-z]|$)
```

美国：

```regex
(?i)🇺🇸|美国|美國|美西|美东|美東|united\s*states|洛杉矶|洛杉磯|圣何塞|聖何塞|西雅图|西雅圖|硅谷|矽谷|纽约|紐約|芝加哥|达拉斯|達拉斯|阿什本|俄勒冈|俄勒岡|迈阿密|邁阿密|华盛顿|華盛頓|凤凰城|鳳凰城|休斯顿|休斯頓|亚特兰大|亞特蘭大|丹佛|波特兰|波特蘭|拉斯维加斯|底特律|波士顿|波士頓|费城|費城|盐湖城|鹽湖城|檀香山|安克雷奇|los\s*angeles|san\s*jose|seattle|new\s*york|chicago|dallas|phoenix|houston|atlanta|denver|portland|las\s*vegas|detroit|boston|philadelphia|honolulu|anchorage|(?:^|[^a-z])(?:usa?|lax|sjc|sea|nyc|sfo|ord|dfw|iad|atl|den|bos|mia|iah|phx|las|dtw|msp|slc|pdx|hnl|anc|ewr|lga|phl|pit|bwi|dca|clt|mci|stl|bna)(?:[^a-z]|$)
```

台湾（组名使用 🇨🇳，识别包含 🇹🇼）：

```regex
(?i)🇹🇼|台湾|台灣|臺灣|taiwan|台北|臺北|新北|彰化|高雄|台中|臺中|台南|臺南|桃园|桃園|新竹|基隆|嘉义|嘉義|花莲|花蓮|宜兰|宜蘭|屏东|屏東|taipei|kaohsiung|taichung|tainan|hinet|(?:^|[^a-z])(?:twn?|tpe|khh|rmq)(?:[^a-z]|$)
```

伪节点排除（四段）：

```regex
(?i)剩余|剩餘|已用|流量\s*[:：]|^\s*\d+(?:\.\d+)?\s*(?:GB|TB)\s*$|\d+(?:\.\d+)?\s*(?:GB|TB)\s*/\s*\d+(?:\.\d+)?\s*(?:GB|TB)(?:[^a-z]|$)|(?:流量|可用|余额|餘額|用量|消耗|quota|data|used|left)\s*[:：]?\s*\d+(?:\.\d+)?\s*(?:GB|TB)(?:[^a-z]|$)|\d+(?:\.\d+)?\s*(?:GB|TB)\s*(?:可用|剩余|剩餘|已用|left|used|remaining|total)|(?:^|[^a-z])(?:traffic|remaining)(?:[^a-z]|$)
(?i)到期|过期|過期|有效期|(?:^|[^a-z])expir(?:e|ed|es|ing|y|ation)?(?:[^a-z]|$)
(?i)重置|(?:^|[^a-z])reset(?:[^a-z]|$)
(?i)官网|官網|网址|網址|域名|公告|套餐|客服|群组|群組|频道|頻道|说明|說明|教程|失联|失聯|测试节点|測試節點|失效节点|失效節點|(?:^|[^a-z])website(?:[^a-z]|$)|(?:^|[^a-z])(?:telegram|tg)\s*(?:群|群组|群組|频道|頻道|客服|公告|通知|bot|group|channel|support|official|link|t\.me|https?://|@|[:：])|(?:群|群组|群組|频道|頻道|客服|公告|通知|联系|聯繫|关注|關注|加入|官网|官網|官方|防失联|防失聯)\s*[:：]?\s*(?:telegram|tg)(?:[^a-z]|$)|^\s*(?:https?://|t\.me/)\S*\s*$
```

</details>

<details>
<summary><strong>🤖 AI 专线取样与倍率评分机制（Standard / Full）</strong></summary>

静态节点按美国最多 5 个、日本最多 3 个、新加坡最多 2 个取样，保持美国 → 日本 → 新加坡的故障转移优先顺序。每地区内低倍率优先，未标注倍率按 1 倍计；同倍率时名称含「专线/优化/精品/高速/直连」等词者优先，再保持订阅顺序。倍率优先只是静态排序规则，不代表低倍率节点速度或稳定性更好。

动态 Provider 节点不受 5/3/2 数量限制，也不做倍率排序，由内核按 Provider 顺序追加，不保证严格遵循美国、日本、新加坡顺序。AI 专线动态歧义排除与静态地区识别由统一词库 `PORTABLE_REGION_DEFS` 生成（共 15 条无环视表达式），覆盖旗帜、国名、城市、缩写、机场代码、运营商关键词及单字符分隔组合（含数字分隔，如 `US1JP`、`LAX-TYO`、`洛杉矶-东京`、`软银-美国`、`SG-SEA`），同时保留严格英文边界避免误排 `日本-PLUS`、`USDT 日本01`、`ASUS 日本` 等节点。对于未收录的特殊命名或机场自定义简称，仍可能存在识别残余差异。

AI 专线为 Fallback 类型，空组时 `empty-fallback: REJECT`，不回退直连、通用代理或未指定地区。

</details>

<details>
<summary><strong>🩺 健康检查参数</strong></summary>

健康检查由客户端内核运行；动态 Provider 自身的健康检查行为还取决于原订阅与内核实现。共同参数：lazy 开启、timeout 5000ms、max-failed-times 2、空组 empty-fallback 为 REJECT。tolerance 50 仅 URL-Test 类型组有，Fallback 与 Smart 无此参数。

通用健康检查地址（期望状态 204）：

```text
https://www.gstatic.com/generate_204
```

AI 专线健康检查地址（期望状态 200）：

```text
https://chatgpt.com/cdn-cgi/trace
```

各版本差异：

| 版本 | 组 | 类型 | 间隔（秒） |
|---|---|---|---:|
| Full | 延迟优选 | url-test | 900 |
| Full | 故障转移 | fallback | 1200 |
| Full | 智能优选 | smart | 900 |
| Full / Standard | ⭐ AI专线 | fallback | 600 |
| Standard | 智能优选 | smart | 900 |
| Lite | 自动选择 | url-test | 900 |

普通故障转移与 AI 专线对照：

| 项目 | 普通故障转移 | ⭐ AI专线 |
|---|---|---|
| 适用版本 | Full | Standard / Full |
| 节点范围 | 全部符合条件的有效节点 | 美国、日本、新加坡节点 |
| 静态节点数量 | 无静态数量上限 | 美国最多 5 个、日本最多 3 个、新加坡最多 2 个 |
| 动态节点 | 通过 `use` 引入，`exclude-filter` 排除不符合条件的节点，无独立 `filter` 字段 | 通过 `use` 引入，`filter` 与 `exclude-filter` 做地区筛选；不受静态数量限制，不保证严格地区顺序 |
| 健康检查地址 | 通用地址，期望状态 204 | AI 地址，期望状态 200 |
| 健康检查间隔 | 1200 秒 | 600 秒 |
| 空组处理 | empty-fallback REJECT | empty-fallback REJECT |

三种状态的区别：没有符合条件的节点（空组，empty-fallback REJECT）；有节点但健康检查全部失败（不等于必然拒绝连接，内核可能仍尝试首个成员）；健康检查正常但具体服务不可访问。

AI 专线检查地址返回 200 只说明该检测端点可达，不代表 Claude、Gemini、Muse 等全部 AI 服务均可正常使用。

</details>

<details>
<summary><strong>📊 远程规则集统计与共同参数</strong></summary>

共同参数：type http、behavior classical、format yaml、interval 86400、经默认代理下载。缓存目录：Full `./ruleset/nico-flow-v2/`，Standard `./ruleset/nico-flow-standard/`，Lite `./ruleset/nico-flow-lite/`。

三版本远程规则总量与体积（2026-12-27 下载实测，未去重）：

| 版本 | 远程规则集数量 | 规则条目数量 | 数据体积 |
|---|---:|---:|---:|
| Lite | 3 | 约 7,245 条 | 242 KB |
| Standard | 15 | 约 14,750 条 | 516 KB |
| Full | 27 | 约 132,049 条 | 4.07 MB |

其中 ChinaMax 约 123,643 条 / 3.76MB，ChinaLite 约 6,860 条 / 228KB。以上为历史下载测试结果，远程内容可能随维护者更新而变化；条目数量或体积差异不直接换算为内存占用、耗电或网络速度改善比例，规则集下载成功也不等于业务分流完全正确。

</details>

<details>
<summary><strong>🟣 Full 远程规则集清单（27 个）</strong></summary>

**Lan** → DIRECT（缓存 `./ruleset/nico-flow-v2/lan.yaml`）

```text
https://raw.githubusercontent.com/Amnesiash/ladder_rules_script/main/rules/mihomo/lan.yaml
```

**OpenAI** → ChatGPT（缓存 `./ruleset/nico-flow-v2/openai.yaml`）

```text
https://raw.githubusercontent.com/VPSDance/ai-proxy-rules/main/rules/clash/openai.yaml
```

**Claude** → Claude（缓存 `./ruleset/nico-flow-v2/claude.yaml`）

```text
https://raw.githubusercontent.com/bgpeer/rules/main/clash/anthropic.yaml
```

**MuseAI** → Muse（缓存 `./ruleset/nico-flow-v2/museai.yaml`）

```text
https://raw.githubusercontent.com/hbs1313/surgerule/main/muse.yaml
```

**Gemini** → Gemini（缓存 `./ruleset/nico-flow-v2/gemini.yaml`）

```text
https://raw.githubusercontent.com/VPSDance/ai-proxy-rules/main/rules/clash/google-ai.yaml
```

**AI规则** → AI服务（缓存 `./ruleset/nico-flow-v2/ai-general.yaml`）

```text
https://raw.githubusercontent.com/heimian0722-hash/clashrule/main/AI-Domain.yaml
```

**Apple** → Apple（缓存 `./ruleset/nico-flow-v2/apple.yaml`）

```text
https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/Apple/Apple_No_Resolve.yaml
```

**BiliBili** → BiliBili（缓存 `./ruleset/nico-flow-v2/bilibili.yaml`）

```text
https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/BiliBili/BiliBili_No_Resolve.yaml
```

**Netflix** → Netflix（缓存 `./ruleset/nico-flow-v2/netflix.yaml`）

```text
https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/Netflix/Netflix_No_Resolve.yaml
```

**Disney** → Disney（缓存 `./ruleset/nico-flow-v2/disney.yaml`）

```text
https://raw.githubusercontent.com/Valiumlove/MultiClientProxyCore/main/rules/Mihomo/Disney.yaml
```

**TikTok** → TikTok（缓存 `./ruleset/nico-flow-v2/tiktok.yaml`）

```text
https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/TikTok/TikTok.yaml
```

**Spotify** → Spotify（缓存 `./ruleset/nico-flow-v2/spotify.yaml`）

```text
https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/Spotify/Spotify_No_Resolve.yaml
```

**Google** → Google（缓存 `./ruleset/nico-flow-v2/google.yaml`）

```text
https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/Google/Google_No_Resolve.yaml
```

**SteamCN** → SteamCN（缓存 `./ruleset/nico-flow-v2/steamcn.yaml`）

```text
https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/classical/steam@cn.yaml
```

**Steam** → Steam（缓存 `./ruleset/nico-flow-v2/steam.yaml`）

```text
https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/Steam/Steam_No_Resolve.yaml
```

**Microsoft** → Microsoft（缓存 `./ruleset/nico-flow-v2/microsoft.yaml`）

```text
https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/Microsoft/Microsoft.yaml
```

**PayPal** → PayPal（缓存 `./ruleset/nico-flow-v2/paypal.yaml`）

```text
https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/PayPal/PayPal.yaml
```

**Telegram** → Telegram（缓存 `./ruleset/nico-flow-v2/telegram.yaml`）

```text
https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/Telegram/Telegram_No_Resolve.yaml
```

**GlobalMedia** → GlobalMedia（缓存 `./ruleset/nico-flow-v2/globalmedia.yaml`）

```text
https://raw.githubusercontent.com/LM-Firefly/Rules/master/Clash-RuleSet-Classical/GlobalMedia.yaml
```

**ChinaMax** → DIRECT（缓存 `./ruleset/nico-flow-v2/chinamax.yaml`）

```text
https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/ChinaMax/ChinaMax.yaml
```

**threads** → Threads（缓存 `./ruleset/nico-flow-v2/threads.yaml`）

```text
https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/Threads/Threads.yaml
```

**instagram** → instagram（缓存 `./ruleset/nico-flow-v2/instagram.yaml`）

```text
https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/Instagram/Instagram.yaml
```

**twitter** → X（缓存 `./ruleset/nico-flow-v2/twitter.yaml`）

```text
https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/Twitter/Twitter.yaml
```

**reddit** → Reddit（缓存 `./ruleset/nico-flow-v2/reddit.yaml`）

```text
https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/Reddit/Reddit.yaml
```

**youtube** → Youtube（缓存 `./ruleset/nico-flow-v2/youtube.yaml`）

```text
https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/YouTube/YouTube.yaml
```

**github** → Github（缓存 `./ruleset/nico-flow-v2/github.yaml`）

```text
https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/GitHub/GitHub.yaml
```

**google-play** → GooglePlay（缓存 `./ruleset/nico-flow-v2/google-play.yaml`）

```text
https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/classical/google-play.yaml
```

</details>

<details>
<summary><strong>🔵 Standard 远程规则集清单（15 个）</strong></summary>

**Lan** → DIRECT（缓存 `./ruleset/nico-flow-standard/lan.yaml`）

```text
https://raw.githubusercontent.com/Amnesiash/ladder_rules_script/main/rules/mihomo/lan.yaml
```

**AI规则** → AI服务（缓存 `./ruleset/nico-flow-standard/ai-general.yaml`）

```text
https://raw.githubusercontent.com/heimian0722-hash/clashrule/main/AI-Domain.yaml
```

**SocialWorld** → 社交媒体（缓存 `./ruleset/nico-flow-standard/socialworld.yaml`）

```text
https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/classical/category-social-media-!cn.yaml
```

**Telegram** → 社交媒体（缓存 `./ruleset/nico-flow-standard/telegram.yaml`）

```text
https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/Telegram/Telegram_No_Resolve.yaml
```

**Reddit** → 社交媒体（缓存 `./ruleset/nico-flow-standard/reddit.yaml`）

```text
https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/Reddit/Reddit.yaml
```

**GlobalMedia** → 流媒体（缓存 `./ruleset/nico-flow-standard/globalmedia.yaml`）

```text
https://raw.githubusercontent.com/LM-Firefly/Rules/master/Clash-RuleSet-Classical/GlobalMedia.yaml
```

**Netflix** → 流媒体（缓存 `./ruleset/nico-flow-standard/netflix.yaml`）

```text
https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/Netflix/Netflix_No_Resolve.yaml
```

**Google** → Google服务（缓存 `./ruleset/nico-flow-standard/google.yaml`）

```text
https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/Google/Google_No_Resolve.yaml
```

**Apple** → 系统服务（缓存 `./ruleset/nico-flow-standard/apple.yaml`）

```text
https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/Apple/Apple_No_Resolve.yaml
```

**Microsoft** → 系统服务（缓存 `./ruleset/nico-flow-standard/microsoft.yaml`）

```text
https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/Microsoft/Microsoft.yaml
```

**SteamCN** → DIRECT（缓存 `./ruleset/nico-flow-standard/steamcn.yaml`）

```text
https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/classical/steam@cn.yaml
```

**Steam** → 游戏平台（缓存 `./ruleset/nico-flow-standard/steam.yaml`）

```text
https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/Steam/Steam_No_Resolve.yaml
```

**Github** → 默认代理（缓存 `./ruleset/nico-flow-standard/github.yaml`）

```text
https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/GitHub/GitHub.yaml
```

**BiliBili** → DIRECT（缓存 `./ruleset/nico-flow-standard/bilibili.yaml`）

```text
https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/BiliBili/BiliBili_No_Resolve.yaml
```

**ChinaLite** → DIRECT（缓存 `./ruleset/nico-flow-standard/chinalite.yaml`）

```text
https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo-lite/geosite/classical/cn.yaml
```

</details>

<details>
<summary><strong>🟢 Lite 远程规则集清单（3 个）</strong></summary>

**Lan** → DIRECT（缓存 `./ruleset/nico-flow-lite/lan.yaml`）

```text
https://raw.githubusercontent.com/Amnesiash/ladder_rules_script/main/rules/mihomo/lan.yaml
```

**AI规则** → 默认代理（缓存 `./ruleset/nico-flow-lite/ai-general.yaml`）

```text
https://raw.githubusercontent.com/heimian0722-hash/clashrule/main/AI-Domain.yaml
```

**ChinaLite** → DIRECT（缓存 `./ruleset/nico-flow-lite/china-lite.yaml`）

```text
https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo-lite/geosite/classical/cn.yaml
```

</details>

<details>
<summary><strong>🌐 DNS 配置详解</strong></summary>

三版 DNS 仅国内规则集引用不同：Full 为 `rule-set:Lan,ChinaMax`，Standard 与 Lite 为 `rule-set:Lan,ChinaLite`。ChinaLite 是轻量国内域名规则，覆盖范围小于 ChinaMax，另有 GEOIP,CN 辅助国内 IP 直连。实际解析路径以规则命中及内核运行结果为准，不承诺所有国内域名或所有境外域名一定使用特定 DNS。

| 配置字段 | 脚本配置 | 主要用途 |
|---|---|---|
| `enhanced-mode` / `fake-ip-range` | Fake-IP，198.18.0.1/16 | 为域名分配虚拟 IP |
| `listen` | 127.0.0.1:1053 | 本地 DNS 监听 |
| `respect-rules` | 开启 | 解析遵循分流规则 |
| `default-nameserver` | 223.5.5.5、119.29.29.29 | DNS 上游域名的基础解析，不是普通业务域名的统一默认解析上游 |
| `nameserver` | Cloudflare 与 Google DoH（下方地址） | 常规 DNS 上游 |
| `proxy-server-nameserver` | 国内 DoH（下方地址） | 代理服务器域名解析 |
| `direct-nameserver` | 国内 DoH（下方地址） | 直连目标域名解析 |
| `nameserver-policy` | 按 Lan、ChinaMax（Full）或 ChinaLite（Standard / Lite）规则集指定国内 DoH | 按规则集指定解析策略 |

`nameserver` 的 DoH 地址：

```text
https://1.1.1.1/dns-query
```

```text
https://dns.google/dns-query
```

国内 DoH 地址（`proxy-server-nameserver`、`direct-nameserver`、`nameserver-policy` 共用）：

```text
https://223.5.5.5/dns-query
```

```text
https://doh.pub/dns-query
```

Fake-IP 过滤包含局域网、时间同步、STUN、推送等 20 项，完整列表见脚本源码。

</details>

<details>
<summary><strong>📡 Sniffer 域名嗅探详解</strong></summary>

三版一致：启用嗅探，force-dns-mapping 与 parse-pure-ip 开启，override-destination 关闭；HTTP 端口 80、8080-8880（覆盖目标），TLS 与 QUIC 端口 443、8443；跳过 Mijia Cloud 与 +.push.apple.com。普通用户无需调整。

</details>

<details>
<summary><strong>🎨 图标资源与映射（说明）</strong></summary>

图标为远程资源，加载失败只影响显示。Full 36 组共 34 个唯一 URL（AI服务与 ⭐ AI专线共用，SteamCN 与 Steam 共用）；Standard 15 组共 14 个唯一 URL；Lite 3 组共 3 个。

</details>

<details>
<summary><strong>🟣 Full 图标映射（36 组）</strong></summary>

**默认代理**

```text
https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Direct.png
```

**手动选择**

```text
https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Available.png
```

**延迟优选**

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Auto.svg
```

**故障转移**

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Loop.svg
```

**智能优选**

```text
https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/ULB.png
```

**ChatGPT**

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/ChatGPT%281%29.svg
```

**Claude**

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Claude.svg
```

**Muse**

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Muse.svg
```

**Gemini**

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Gemini.svg
```

**AI服务**

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/AI.svg
```

**Threads**

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Threads.svg
```

**instagram**

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Instagram.svg
```

**X**

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/X.svg
```

**Reddit**

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Reddit.svg
```

**Telegram**

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Telegram.svg
```

**Youtube**

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/YouTube.svg
```

**Netflix**

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Netflix.svg
```

**Disney**

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Disney%2B.svg
```

**TikTok**

```text
https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/TikTok.png
```

**Spotify**

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Spotify.svg
```

**BiliBili**

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Bilibili.svg
```

**Github**

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/GitHub.svg
```

**GooglePlay**

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/GooglePlay.svg
```

**Google**

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Google.svg
```

**Apple**

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Apple.svg
```

**Microsoft**

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Microsoft.svg
```

**SteamCN**

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Steam.svg
```

**Steam**

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Steam.svg
```

**PayPal**

```text
https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/PayPal.png
```

**GlobalMedia**

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Media.svg
```

**🇭🇰 Hong Kong**

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/flag/Square_Hong_Kong.svg
```

**🇸🇬 Singapore**

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/flag/Square_Singapore.svg
```

**🇯🇵 Japan**

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/flag/Square_Japan.svg
```

**🇨🇳 Taiwan**

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/flag/Square_China_Taiwan.svg
```

**🇺🇸 United States**

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/flag/Square_United_States.svg
```

**⭐ AI专线**

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/AI.svg
```

</details>

<details>
<summary><strong>🔵 Standard 图标映射（15 组）</strong></summary>

**默认代理**

```text
https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Direct.png
```

**手动选择**

```text
https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Available.png
```

**智能优选**

```text
https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/ULB.png
```

**AI服务**

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/AI.svg
```

**社交媒体**

```text
https://raw.githubusercontent.com/Zerolost/VqssLs/main/icon/icons/app/lovekey.png
```

**流媒体**

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Media.svg
```

**Google服务**

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Google.svg
```

**系统服务**

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/AppleUpdate.svg
```

**游戏平台**

```text
https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Game.png
```

**🇭🇰 Hong Kong**

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/flag/Square_Hong_Kong.svg
```

**🇸🇬 Singapore**

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/flag/Square_Singapore.svg
```

**🇯🇵 Japan**

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/flag/Square_Japan.svg
```

**🇨🇳 Taiwan**

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/flag/Square_China_Taiwan.svg
```

**🇺🇸 United States**

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/flag/Square_United_States.svg
```

**⭐ AI专线**

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/AI.svg
```

</details>

<details>
<summary><strong>🟢 Lite 图标映射（3 组）</strong></summary>

**默认代理**

```text
https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Direct.png
```

**手动选择**

```text
https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Available.png
```

**自动选择**

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Auto.svg
```

</details>

<details>
<summary><strong>🧪 测试、性能与已知限制</strong></summary>

测试日期 2026-12-29，执行环境为 Node.js v22.23.5 与 Rust `regex` 1.x（`rustc 1.100.0`）。验证状态如下：

| 测试项目 | 验证状态 | 说明 |
|---|---|---|
| JavaScript 语法检查 | 已完成 | 三版脚本（`node --check`） |
| Node.js 自动化回归测试 | 已完成 | `node tests/regression.js`（55 项全通过） |
| Rust `regex` 编译与匹配 | 已完成 | 全部 24 条唯一配置正则通过编译与用例验证 |
| 第三方资源检测 | 已完成 | `node tests/check-resources.js`（66 个 URL 全可达，1 条兼容性告警） |
| Concord 内核运行 | 未系统完成 | 以实际设备结果为准 |
| FlClash 真机验证 | 未系统完成 | 三版均未系统完成 |
| 桌面端与 GitHub 移动端渲染 | 未系统完成 | 尚无实际渲染测试记录 |

自动化校验命令（本地与 GitHub Actions）：

```bash
node tests/regression.js        # 离线回归测试与 100/500/2000/5000 节点性能基准
node tests/check-resources.js   # 第三方规则集与图标定期/手动检查（独立于基础回归）
```

仓库配置了两套 GitHub Actions 工作流：`.github/workflows/validate.yml` 在 `push` 与 `pull_request` 时运行语法与离线回归测试（只读权限，不依赖第三方资源实时在线状态）；`.github/workflows/check-resources.yml` 支持手动触发及每周一 UTC 04:00 定期检测第三方规则集与图标可用性、YAML 格式、域名重叠及宽泛域名覆盖。

性能中位数（Node v22.23.5，预热 2 次；≤2000 节点测 9 次，5000 节点测 5 次）：Full 约 100/500/2000/5000 节点 = 4.9 / 23.6 / 98.9 / 312.3 ms；Standard 约 4.3 / 21.4 / 86.9 / 252.5 ms；Lite 约 1.0 / 4.3 / 23.0 / 85.5 ms。模拟耗时仅反映脚本执行时间，不代表实际网络速度、内存占用或续航表现。

已知限制：动态 AI 专线排序不保证严格地区顺序；Provider 内部链式引用无法在脚本阶段完整验证；空组 REJECT 不等于全部节点故障后必然拒绝；AI 健康检查可达不代表 Claude、Muse、Gemini 等全部服务可用；地区识别依赖名称，不等同出口 IP 地理位置验证；Claude 远程规则集含 `PROCESS-NAME-WILDCARD` 条目，Concord 内核兼容性待实机确认；ChinaLite 覆盖小于 ChinaMax；Standard 分类共享出口不能保证所有平台同时满足地区要求；Lite 不保证 AI 与流媒体固定出口。

</details>

[↑ 返回顶部](../README.md#nicoflow) · [返回目录](../README.md#toc)

---


