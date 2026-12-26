# NicoFlow

![Version](https://img.shields.io/badge/version-v2.0.4-blue)
![Core](https://img.shields.io/badge/core-FlClash%20Concord-orange)

> 面向 FlClash（Concord Rust 内核）的网络分流脚本。
>
> **一套配置，适配不同的节点订阅。**

订阅负责提供节点，NicoFlow 负责其余部分：组织节点、建立策略组、配置规则集与 DNS，并决定每类业务流量从哪里出去。

换订阅时，策略体系保持不变。

当前版本 **v2.0.4**（2026-12-27），提供 Full / Standard / Lite 三个版本，共享同一稳定性基准。

**Standard 为默认推荐**，适合日常使用；Full 面向需要逐应用控制出口的进阶用户。

Lite 面向零基础用户，导入即可用。v1.2.6 与之并行存在、互不覆盖，可随时切回。

| 版本 | 策略组 | 分流规则 | 远程规则集 |
| :---: | :---: | :---: | :---: |
| **Full** | **36** | **65** | **27** |
| **Standard** | **15** | **67** | **15** |
| **Lite** | **3** | **73** | **3** |

```mermaid
%%{init: {'theme':'base','themeVariables':{'primaryColor':'#dbeafe','primaryBorderColor':'#2563eb','primaryTextColor':'#1e3a8a','lineColor':'#2563eb','fontSize':'14px'}}}%%
flowchart LR
    SUB["节点订阅<br/>机场 / 自建"] --> MAIN["main(config)<br/>Nico-Flow-v2.js"]
    MAIN --> G["36 个策略组"]
    MAIN --> R["65 条分流规则"]
    MAIN --> P["27 个远程规则集"]
    MAIN --> D["DNS + Sniffer"]
    R --> G
    P --> R
    G --> OUT["节点出口"]
```

<p align="center">
  <img src="./preview.png" width="360" alt="NicoFlow 在 FlClash 中的代理栏（白天模式，节选）">
</p>

<p align="center">FlClash 代理栏效果（白天模式，节选前 9 个策略组）</p>

## 📑 目录

- [🚀 快速开始](#quick-start)
- [📦 三个版本](#editions)
- [🧭 设计原则](#design)
- [🧩 策略组](#groups)
- [🔍 节点筛选与健康检查](#filtering)
- [🔀 分流规则](#rules)
- [🌐 DNS](#dns)
- [👃 Sniffer](#sniffer)
- [🎨 图标](#icons)
- [🆚 版本差异](#versions)
- [🛡️ 兼容性与安全](#compatibility)
- [❓ 常见问题](#faq)
- [🧪 测试与维护](#maintenance)
- [🙏 来源与致谢](#credits)

---

<a id="quick-start"></a>

## 🚀 快速开始

在 FlClash 中导入自己的 Mihomo 兼容订阅，再把选定版本的远程脚本绑定到该订阅配置，执行并应用。

不确定选哪个时，用 Standard。

**Standard 通用版（默认推荐）**

日常 AI、社交、影音、办公与游戏，按业务类别管理出口。

```text
https://raw.githubusercontent.com/WALLE1021/FlClash-Config/refs/heads/main/Nico-Flow-Standard.js
```

**Full 完整版（进阶）**

每个应用独立策略组，逐应用控制出口地区。

```text
https://raw.githubusercontent.com/WALLE1021/FlClash-Config/refs/heads/main/Nico-Flow-Full.js
```

**Lite 精简版（入门）**

只有默认代理、手动选择、自动选择，导入即可用。

```text
https://raw.githubusercontent.com/WALLE1021/FlClash-Config/refs/heads/main/Nico-Flow-Lite.js
```

**v2.0.4 原有入口（与 Full 内容一致，保持可用）**

```text
https://raw.githubusercontent.com/WALLE1021/FlClash-Config/refs/heads/main/Nico-Flow-v2.js
```

**v1.2.6（保持可用）**

```text
https://raw.githubusercontent.com/WALLE1021/FlClash-Config/refs/heads/main/flclash.js
```

首次应用后，等待远程规则集加载完成，再检查策略组与地区节点是否正常。

更新脚本时刷新远程脚本并重新应用；更换订阅时，将同一脚本绑定到新订阅即可。

不同 FlClash 版本的界面名称与入口可能有所差异。脚本入口为 `main(config)`：接收客户端解析后的配置对象，返回修改后的配置。

> [!IMPORTANT]
> 本项目不提供节点订阅，不包含机场地址、代理节点、账号、密码或访问凭据。节点来源需自行准备，并确保合法、可信。

仓库内共七个文件：

| 文件 | 用途 |
| --- | --- |
| [Nico-Flow-Standard.js](./Nico-Flow-Standard.js) | 通用版 v2.0.4，15 组 / 15 规则集，默认推荐 |
| [Nico-Flow-Full.js](./Nico-Flow-Full.js) | 完整版 v2.0.4，36 组 / 27 规则集 |
| [Nico-Flow-Lite.js](./Nico-Flow-Lite.js) | 精简版 v2.0.4，3 组 / 3 规则集 |
| [Nico-Flow-v2.js](./Nico-Flow-v2.js) | v2.0.4 原有入口，内容与 Full 一致 |
| [README.md](./README.md) | 项目说明，以 v2.0.4 为准 |
| [flclash.js](./flclash.js) | v1.2.6，兼容旧订阅地址 |
| [preview.png](./preview.png) | FlClash 代理栏效果图 |

---

<a id="editions"></a>

## 📦 三个版本

三版共享同一技术底座：静态 / 动态 / 混合订阅、伪节点过滤、循环检测、空组 REJECT。

差异只在策略粒度与规则规模。远程规则量为 2026-12-27 实测下载统计，未去重，随上游更新变化。

| 对比项 | Full 完整版 | Standard 通用版 | Lite 精简版 |
| --- | :---: | :---: | :---: |
| 适用人群 | 进阶，逐应用控制出口 | 普通日常，默认推荐 | 零基础，导入即用 |
| 策略组 | 36 | 15 | 3 |
| 远程规则集 | 27 | 15 | 3 |
| 远程规则量（实测） | 132,049 条 / 4.07MB | 14,750 条 / 516KB | 7,245 条 / 242KB |
| 独立应用分流 | 支持 | 不支持，按类别合并 | 不支持 |
| ⭐ AI专线 | 有 | 有 | 无 |
| 五大地区组 | 有 | 有 | 无 |
| 智能优选（Smart） | 有 | 有 | 无，用 URL-Test 自动选择 |
| 延迟优选 / 故障转移 | 独立组 | 不单独设置 | 不单独设置 |
| 国内规则 | ChinaMax | ChinaLite | ChinaLite |

### Standard 通用版

15 个策略组：默认代理、手动选择、智能优选、AI服务、社交媒体、流媒体、Google服务、系统服务、游戏平台、五大地区组、⭐ AI专线。

业务按类别合并：AI服务合并 ChatGPT / Claude / Muse / Gemini；社交媒体合并 Threads / Instagram / X / Reddit / Telegram。

流媒体合并 YouTube / Netflix / Disney / TikTok / Spotify；Google服务、系统服务（Apple / Microsoft）、游戏平台（Steam）同理。

BiliBili 与 SteamCN 固定直连，GitHub 走默认代理，PayPal 不再独立分流。合并组只有一个当前出口，不保证流媒体全平台地区解锁。

国内规则由 ChinaMax（123,643 条 / 3.76MB）换为 ChinaLite（6,860 条 / 228KB），靠 GEOIP 兜底。覆盖范围小于 ChinaMax，不宣称等价。

社交综合规则 SocialWorld 不含 Reddit、Telegram、WhatsApp、Discord；前两者保留独立规则集补缺，后两者走默认代理兜底。

### Lite 精简版

3 个策略组：默认代理、手动选择、自动选择（URL-Test 测速选优）。国内与局域网直连，境外统一走默认代理。

Lite 不保证 AI 或流媒体使用固定出口，节点地区不符合服务要求时需手动切换，或升级 Standard / Full。

---

<a id="design"></a>

## 🧭 设计原则

**节点与策略分离。**

订阅提供的节点定义原样保留，分流策略由脚本统一重组。

**稳定优先。**

通用流量、AI 服务与地区限定业务分别处理。最低测速延迟只是参考，不作为唯一选择依据。

**按名称自动分类。**

脚本依据节点名称识别香港、新加坡、日本、台湾与美国节点，并写入对应的地区组。

**全部有效节点可用。**

手动选择、延迟优选、故障转移与智能优选纳入所有符合筛选条件的节点，不限于五个预设地区。

**逐层精准分流。**

应用进程、基础域名、远程规则集与国内规则依次匹配，顺序即优先级。

**选项做减法。**

Full 的 36 个策略组名称不变，20 个业务组只保留与业务相关的出口，减少误选。Standard 与 Lite 在此基础上进一步合并与精简。

**适配目标内核。**

全部筛选正则兼容 Concord 的 Rust `regex` 引擎，不使用前后向环视。

---

<a id="groups"></a>

## 🧩 策略组

以下为 Full 完整版的策略组体系。Standard 与 Lite 的组清单见「三个版本」一节。

36 个策略组分四层。通用组管总入口，AI 组走专线，业务组按业务选出口，地区组与自动组最终落到真实节点。

```mermaid
%%{init: {'theme':'base','themeVariables':{'primaryColor':'#dbeafe','primaryBorderColor':'#2563eb','primaryTextColor':'#1e3a8a','lineColor':'#2563eb','fontSize':'14px'}}}%%
flowchart TD
    DEF["默认代理<br/>总入口"] --> AUTO["手动选择 / 延迟优选<br/>故障转移 / 智能优选"]
    DEF --> REG["地区组<br/>港 · 新 · 日 · 台 · 美"]
    AI["AI 组 ×5"] --> LINE["⭐ AI专线<br/>fallback"]
    AI --> REG
    BIZ["业务组 ×20<br/>精简选项"] --> DEF
    BIZ --> REG
    AUTO --> NODE["真实节点"]
    REG --> NODE
    LINE --> NODE
```

### 通用组

五个通用组固定排在列表最前方，名称为无符号前缀的四字中文，选项与默认逻辑与 v1 一致。

| 策略组 | 类型 | 作用 | 节点或选项范围 |
| --- | --- | --- | --- |
| 默认代理 | `select` | 通用流量总入口 | 通用策略组、五个地区组及 DIRECT |
| 手动选择 | `select` | 手动固定具体节点 | 全部符合筛选条件的节点 |
| 延迟优选 | `url-test` | 按健康检查延迟自动选择 | 全部符合筛选条件的节点 |
| 故障转移 | `fallback` | 优先可用节点，故障时切换 | 全部符合筛选条件的节点，地区交错排序 |
| 智能优选 | `smart` | 由支持 Smart 的内核智能选择 | 全部符合筛选条件的节点 |

默认代理预设选择**智能优选**。DIRECT 固定在选项最后，不作默认；该组不会引用自身。

### AI 组

AI 服务独立配置，不默认混用香港、台湾节点，也不走通用自动选路。五个组均为 `select` 类型，默认出口统一为 ⭐ AI专线。

| 策略组 | 预设默认出口 |
| --- | --- |
| ChatGPT | **⭐ AI专线** |
| Claude | **⭐ AI专线** |
| Muse | **⭐ AI专线** |
| Gemini | **⭐ AI专线** |
| AI服务 | **⭐ AI专线** |

每组包含且只包含四个选项，顺序固定：

```text
⭐ AI专线
🇺🇸 United States
🇸🇬 Singapore
🇯🇵 Japan
```

⭐ AI专线为 `fallback` 类型，直接引用真实节点。静态节点按美国、日本、新加坡取样，最多分别取 5、3、2 个并去重。

取样以倍率优先：明确低倍率靠前，未标注按 1 倍；专线、优化等名称词仅作同倍率排序参考。地区组保留作手动备选。

同时命中多个地区的歧义节点不进入 AI 专线。动态 Provider 另有双地区排除，正常节点如「日本-PLUS」不会误排。

动态 `proxy-providers` 通过 `use` 与地区筛选交给内核处理。AI 专线排除香港、台湾及多地区歧义节点。

健康检查地址为 `https://chatgpt.com/cdn-cgi/trace`，间隔 600 秒，`expected-status` 为 `200`。

这套配置让 AI 服务使用较明确的地区出口，并减少不必要的出口切换。

服务能否访问，还取决于节点实际出口 IP、网络质量、服务支持地区、账号状态与平台政策。脚本不保证服务始终可用，也不保证账号免受风控影响。

### 业务组

其余 20 个业务组按业务保留相关出口，不再塞入全部通用与地区选项。表中地区名指对应的地区策略组，如 🇭🇰 Hong Kong，并非裸节点。

| 策略组 | 选项 | 预设默认出口 |
| --- | --- | --- |
| Threads | 默认代理、香港、新加坡、美国 | **香港（缺失时新加坡 → 美国 → 默认代理）** |
| instagram | 默认代理、香港、新加坡、美国 | **香港（缺失时新加坡 → 美国 → 默认代理）** |
| X | 默认代理、香港、新加坡、日本、美国 | **香港（缺失时新加坡 → 日本 → 美国 → 默认代理）** |
| Reddit | 默认代理、香港、新加坡、美国 | **香港（缺失时新加坡 → 美国 → 默认代理）** |
| Telegram | 默认代理、香港、新加坡、手动选择 | **新加坡（缺失时香港 → 默认代理）** |
| Youtube | 默认代理、香港、新加坡、日本、台湾、美国 | **香港（缺失时新加坡 → 日本 → 美国 → 台湾 → 默认代理）** |
| Netflix | 香港、新加坡、日本、台湾、美国、手动选择 | **新加坡（缺失时香港 → 日本 → 台湾 → 美国；全缺失空组 REJECT）** |
| Disney | 香港、新加坡、日本、台湾、美国、手动选择 | **香港（缺失时新加坡 → 日本 → 台湾 → 美国；全缺失空组 REJECT）** |
| TikTok | 新加坡、日本、台湾、美国、手动选择 | **日本（不含香港；缺失时新加坡 → 台湾 → 美国；全缺失空组 REJECT）** |
| Spotify | 默认代理、香港、新加坡、日本、美国 | **默认代理** |
| BiliBili | DIRECT、香港、台湾 | **DIRECT** |
| Github | 默认代理、香港、新加坡、日本 | **香港（缺失时新加坡 → 日本 → 默认代理）** |
| GooglePlay | 默认代理、香港、日本、台湾、美国 | **香港（缺失时台湾 → 美国 → 日本 → 默认代理）** |
| Google | 默认代理、香港、新加坡、日本、美国 | **香港（缺失时新加坡 → 日本 → 美国 → 默认代理）** |
| Apple | DIRECT、默认代理、香港、美国 | **DIRECT** |
| Microsoft | DIRECT、默认代理、香港、美国 | **DIRECT** |
| SteamCN | DIRECT、默认代理 | **DIRECT** |
| Steam | 默认代理、香港、日本、美国、DIRECT | **香港（缺失时日本 → 美国 → 默认代理）** |
| PayPal | 香港、美国、DIRECT、手动选择 | **香港（缺失时美国；全缺失空组 REJECT）** |
| GlobalMedia | 默认代理、香港、新加坡、日本、美国 | **香港（缺失时新加坡 → 日本 → 美国 → 默认代理）** |

地区存在性分三态：已确认存在、已确认缺失、动态 Provider 尚未确认。普通业务地区未确认时默认回退默认代理。

Netflix、Disney、TikTok、PayPal 等地区受限业务不回退通用代理。指定地区全部缺失时默认进入空地区组并 REJECT，手动选择仍保留供主动切换。

Netflix、Disney、TikTok 各有首选默认地区。首选缺失时按表中已确认地区顺序回落；TikTok 的选项不含香港。

PayPal 不含默认代理与自动测速类策略组，避免支付出口被自动切换。Microsoft 在 v2 改为默认 DIRECT，v1 为香港。

### 地区组

地区组排在业务组之后，均为 `select` 类型，不在地区内自动测速。

| 顺序 | 策略组 |
| :---: | --- |
| 1 | 🇭🇰 Hong Kong |
| 2 | 🇸🇬 Singapore |
| 3 | 🇯🇵 Japan |
| 4 | 🇨🇳 Taiwan |
| 5 | 🇺🇸 United States |

归类依据是节点名称，并非出口 IP 的地理实测。命名不规范，或名称与实际出口不一致时，归类可能出现偏差。

**多地区歧义保守分类。** 静态节点同时命中多个地区时，不归入任一地区组，通用组仍可使用。

例如「深港-美国01」不再凭名称推断出口。动态地区组另有其他地区排除过滤，口径尽量与静态一致。

#### 地区筛选表达式

全部表达式不使用前后向环视（`(?<!...)` / `(?!...)`）。字母代码以非捕获边界 `(?:^|[^a-z])...(?:[^a-z]|$)` 匹配，并补全常见三字机场码与节点词。

**🇭🇰 Hong Kong**

```regex
(?i)🇭🇰|港|九龙|九龍|新界|沙田|荃湾|荃灣|观塘|觀塘|hong\s*kong|kowloon|(?:^|[^a-z])(?:hkg?|hkt|hkbn|hkix)(?:[^a-z]|$)
```

**🇸🇬 Singapore**

```regex
(?i)🇸🇬|新加坡|狮城|獅城|樟宜|singapore|changi|(?:^|[^a-z])(?:sgp?|sin)(?:[^a-z]|$)
```

**🇯🇵 Japan**

```regex
(?i)🇯🇵|日本|东京|東京|大阪|埼玉|名古屋|福冈|福岡|札幌|神户|神戶|京都|横滨|橫濱|仙台|软银|軟銀|japan|tokyo|osaka|nagoya|fukuoka|sapporo|kobe|kyoto|yokohama|sendai|softbank|(?:^|[^a-z])(?:jpn?|tyo|nrt|kix|ngo|fuk|cts|iij)(?:[^a-z]|$)
```

**🇺🇸 United States**

```regex
(?i)🇺🇸|美国|美國|美西|美东|美東|洛杉矶|洛杉磯|圣何塞|聖何塞|西雅图|西雅圖|硅谷|矽谷|纽约|紐約|芝加哥|达拉斯|達拉斯|阿什本|俄勒冈|俄勒岡|迈阿密|邁阿密|华盛顿|華盛頓|凤凰城|鳳凰城|休斯顿|休斯頓|亚特兰大|亞特蘭大|丹佛|波特兰|波特蘭|拉斯维加斯|拉斯維加斯|底特律|波士顿|波士頓|费城|費城|盐湖城|鹽湖城|檀香山|安克雷奇|united\s*states|los\s*angeles|san\s*jose|seattle|new\s*york|chicago|dallas|phoenix|houston|atlanta|denver|portland|las\s*vegas|detroit|boston|philadelphia|honolulu|anchorage|(?:^|[^a-z])(?:usa?|lax|sjc|sea|nyc|sfo|ord|dfw|iad|atl|den|bos|mia|iah|phx|las|dtw|msp|slc|pdx|hnl|anc|ewr|lga|phl|pit|bwi|dca|clt|mci|stl|bna)(?:[^a-z]|$)
```

**🇨🇳 Taiwan**

```regex
(?i)🇹🇼|台湾|台灣|台北|臺北|新北|彰化|高雄|台中|臺中|台南|臺南|桃园|桃園|新竹|基隆|嘉义|嘉義|花莲|花蓮|宜兰|宜蘭|屏东|屏東|taiwan|kaohsiung|taichung|tainan|hinet|(?:^|[^a-z])(?:twn?|tpe|khh|rmq)(?:[^a-z]|$)
```

---

<a id="filtering"></a>

## 🔍 节点筛选与健康检查

### 排除筛选

四条排除正则应用于所有只含节点的策略组：手动选择、延迟优选、故障转移、智能优选、五个地区组与 AI 专线，共 10 个。

```regex
(?i)剩余|剩餘|已用|\d+(?:\.\d+)?\s*(?:GB|TB)(?:[^a-z]|$)|流量\s*[:：]|traffic|remaining
(?i)到期|过期|過期|有效期|expir
(?i)重置|reset
(?i)官网|官網|网址|網址|域名|公告|套餐|客服|群组|群組|频道|頻道|说明|說明|教程|失联|失聯|测试节点|測試節點|失效节点|失效節點|website|telegram|(?:^|[^a-z])tg(?:[^a-z]|$)
```

v2 的排除规则刻意收窄，避免误杀真实节点。名称含「节点」二字不再排除，「香港专线节点01」可以正常使用。

流量数字只在构成用量信息时排除，如「剩余流量：100GB」。「🇬🇧 GB 10Gbps」这类带宽标注不受影响。

同时新增说明、教程、失联、测试节点、失效节点等信息节点关键词。

静态节点先由脚本按名称筛选，表达式再写入 `exclude-filter`；动态 Provider 由内核执行过滤。多条表达式在生成配置中以反引号分隔。

**倍率识别。** 支持 `x1`、`1x`、`0.5x`、`倍率：1` 等表达，完整边界匹配。`LAX01`、`倍率：1.5ms`、`倍率：1TB` 不误判，未标注按 1 倍。

**循环检测。** 节点、策略组与 `dialer-proxy` 引用统一建图检测。确认循环时中止生成并报告引用路径，不静默改动机场参数。

### 健康检查

| 策略组 | 间隔 | 超时 | 惰性检测 | 检查目标 | expected-status |
| --- | ---: | ---: | --- | --- | :---: |
| 延迟优选 | 900 秒 | 5 秒 | 开启 | `https://www.gstatic.com/generate_204` | `204` |
| 故障转移 | 1200 秒 | 5 秒 | 开启 | `https://www.gstatic.com/generate_204` | `204` |
| 智能优选 | 900 秒 | 5 秒 | 开启 | `https://www.gstatic.com/generate_204` | `204` |
| AI 专线 | 600 秒 | 5 秒 | 开启 | `https://chatgpt.com/cdn-cgi/trace` | `200` |

四个自动组均设置 `max-failed-times: 2`，延迟优选另设 50 ms 容差。

v2 将超时由 v1 的 8 秒收紧为 5 秒，并显式声明 `expected-status`。实际检测与切换行为以所用内核实现为准。

脚本本身不逐个检测节点，健康检查由内核在运行期间完成。节点很多时，全量自动策略会增加检测开销。

---

<a id="rules"></a>

## 🔀 分流规则

规则模式下共生成 65 条匹配规则，配置 27 个远程 YAML 规则提供器。不创建内嵌进程规则集，进程规则直接写在规则列表中。

规则自上而下匹配，先命中者生效：

```mermaid
%%{init: {'theme':'base','themeVariables':{'primaryColor':'#dbeafe','primaryBorderColor':'#2563eb','primaryTextColor':'#1e3a8a','lineColor':'#2563eb','fontSize':'14px'}}}%%
flowchart TD
    A["连接进入"] --> B{"私有网段 / 局域网?"}
    B -- 是 --> DIRECT["DIRECT 直连"]
    B -- 否 --> C{"应用进程命中?<br/>AI / Threads / Instagram"}
    C -- 是 --> APP["对应业务组"]
    C -- 否 --> D{"AI 核心域名 / 远程规则集命中?"}
    D -- 是 --> APP
    D -- 否 --> E{"ChinaMax / GEOIP CN?"}
    E -- 是 --> DIRECT
    E -- 否 --> F["MATCH → 默认代理"]
```

完整顺序如下：

1. 拒绝未指定地址流量（`0.0.0.0/32`、`::/128`），阻止 TUN 入站中目的端口为 853 的连接。
2. 内嵌私有网段（10/8、172.16/12、192.168/16、100.64/10、169.254/16、fc00::/7、fe80::/10）直接直连，不依赖远程规则；其后局域网规则（Lan）匹配后直连。
3. 6 条应用进程规则优先匹配，减少共享域名造成的分流冲突。
4. 20 条内嵌核心域名：AI 12 条，Muse、Threads、Instagram 本地保底 8 条。
5. 四个独立 AI 远程规则与综合 AI 规则。
6. 社交、影音、Google、Apple、Microsoft、Steam、PayPal 等业务规则。远程 `RULE-SET` 共 27 条，顺序与 v1 一致。
7. 综合媒体规则。
8. ChinaMax 命中的流量直连，其后以 `GEOIP,CN,DIRECT` 兜底国内 IP。
9. 未命中的流量交由默认代理（`MATCH,默认代理`）。

### 应用进程规则

| Android 包名 | 分流目标 |
| --- | --- |
| `com.openai.chatgpt` | ChatGPT |
| `com.anthropic.claude` | Claude |
| `com.facebook.aura` | Muse |
| `com.google.android.apps.bard` | Gemini |
| `com.instagram.barcelona` | Threads |
| `com.instagram.android` | instagram |

进程匹配依赖系统、客户端与运行模式对进程信息的支持。应用更新后，包名也可能变化。

### 内嵌核心域名

远程规则集之外，脚本内嵌 20 条核心域名规则，远程集失效时仍有明确归属：

| 服务 | 内置域名 |
| --- | --- |
| ChatGPT | `chatgpt.com`、`openai.com`、`oaistatic.com`、`oaiusercontent.com`、`sora.com` |
| Claude | `claude.ai`、`claude.com`、`anthropic.com`、`claudeusercontent.com` |
| Gemini | `gemini.google.com`、`aistudio.google.com`、`generativelanguage.googleapis.com` |
| Muse | `muse.ai`、`meta.ai`、`metaaiusercontent.com` |
| Threads | `threads.net`、`threads.com` |
| instagram | `instagram.com`、`cdninstagram.com`、`ig.me` |

`muse.ai` 已加回本地保底。共享 CDN 如 `fbcdn.net` 不内嵌，以免误伤其他 Meta 服务。内嵌规则不能替代远程规则集，后者仍需正常加载。

### 远程规则集

27 个规则集均为 `http` 类型、`classical` 行为、`yaml` 格式，更新间隔 `86400` 秒（24 小时），经默认代理下载。

缓存路径与 v1 隔离，统一为 `./ruleset/nico-flow-v2/<slug>.yaml`。

`AI规则` 映射为 `ai-general`，其余为规则名小写，如 `lan.yaml`、`google-play.yaml`。两版切换不会互相覆盖缓存。

27 个上游 URL 与 v1 完全一致：

**Lan** → **DIRECT**

```text
https://raw.githubusercontent.com/Amnesiash/ladder_rules_script/main/rules/mihomo/lan.yaml
```

**OpenAI** → ChatGPT

```text
https://raw.githubusercontent.com/VPSDance/ai-proxy-rules/main/rules/clash/openai.yaml
```

**Claude** → Claude

```text
https://raw.githubusercontent.com/bgpeer/rules/main/clash/anthropic.yaml
```

**MuseAI** → Muse

```text
https://raw.githubusercontent.com/hbs1313/surgerule/main/muse.yaml
```

**Gemini** → Gemini

```text
https://raw.githubusercontent.com/VPSDance/ai-proxy-rules/main/rules/clash/google-ai.yaml
```

**AI规则** → AI服务

```text
https://raw.githubusercontent.com/heimian0722-hash/clashrule/main/AI-Domain.yaml
```

**Apple** → Apple

```text
https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/Apple/Apple_No_Resolve.yaml
```

**BiliBili** → BiliBili

```text
https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/BiliBili/BiliBili_No_Resolve.yaml
```

**Netflix** → Netflix

```text
https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/Netflix/Netflix_No_Resolve.yaml
```

**Disney** → Disney

```text
https://raw.githubusercontent.com/Valiumlove/MultiClientProxyCore/main/rules/Mihomo/Disney.yaml
```

**TikTok** → TikTok

```text
https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/TikTok/TikTok.yaml
```

**Spotify** → Spotify

```text
https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/Spotify/Spotify_No_Resolve.yaml
```

**Google** → Google

```text
https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/Google/Google_No_Resolve.yaml
```

**SteamCN** → SteamCN

```text
https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/classical/steam@cn.yaml
```

**Steam** → Steam

```text
https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/Steam/Steam_No_Resolve.yaml
```

**Microsoft** → Microsoft

```text
https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/Microsoft/Microsoft.yaml
```

**PayPal** → PayPal

```text
https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/PayPal/PayPal.yaml
```

**Telegram** → Telegram

```text
https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/Telegram/Telegram_No_Resolve.yaml
```

**GlobalMedia** → GlobalMedia

```text
https://raw.githubusercontent.com/LM-Firefly/Rules/master/Clash-RuleSet-Classical/GlobalMedia.yaml
```

**ChinaMax** → **DIRECT**

```text
https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/ChinaMax/ChinaMax.yaml
```

**threads** → Threads

```text
https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/Threads/Threads.yaml
```

**instagram** → instagram

```text
https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/Instagram/Instagram.yaml
```

**twitter** → X

```text
https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/Twitter/Twitter.yaml
```

**reddit** → Reddit

```text
https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/Reddit/Reddit.yaml
```

**youtube** → Youtube

```text
https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/YouTube/YouTube.yaml
```

**github** → Github

```text
https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/GitHub/GitHub.yaml
```

**google-play** → GooglePlay

```text
https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/classical/google-play.yaml
```


综合 AI 规则以境外 AI 服务分流为设计目标。第三方规则集由各自维护者更新，脚本不内置一份不变的「所有海外 AI」清单，也无法保证上游始终排除国内 AI 域名。出现误分流时，以实际命中规则为准。

远程更新是客户端按周期重新获取上游文件，并非实时同步。上游可能调整路径、格式或覆盖范围，也可能暂停维护。规则以客户端成功加载的版本为准。

---

<a id="dns"></a>

## 🌐 DNS

```mermaid
%%{init: {'theme':'base','themeVariables':{'primaryColor':'#dbeafe','primaryBorderColor':'#2563eb','primaryTextColor':'#1e3a8a','lineColor':'#2563eb','fontSize':'14px'}}}%%
flowchart LR
    Q["域名查询"] --> POL{"Lan / ChinaMax 域名?"}
    POL -- 是 --> CN["国内 DoH<br/>223.5.5.5 · doh.pub"]
    POL -- 否 --> FG["境外 DoH<br/>1.1.1.1 · dns.google"]
    CN --> FAKE["Fake-IP<br/>198.18.0.1/16"]
    FG --> FAKE
    FAKE --> RULE["按规则选出口"]
```

国内域名走国内解析，境外域名走境外解析。Fake-IP 让分流规则先于真实解析生效。

DNS 设计参考 [clash-verge-script](https://github.com/xiaolin-007/clash-verge-script) 的国内外分离、DoH 与 Fake-IP 方案，由本脚本重新生成。

| 关键设置 | 配置 |
| --- | --- |
| DNS 监听 | `127.0.0.1:1053` |
| 增强模式 | `fake-ip` |
| Fake-IP 地址范围 | `198.18.0.1/16` |
| DNS IPv6 解析 | 关闭 |
| DNS HTTP/3 优先 | 关闭 |
| DNS 遵循分流规则 | 开启（`respect-rules: true`） |
| 缓存算法 | ARC |
| 系统 Hosts 使用 | 关闭（`use-system-hosts: false`） |

| 用途 | 服务地址 |
| --- | --- |
| 默认引导解析（`default-nameserver`） | `223.5.5.5`、`119.29.29.29` |
| 国内 DNS / 节点服务器域名解析 / 直连解析 | `https://223.5.5.5/dns-query`、`https://doh.pub/dns-query` |
| 默认 DoH 上游（`nameserver`） | `https://1.1.1.1/dns-query`、`https://dns.google/dns-query` |

`nameserver-policy` 以 `rule-set:Lan,ChinaMax` 将局域网与国内规则域名指向国内 DoH，不再依赖 `geosite:private,cn`。

Fake-IP 排除列表在 v1 基础上补充了系统联网检测（`captive.apple.com`、`connect.rom.miui.com`）与 NTP（`+.pool.ntp.org`）。

同时补充 STUN（`+.stun.*.*` 等多级通配、`stun.l.google.com`）与 Bilibili CDN（`*.mcdn.bilivideo.cn`）等需要真实 IP 的域名。

> [!WARNING]
> 脚本会覆盖原订阅的 `dns` 区块。使用自定义 DNS、企业内网或特殊域名解析时，请在应用前备份并核对。

---

<a id="sniffer"></a>

## 👃 Sniffer

v2 覆盖写入 `config.sniffer`，替换原订阅的 sniffer 定义。

| 设置 | 配置 |
| --- | --- |
| `enable` | `true` |
| `force-dns-mapping` | `true` |
| `parse-pure-ip` | `true` |
| `override-destination` | `false`（全局） |
| HTTP 嗅探 | 端口 `80`、`8080-8880`，`override-destination: true` |
| TLS 嗅探 | 端口 `443`、`8443` |
| QUIC 嗅探 | 端口 `443`、`8443` |
| `skip-domain` | `Mijia Cloud`、`+.push.apple.com` |

嗅探在纯 IP 连接中还原域名，使其能命中域名规则。米家云与 Apple 推送域名跳过嗅探，避免影响设备连接。

原订阅若依赖自定义 sniffer 设置，应用 v2 前请先备份。

---

<a id="icons"></a>

## 🎨 图标

36 个策略组各配置一个独立图标地址，映射与 v1 完全一致。通用组使用四字中文名称，地区组使用旗帜与英文名称。

业务与地区图标主要来自 Qure 与 Qure Style SVG 项目，经远程地址由客户端加载。实际呈现受客户端版本、网络访问与本地缓存影响。

**默认代理** <img src="https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Direct.png" width="24" alt="默认代理">

```text
https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Direct.png
```

**手动选择** <img src="https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Available.png" width="24" alt="手动选择">

```text
https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Available.png
```

**延迟优选** <img src="https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Auto.svg" width="24" alt="延迟优选">

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Auto.svg
```

**故障转移** <img src="https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Loop.svg" width="24" alt="故障转移">

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Loop.svg
```

**智能优选** <img src="https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/ULB.png" width="24" alt="智能优选">

```text
https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/ULB.png
```

**ChatGPT** <img src="https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/ChatGPT%281%29.svg" width="24" alt="ChatGPT">

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/ChatGPT%281%29.svg
```

**Claude** <img src="https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Claude.svg" width="24" alt="Claude">

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Claude.svg
```

**Muse** <img src="https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Muse.svg" width="24" alt="Muse">

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Muse.svg
```

**Gemini** <img src="https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Gemini.svg" width="24" alt="Gemini">

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Gemini.svg
```

**AI服务** <img src="https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/AI.svg" width="24" alt="AI服务">

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/AI.svg
```

**Threads** <img src="https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Threads.svg" width="24" alt="Threads">

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Threads.svg
```

**instagram** <img src="https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Instagram.svg" width="24" alt="instagram">

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Instagram.svg
```

**X** <img src="https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/X.svg" width="24" alt="X">

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/X.svg
```

**Reddit** <img src="https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Reddit.svg" width="24" alt="Reddit">

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Reddit.svg
```

**Telegram** <img src="https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Telegram.svg" width="24" alt="Telegram">

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Telegram.svg
```

**Youtube** <img src="https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/YouTube.svg" width="24" alt="Youtube">

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/YouTube.svg
```

**Netflix** <img src="https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Netflix.svg" width="24" alt="Netflix">

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Netflix.svg
```

**Disney** <img src="https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Disney%2B.svg" width="24" alt="Disney">

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Disney%2B.svg
```

**TikTok** <img src="https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/TikTok.png" width="24" alt="TikTok">

```text
https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/TikTok.png
```

**Spotify** <img src="https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Spotify.svg" width="24" alt="Spotify">

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Spotify.svg
```

**BiliBili** <img src="https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Bilibili.svg" width="24" alt="BiliBili">

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Bilibili.svg
```

**Github** <img src="https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/GitHub.svg" width="24" alt="Github">

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/GitHub.svg
```

**GooglePlay** <img src="https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/GooglePlay.svg" width="24" alt="GooglePlay">

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/GooglePlay.svg
```

**Google** <img src="https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Google.svg" width="24" alt="Google">

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Google.svg
```

**Apple** <img src="https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Apple.svg" width="24" alt="Apple">

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Apple.svg
```

**Microsoft** <img src="https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Microsoft.svg" width="24" alt="Microsoft">

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Microsoft.svg
```

**SteamCN** <img src="https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Steam.svg" width="24" alt="SteamCN">

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Steam.svg
```

**Steam** <img src="https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Steam.svg" width="24" alt="Steam">

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Steam.svg
```

**PayPal** <img src="https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/PayPal.png" width="24" alt="PayPal">

```text
https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/PayPal.png
```

**GlobalMedia** <img src="https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Media.svg" width="24" alt="GlobalMedia">

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Media.svg
```

**🇭🇰 Hong Kong** <img src="https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/flag/Square_Hong_Kong.svg" width="24" alt="🇭🇰 Hong Kong">

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/flag/Square_Hong_Kong.svg
```

**🇸🇬 Singapore** <img src="https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/flag/Square_Singapore.svg" width="24" alt="🇸🇬 Singapore">

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/flag/Square_Singapore.svg
```

**🇯🇵 Japan** <img src="https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/flag/Square_Japan.svg" width="24" alt="🇯🇵 Japan">

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/flag/Square_Japan.svg
```

**🇺🇸 United States** <img src="https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/flag/Square_United_States.svg" width="24" alt="🇺🇸 United States">

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/flag/Square_United_States.svg
```

**🇨🇳 Taiwan** <img src="https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/flag/Square_China_Taiwan.svg" width="24" alt="🇨🇳 Taiwan">

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/flag/Square_China_Taiwan.svg
```

**⭐ AI专线** <img src="https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/AI.svg" width="24" alt="⭐ AI专线">

```text
https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/AI.svg
```

---

<a id="versions"></a>

## 🆚 版本差异

```mermaid
%%{init: {'theme':'base','themeVariables':{'primaryColor':'#dbeafe','primaryBorderColor':'#2563eb','primaryTextColor':'#1e3a8a','lineColor':'#2563eb'}}}%%
timeline
    title 版本演进
    v1.2.6 : 36 组全选项 : 52 条规则 : 环视正则
    v2.0.0 : Concord 适配 : 业务选项精简 : DNS + Sniffer 覆盖
    v2.0.1 : 流媒体缺区回落 : AI 默认走专线 : 局域网内嵌直连
    v2.0.2 : 地区三态 : 歧义保守分类 : 本地保底域名
    v2.0.3 : 受限业务空组 REJECT : 循环检测 : 倍率边界
    v2.0.4 : AI 正则严格边界 : 特殊节点名修复
```

| 项目 | v1.2.6 | v2.0.4 |
| --- | --- | --- |
| 脚本文件 | `flclash.js` | 新增 `Nico-Flow-v2.js`，v1 文件不动 |
| 策略组 | 36 个，业务组含全部通用与地区选项 | 36 个，名称不变，20 个业务组选项精简 |
| Microsoft 默认 | 香港 | **DIRECT** |
| 地区正则 | 含环视 `(?<![a-z])` / `(?![a-z])` | 无环视，Rust regex 兼容边界，补全三字码与节点词 |
| 中转节点 | 「深港-美国」类节点同时进入香港组 | 多地区歧义不归任一地区组，保守分类 |
| 排除正则 | 含「节点」「GB」字样即排除 | 收窄防误杀，新增信息节点关键词 |
| 健康检查 | 超时 8 秒，无 `expected-status` | 超时 5 秒，常规组 `204`、AI 专线 `200` |
| 分流规则 | 52 条 | 65 条（含 7 条内嵌私有网段直连、8 条本地保底域名） |
| 规则提供器 | 27 远程 + 4 内嵌进程 | 27 远程 + 0 内嵌，进程规则直接内嵌于 rules |
| 规则缓存路径 | `./ruleset/flclash-portable/NN.yaml` | `./ruleset/nico-flow-v2/<slug>.yaml`，与 v1 隔离 |
| 回环拒绝 | 含 `127.0.0.0/8`、`::1/128` | 移除，仅保留 `0.0.0.0/32`、`::/128` |
| 内嵌核心域名 | 13 条 AI 域名 | 20 条（AI 12 + Muse/Threads/Instagram 保底 8） |
| 国内兜底 | ChinaMax 后直接 MATCH | ChinaMax 后补充 `GEOIP,CN,DIRECT` |
| DNS 上游 | 4 家境外 DoH，`geosite:private,cn` 策略 | 2 家境外 DoH，`rule-set:Lan,ChinaMax` 策略，Fake-IP 排除补充 |
| Sniffer | 保留原订阅定义 | 脚本覆盖写入 |

两版相同之处：36 个策略组名称与顺序、27 个远程规则 URL、36 个图标 URL。

节点重名与链式代理校验、`smart` 类型，以及 `default-selected` 与 `empty-fallback` 行为也保持一致。

---

<a id="compatibility"></a>

## 🛡️ 兼容性与安全

### 脚本会改动什么

| 区块 | 行为 |
| --- | --- |
| `proxies` | 保留原节点定义 |
| `proxy-providers` | 保留原 Provider 定义，新策略组引用其名称 |
| `proxy-groups` | 由脚本重新生成 |
| `rules` | 替换为 NicoFlow v2 的规则 |
| `rule-providers` | 替换为 NicoFlow v2 的规则提供器 |
| `dns` | 替换为 NicoFlow v2 的 DNS |
| `sniffer` | 替换为 NicoFlow v2 的 sniffer |
| `mode` | 设置为 `rule` |
| `find-process-mode` | 设置为 `strict` |
| `hosts`、端口及其他未涉及配置 | 保留原定义 |

脚本支持三种订阅形态：直接包含 `proxies`、仅包含 `proxy-providers`，以及两者并存。

对动态 Provider，脚本不自行下载节点订阅，也不读取远程订阅凭据，加载交给客户端内核。

### 使用条件

目标环境为 FlClash（Concord Rust 内核）。全部筛选正则按 Rust `regex` 语法编写，不含环视。

智能优选使用 `smart` 类型，不支持该类型的内核无法直接使用当前配置。

在自行维护的副本中，可将 `PORTABLE_SMART_TYPE` 替换为 `url-test` 后重新验证。

`default-selected`、`empty-fallback`、进程规则与正则语法的支持情况取决于客户端与内核版本。

其中 `default-selected` 与 `empty-fallback` 已在目标环境实机验证生效。

原订阅的策略组会被替换。若现有链式代理依赖未保留的原策略组，或节点名称与新策略组冲突，脚本会报告问题，不擅自改写节点凭据或链路。特殊订阅应先检查依赖关系。

### 隐私与使用范围

脚本不内置账号、节点密码或个人订阅地址，不执行外部 JavaScript，也没有向作者上传用户配置的逻辑。

运行中客户端会访问配置列出的 DNS 服务、健康检查地址、规则源与图标地址。这是配置正常工作的网络依赖。

请使用可信的节点与规则源，遵守所在地法律法规与各服务条款。含有私人订阅凭据的原始配置文件，不要公开分享。

---

<a id="faq"></a>

## ❓ 常见问题

**Q：v2 会覆盖 v1 吗？**

A：不会。v2 使用独立文件与独立缓存目录，`flclash.js` 保持原样。切回 v1 只需重新绑定 v1 脚本地址。

**Q：为什么业务组的选项变少了？**

A：v2 采用精简选项架构，每个业务组只保留与业务相关的出口。需要其他出口时，可在默认代理或地区组中调整，或切回 v1。

**Q：为什么故障转移、手动选择显示的节点比原订阅少？**

A：先看节点名称是否命中四条排除表达式，流量、公告、到期等信息节点会被排除。动态 Provider 还须等待加载完成。

**Q：为什么某个地区组没有节点？**

A：订阅可能没有该地区节点，或名称未匹配地区正则。空组兜底为 REJECT，脚本不会把该组改成直连或其他地区。

**Q：为什么 AI 服务还是无法连接？**

A：检查连接记录中的命中规则、所选地区组、实际出口 IP、服务可用地区与节点健康状态。远程规则与进程匹配也可能需要更新。

**Q：远程规则更新失败怎么办？**

A：检查规则下载日志与默认代理的当前出口，确认上游地址可访问。首次冷启动、上游格式变化都可能影响加载。

**Q：脚本更新会覆盖原有设置吗？**

A：策略组、分流规则、规则提供器、DNS 与 sniffer 会重新生成，保留项见上方配置区块表。原始订阅与额外配置建议提前备份。

---

<a id="maintenance"></a>

## 🧪 测试与维护

v2.0.4 发布前以 Node.js 执行断言校验，覆盖静态、纯动态、混合与地区缺失等订阅形态，均可正常执行 `main(config)`。

校验确认生成 36 个策略组、65 条规则、27 个规则提供器，无悬空引用；全部 `filter` / `exclude-filter` 不含环视。

边界用例：「🇬🇧 GB 10Gbps」「香港专线节点01」「日本-PLUS」不被误排，「剩余流量：100GB」「官网：example.com」被排除，「深港-美国01」不归任一地区组。

同时确认 Microsoft 默认 DIRECT、TikTok 不含香港、PayPal 不含自动测速组与默认代理，受限业务全缺失走空组 REJECT，规则含 `muse.ai` 本地保底与 `GEOIP,CN,DIRECT`，不含 `127.0.0.0/8`。

模拟测试不等于已在所有 FlClash / Concord 版本、运行模式或具体节点上完成实机验证。

第三方规则能否持续可用、图标的实际呈现与服务连接情况，以客户端运行结果为准。

---

<a id="credits"></a>

## 🙏 来源与致谢

- [FlClash](https://github.com/concord-net/FlClash) — 客户端项目
- [Mihomo](https://github.com/MetaCubeX/mihomo) — 代理内核与配置机制
- [clash-verge-script](https://github.com/xiaolin-007/clash-verge-script) — DNS 架构参考
- [Qure](https://github.com/Koolson/Qure) 与 [Qure Style SVG](https://github.com/aaANDkk/Qure_Style_SVG) — 策略组图标
- 所有远程规则集的维护者 — 具体仓库与文件见上方规则清单

第三方规则、图标及相关资源的著作权与使用许可，以各自项目的声明为准。

NicoFlow 是独立配置项目，与所引用的客户端、服务及图标项目不存在官方关联。
