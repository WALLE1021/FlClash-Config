# Nico Flow

![Version](https://img.shields.io/badge/version-v2.0.1-blue)
![Core](https://img.shields.io/badge/core-FlClash%20Concord-orange)
![Groups](https://img.shields.io/badge/groups-36-green)
![Rules](https://img.shields.io/badge/rules-57-green)
![RuleSets](https://img.shields.io/badge/rule--sets-27-green)

面向 FlClash（Concord Rust 内核）的个性化网络分流脚本。

**一套配置，适配不同的节点订阅。**

Nico Flow 是一个以 JavaScript 形式提供的代理配置模板。

它将节点来源与分流策略分离：机场或自建节点订阅负责提供代理节点，Nico Flow 负责组织节点、建立策略组、配置规则集、设置 DNS 与嗅探（sniffer），以及决定不同业务的流量应进入哪一组。

当前最新版本为 v2.0.1，与 v1.2.6 并行存在、互不覆盖：`Nico-Flow.js` 与 `flclash.js` 保持原样，v2 使用独立脚本文件与独立规则集缓存目录，可随时切回 v1。

本文档以 v2.0.1 为准，v1 的完整说明见文末差异表与仓库历史。

当前版本：**v2.0.1**（2026-12-27）

| 策略组 | 分流规则 | 远程规则集 | 内嵌进程规则集 |
| :---: | :---: | :---: | :---: |
| 36 | 57 | 27 | 0 |

### 架构总览

```mermaid
flowchart LR
    SUB["节点订阅<br/>机场 / 自建"] --> MAIN["main(config)<br/>Nico-Flow-v2.js"]
    MAIN --> G["36 个策略组"]
    MAIN --> R["57 条分流规则"]
    MAIN --> P["27 个远程规则集"]
    MAIN --> D["DNS + Sniffer"]
    G --> OUT["节点出口"]
    R --> G
    P --> R
```

节点来源与分流策略分离：换订阅只换左边，右边的策略体系不变。

## 快速开始

### 远程脚本

推荐使用以下地址订阅：

```text
https://raw.githubusercontent.com/WALLE1021/FlClash-Config/refs/heads/main/Nico-Flow-v2.js
```

v1.2.6 地址（保持可用）：

```text
https://raw.githubusercontent.com/WALLE1021/FlClash-Config/refs/heads/main/Nico-Flow.js
```

### 使用方法

1. 在 FlClash 中导入自己的 Mihomo 兼容节点订阅。
2. 在配置的脚本或扩展配置功能中添加上述远程 JavaScript 地址。
3. 将脚本绑定到需要使用的订阅配置，执行脚本并应用生成的配置。
4. 首次应用后，等待远程规则集加载，检查策略组与地区节点是否正常。
5. 更换订阅时，将同一脚本应用到新的订阅配置；更新脚本时，刷新远程脚本并重新应用配置。

不同 FlClash 版本的界面名称及入口可能有所差异。

Nico Flow 的入口函数为 `main(config)`，接收客户端解析后的代理配置对象并返回修改后的配置对象。

> 本项目不是节点订阅服务，不包含机场地址、代理节点、账号、密码或访问凭据。使用者需要自行提供合法、受信任的节点来源。

### 文件说明

| 文件 | 用途 |
| --- | --- |
| [Nico-Flow-v2.js](./Nico-Flow-v2.js) | 当前最新脚本 v2.0.1（Concord 内核适配、精简选项架构） |
| [README.md](./README.md) | 项目说明（本文，以 v2.0.1 为准） |
| [Nico-Flow.js](./Nico-Flow.js) | v1.2.6 脚本，保持原样 |
| [flclash.js](./flclash.js) | v1.2.6 兼容旧订阅地址的同版本副本，保持原样 |

## 设计原则

**节点与策略分离**：保留订阅提供的节点定义，统一重新组织分流策略。

**稳定优先**：通用流量、AI 服务、地区限定业务分别处理，不以最低测速延迟作为唯一选择依据。

**自动分类**：根据节点名称中的地区信息识别香港、新加坡、日本、台湾和美国节点。

**有效节点覆盖**：通用手动选择、延迟优选、故障转移及智能优选纳入全部符合过滤条件的节点，不局限于五个预设地区。

**精准分流**：通过应用进程、基础域名、远程规则集及国内规则逐层匹配。

**精简选项**：36 个策略组名称不变，20 个业务组仅保留与业务相关的出口选项，减少误选。

**内核适配**：全部筛选正则兼容 Concord 的 Rust `regex` 引擎，不使用前后向环视。

## 策略组体系

```mermaid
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

36 组分四层：通用组管总入口，AI 组走专线，业务组按业务选出口，地区组与自动组落到真实节点。

### 1. 通用策略组

五个通用策略组固定置于列表最前方，名称不包含额外符号或空格，选项与默认逻辑与 v1 一致。

| 策略组 | 内核类型 | 功能 | 节点或选项范围 |
| --- | --- | --- | --- |
| 默认代理 | `select` | 通用流量总入口 | 通用策略组、五个地区组及 DIRECT |
| 手动选择 | `select` | 手动固定具体节点 | 全部符合筛选条件的节点 |
| 延迟优选 | `url-test` | 根据健康检查延迟自动选择 | 全部符合筛选条件的节点 |
| 故障转移 | `fallback` | 优先使用可用节点，故障时切换 | 全部符合筛选条件的节点，地区交错排序 |
| 智能优选 | `smart` | 使用支持 Smart 的内核进行智能选择 | 全部符合筛选条件的节点 |

默认代理预设选择**智能优选**，DIRECT 固定在选项最后，不作为默认选项；该组不会引用自身。

### 2. AI 专属分流

AI 服务独立于普通业务选项配置，不默认混用香港、台湾或通用自动选路策略组，选项与默认逻辑与 v1 一致。

| 策略组 | 预设默认出口 |
| --- | --- |
| ChatGPT | ⭐ AI专线 |
| Claude | ⭐ AI专线 |
| Muse | ⭐ AI专线 |
| Gemini | ⭐ AI专线 |
| AI服务 | ⭐ AI专线 |

上述五个策略组均为 `select` 类型，包含且只包含以下四个策略组选项，顺序固定：

```text
⭐ AI专线
🇺🇸 United States
🇸🇬 Singapore
🇯🇵 Japan
```

**AI 专线**采用 `fallback` 类型，直接引用实际节点：静态节点优先按美国、日本、新加坡选取，最多分别选取 5、3、2 个代表节点并去重，取样时名称含专线/优化/精品/高速及低倍率节点优先；四个 AI 应用组与 AI服务默认均走 AI 专线，地区组作手动备选；

动态 `proxy-providers` 通过 `use` 和地区筛选交给内核处理。

健康检查地址为 `https://chatgpt.com/cdn-cgi/trace`，间隔 600 秒，`expected-status` 为 `200`。

AI 专线不使用香港与台湾地区筛选条件。

AI 分流旨在让服务使用较明确的地区出口，并降低不必要的出口切换。是否能访问相应服务，还取决于节点实际出口 IP、网络质量、服务支持地区、账号状态及平台政策；

本脚本不保证服务百分之百可用或账号免受风控影响。

### 3. 社交、影音与常用服务（精简选项）

除 AI 服务外，脚本建立 20 个独立业务策略组。v2 不再给每个业务组塞入全部通用与地区选项，而是按业务保留相关出口：

| 策略组 | 选项 | 预设默认出口 |
| --- | --- | --- |
| Threads | 默认代理、香港、新加坡、美国 | 香港（缺失时新加坡 → 美国 → 默认代理） |
| instagram | 默认代理、香港、新加坡、美国 | 香港（缺失时新加坡 → 美国 → 默认代理） |
| X | 默认代理、香港、新加坡、日本、美国 | 香港（缺失时新加坡 → 日本 → 美国 → 默认代理） |
| Reddit | 默认代理、香港、新加坡、美国 | 香港（缺失时新加坡 → 美国 → 默认代理） |
| Telegram | 默认代理、香港、新加坡、手动选择 | 新加坡（缺失时香港 → 默认代理） |
| Youtube | 默认代理、香港、新加坡、日本、台湾、美国 | 香港（缺失时新加坡 → 日本 → 美国 → 台湾 → 默认代理） |
| Netflix | 香港、新加坡、日本、台湾、美国、手动选择 | 新加坡（缺失时香港 → 日本 → 台湾 → 美国 → 手动选择） |
| Disney | 香港、新加坡、日本、台湾、美国、手动选择 | 香港（缺失时新加坡 → 日本 → 台湾 → 美国 → 手动选择） |
| TikTok | 新加坡、日本、台湾、美国、手动选择 | 日本（不含香港；缺失时新加坡 → 台湾 → 美国 → 手动选择） |
| Spotify | 默认代理、香港、新加坡、日本、美国 | 默认代理 |
| BiliBili | DIRECT、香港、台湾 | DIRECT |
| Github | 默认代理、香港、新加坡、日本 | 香港（缺失时新加坡 → 日本 → 默认代理） |
| GooglePlay | 默认代理、香港、日本、台湾、美国 | 香港（缺失时台湾 → 美国 → 日本 → 默认代理） |
| Google | 默认代理、香港、新加坡、日本、美国 | 香港（缺失时新加坡 → 日本 → 美国 → 默认代理） |
| Apple | DIRECT、默认代理、香港、美国 | DIRECT |
| Microsoft | DIRECT、默认代理、香港、美国 | DIRECT |
| SteamCN | DIRECT、默认代理 | DIRECT |
| Steam | 默认代理、香港、日本、美国、DIRECT | 香港（缺失时日本 → 美国 → 默认代理） |
| PayPal | 香港、美国、DIRECT、手动选择 | 香港（缺失时美国 → 手动选择） |
| GlobalMedia | 默认代理、香港、新加坡、日本、美国 | 香港（缺失时新加坡 → 日本 → 美国 → 默认代理） |

说明：

- 表中地区名指对应的地区策略组（🇭🇰 Hong Kong 等），不是裸节点。
- “缺失时”回落仅针对静态订阅中未识别到相应地区节点的情况；动态 Provider 无法在脚本阶段枚举节点，默认项按主地区预设，实际节点由内核加载后筛选。
Netflix、Disney、TikTok 有首选默认地区，首选地区缺失时按表中顺序回落，避免指向空组被 REJECT；TikTok 选项不含香港；

PayPal 不含默认代理与自动测速类策略组，避免支付出口被自动切换。
- Microsoft 在 v2 改为默认 DIRECT（v1 为香港）。

### 4. 地区策略组

地区策略组集中排列在业务策略组之后，均采用 `select` 类型，不默认执行地区内自动测速：

| 顺序 | 策略组 |
| :---: | --- |
| 1 | 🇭🇰 Hong Kong |
| 2 | 🇸🇬 Singapore |
| 3 | 🇯🇵 Japan |
| 4 | 🇨🇳 Taiwan |
| 5 | 🇺🇸 United States |

识别依据是节点名称，而不是对出口 IP 的地理位置实测。节点命名不规范或名称与实际出口不一致时，地区归类也可能出现偏差。

**中转防串台**：静态订阅中，名称含“深港、广港、沪港、京港、莞港、苏港、粤港”等中转字样且同时命中新加坡、日本、美国、台湾任意一区的节点，实际出口在其他地区，不归入香港静态列表。

例如“深港-美国01”只归入美国组。动态 Provider 的香港 `filter` 仍由内核按香港正则筛选，脚本无法预先排除此类中转节点。

#### 地区筛选表达式（Concord / Rust regex 兼容）

全部表达式不使用前后向环视（`(?<!...)` / `(?!...)`），字母代码用非捕获边界 `(?:^|[^a-z])...(?:[^a-z]|$)` 匹配，并补全常见三字机场码与节点词：

**🇭🇰 Hong Kong**

```regex
(?i)🇭🇰|港|hong\s*kong|(?:^|[^a-z])(?:hkg?|hkt|hkbn)(?:[^a-z]|$)
```

**🇸🇬 Singapore**

```regex
(?i)🇸🇬|新加坡|狮城|獅城|singapore|(?:^|[^a-z])(?:sgp?|sin)(?:[^a-z]|$)
```

**🇯🇵 Japan**

```regex
(?i)🇯🇵|日本|东京|東京|大阪|埼玉|软银|軟銀|japan|tokyo|osaka|softbank|(?:^|[^a-z])(?:jpn?|tyo|nrt|kix|iij)(?:[^a-z]|$)
```

**🇺🇸 United States**

```regex
(?i)🇺🇸|美国|美國|美西|美东|美東|洛杉矶|洛杉磯|圣何塞|聖何塞|西雅图|西雅圖|硅谷|矽谷|纽约|紐約|芝加哥|达拉斯|達拉斯|阿什本|俄勒冈|俄勒岡|迈阿密|邁阿密|华盛顿|華盛頓|united\s*states|los\s*angeles|san\s*jose|seattle|new\s*york|(?:^|[^a-z])(?:usa?|lax|sjc|sea|nyc|sfo)(?:[^a-z]|$)
```

**🇨🇳 Taiwan**

```regex
(?i)🇹🇼|台湾|台灣|台北|臺北|新北|彰化|高雄|台中|臺中|taiwan|hinet|(?:^|[^a-z])(?:twn?|tpe)(?:[^a-z]|$)
```

## 节点筛选与健康检查

### 排除筛选（防误杀）

以下四条排除正则应用于所有仅包含节点的策略组，包括手动选择、延迟优选、故障转移、智能优选、五个地区组及 AI 专线，共 10 个策略组：

```regex
(?i)剩余|剩餘|已用|\d+(?:\.\d+)?\s*(?:GB|TB)(?:[^a-z]|$)|流量\s*[:：]|traffic|remaining
(?i)到期|过期|過期|有效期|expir
(?i)重置|reset
(?i)官网|官網|网址|網址|域名|公告|套餐|客服|群组|群組|频道|頻道|说明|說明|教程|失联|失聯|测试节点|測試節點|失效节点|失效節點|website|telegram|(?:^|[^a-z])tg(?:[^a-z]|$)
```

与 v1 相比，v2 的排除规则刻意收窄以防误杀：

- 不再因名称含“节点”二字排除（“香港专线节点01”可正常使用）；
- 流量数字仅在“数字 + GB/TB”构成用量信息时排除（如“剩余流量：100GB”），“🇬🇧 GB 10Gbps”这类带宽标注不排除；
- 新增说明、教程、失联、测试节点、失效节点等信息节点关键词。

脚本对订阅内的静态节点先执行名称筛选，再将这些表达式写入 `exclude-filter`；动态 Provider 由内核执行过滤。

多条表达式在生成配置中以反引号分隔。

### 健康检查参数

| 策略组 | 检查间隔 | 超时 | 惰性检测 | 检查目标 | expected-status |
| --- | ---: | ---: | --- | --- | :---: |
| 延迟优选 | 900 秒 | 5 秒 | 开启 | `https://www.gstatic.com/generate_204` | `204` |
| 故障转移 | 1200 秒 | 5 秒 | 开启 | `https://www.gstatic.com/generate_204` | `204` |
| 智能优选 | 900 秒 | 5 秒 | 开启 | `https://www.gstatic.com/generate_204` | `204` |
| AI 专线 | 600 秒 | 5 秒 | 开启 | `https://chatgpt.com/cdn-cgi/trace` | `200` |

以上自动策略组均设置 `max-failed-times: 2`；延迟优选另设 50 ms 容差。

v2 将超时由 v1 的 8 秒收紧为 5 秒，并显式声明 `expected-status`。具体检测与切换行为以所用内核实现为准。

脚本执行本身不主动逐个检测或访问节点；健康检查由代理内核在运行期间完成。节点很多时，全量自动策略可能增加检测开销。

## 分流规则

Nico Flow v2 在规则模式下生成 57 条匹配规则，并配置 27 个远程 YAML 规则提供器；

不再创建内嵌（inline）进程规则集，进程规则直接写在规则列表中。

### 匹配逻辑

规则按从上到下的顺序匹配，主要结构如下：

```mermaid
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

越靠前优先级越高：先保局域网直连，再按应用与域名精准分流，最后国内兜底、其余走默认代理。

1. 拒绝未指定地址流量（`0.0.0.0/32`、`::/128`），并阻止 TUN 入站中目的端口为 853 的连接。
2. 内嵌私有网段（10/8、172.16/12、192.168/16、100.64/10、169.254/16、fc00::/7、fe80::/10）直接直连，不依赖远程规则；其后局域网规则（Lan）匹配后直连。
3. 直接内嵌 6 条应用进程规则：ChatGPT、Claude、Muse、Gemini、Threads、instagram 的 Android 包名优先匹配，减少共享域名造成的分流冲突。
4. 匹配本地内嵌的 12 条 AI 核心域名。
5. 匹配四个独立 AI 远程规则及综合 AI 规则。
6. 匹配社交、影音、Google、Apple、Microsoft、Steam、PayPal 及其他业务规则（共 27 条远程 `RULE-SET`，顺序与 v1 一致）。
7. 匹配综合媒体规则。
8. ChinaMax 规则命中的流量直连；其后以 `GEOIP,CN,DIRECT` 兜底国内 IP 直连。
9. 未命中前述规则的流量交由默认代理（`MATCH,默认代理`）处理。

### 内嵌应用进程规则

| Android 包名 | 分流目标 |
| --- | --- |
| `com.openai.chatgpt` | ChatGPT |
| `com.anthropic.claude` | Claude |
| `com.facebook.aura` | Muse |
| `com.google.android.apps.bard` | Gemini |
| `com.instagram.barcelona` | Threads |
| `com.instagram.android` | instagram |

进程匹配依赖系统、客户端和运行模式对进程信息的支持，应用版本更新后包名也可能变化。

### AI 基础域名

除远程规则集外，脚本额外内嵌 12 条 AI 核心域名规则：

| 服务 | 内置域名 |
| --- | --- |
| ChatGPT | `chatgpt.com`、`openai.com`、`oaistatic.com`、`oaiusercontent.com`、`sora.com` |
| Claude | `claude.ai`、`claude.com`、`anthropic.com`、`claudeusercontent.com` |
| Gemini | `gemini.google.com`、`aistudio.google.com`、`generativelanguage.googleapis.com` |

v2 不再内嵌 `muse.ai`，Muse 的域名覆盖由远程 MuseAI 规则集负责。远程规则集仍需要正常加载，不能将内嵌规则视为完整的替代方案。

### 远程规则集清单

全部远程规则集配置为 `http` 类型、`classical` 行为、`yaml` 格式，更新间隔为 `86400` 秒（24 小时），下载策略为默认代理。

缓存路径与 v1 隔离，统一为 `./ruleset/nico-flow-v2/<slug>.yaml`（`AI规则` 映射为 `ai-general`，其余为规则名小写，

如 `lan.yaml`、`google-play.yaml`），两版切换不会互相覆盖缓存。27 个上游 URL 与 v1 完全一致：

| 规则集名称 | 分流目标 | 上游来源 |
| --- | --- | --- |
| Lan | DIRECT | [Amnesiash/ladder_rules_script](https://raw.githubusercontent.com/Amnesiash/ladder_rules_script/main/rules/mihomo/lan.yaml) |
| OpenAI | ChatGPT | [VPSDance/ai-proxy-rules](https://raw.githubusercontent.com/VPSDance/ai-proxy-rules/main/rules/clash/openai.yaml) |
| Claude | Claude | [bgpeer/rules](https://raw.githubusercontent.com/bgpeer/rules/main/clash/anthropic.yaml) |
| MuseAI | Muse | [hbs1313/surgerule](https://raw.githubusercontent.com/hbs1313/surgerule/main/muse.yaml) |
| Gemini | Gemini | [VPSDance/ai-proxy-rules](https://raw.githubusercontent.com/VPSDance/ai-proxy-rules/main/rules/clash/google-ai.yaml) |
| AI规则 | AI服务 | [heimian0722-hash/clashrule](https://raw.githubusercontent.com/heimian0722-hash/clashrule/main/AI-Domain.yaml) |
| Apple | Apple | [SynlenceLab/SynlenceRule](https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/Apple/Apple_No_Resolve.yaml) |
| BiliBili | BiliBili | [SynlenceLab/SynlenceRule](https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/BiliBili/BiliBili_No_Resolve.yaml) |
| Netflix | Netflix | [SynlenceLab/SynlenceRule](https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/Netflix/Netflix_No_Resolve.yaml) |
| Disney | Disney | [Valiumlove/MultiClientProxyCore](https://raw.githubusercontent.com/Valiumlove/MultiClientProxyCore/main/rules/Mihomo/Disney.yaml) |
| TikTok | TikTok | [SynlenceLab/SynlenceRule](https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/TikTok/TikTok.yaml) |
| Spotify | Spotify | [SynlenceLab/SynlenceRule](https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/Spotify/Spotify_No_Resolve.yaml) |
| Google | Google | [SynlenceLab/SynlenceRule](https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/Google/Google_No_Resolve.yaml) |
| SteamCN | SteamCN | [MetaCubeX/meta-rules-dat](https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/classical/steam@cn.yaml) |
| Steam | Steam | [SynlenceLab/SynlenceRule](https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/Steam/Steam_No_Resolve.yaml) |
| Microsoft | Microsoft | [SynlenceLab/SynlenceRule](https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/Microsoft/Microsoft.yaml) |
| PayPal | PayPal | [SynlenceLab/SynlenceRule](https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/PayPal/PayPal.yaml) |
| Telegram | Telegram | [SynlenceLab/SynlenceRule](https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/Telegram/Telegram_No_Resolve.yaml) |
| GlobalMedia | GlobalMedia | [LM-Firefly/Rules](https://raw.githubusercontent.com/LM-Firefly/Rules/master/Clash-RuleSet-Classical/GlobalMedia.yaml) |
| ChinaMax | DIRECT | [SynlenceLab/SynlenceRule](https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/ChinaMax/ChinaMax.yaml) |
| threads | Threads | [SynlenceLab/SynlenceRule](https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/Threads/Threads.yaml) |
| instagram | instagram | [SynlenceLab/SynlenceRule](https://raw.githubusercontent.com/SynlenceRule/main/Rules/Clash/Instagram/Instagram.yaml) |
| twitter | X | [SynlenceLab/SynlenceRule](https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/Twitter/Twitter.yaml) |
| reddit | Reddit | [SynlenceLab/SynlenceRule](https://raw.githubusercontent.com/SynlenceRule/main/Rules/Clash/Reddit/Reddit.yaml) |
| youtube | Youtube | [SynlenceLab/SynlenceRule](https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/YouTube/YouTube.yaml) |
| github | Github | [SynlenceLab/SynlenceRule](https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/GitHub/GitHub.yaml) |
| google-play | GooglePlay | [MetaCubeX/meta-rules-dat](https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/classical/google-play.yaml) |

综合 AI 规则以境外 AI 服务分流为设计目标。

第三方规则集内容由各自维护者更新，本脚本不内置一份不可变的“所有海外 AI”清单，也无法保证上游永远排除国内 AI 域名。出现误分流时，需以实际命中规则为准。

远程更新是客户端按照配置周期重新获取上游文件，并非实时同步。上游仓库可能调整路径、规则格式或覆盖范围，也可能暂停维护。规则实际生效以客户端成功加载的版本为准。

## DNS 配置

```mermaid
flowchart LR
    Q["域名查询"] --> POL{"Lan / ChinaMax 域名?"}
    POL -- 是 --> CN["国内 DoH<br/>223.5.5.5 · doh.pub"]
    POL -- 否 --> FG["境外 DoH<br/>1.1.1.1 · dns.google"]
    CN --> FAKE["Fake-IP<br/>198.18.0.1/16"]
    FG --> FAKE
    FAKE --> RULE["按规则选出口"]
```

国内域名走国内解析、境外域名走境外解析，Fake-IP 让分流规则先于真实解析生效。

DNS 配置参考 [clash-verge-script](https://github.com/xiaolin-007/clash-verge-script) 的国内外 DNS 分离、DoH 与 Fake-IP 设计，并由本脚本重新生成。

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

### DNS 服务与用途

| 用途 | 服务地址 |
| --- | --- |
| 默认引导解析（`default-nameserver`） | `223.5.5.5`、`119.29.29.29` |
| 国内 DNS / 节点服务器域名解析 / 直连解析 | `https://223.5.5.5/dns-query`、`https://doh.pub/dns-query` |
| 默认 DoH 上游（`nameserver`） | `https://1.1.1.1/dns-query`、`https://dns.google/dns-query` |

`nameserver-policy` 以 `rule-set:Lan,ChinaMax` 将局域网与国内规则域名指向国内 DoH，不再依赖 `geosite:private,cn`。

Fake-IP 排除列表在 v1 基础上补充了系统联网检测（`captive.apple.com`、`connect.rom.miui.com`）与 NTP（`+.pool.ntp.org`）。

同时补充 STUN（`+.stun.*.*` 等多级通配、`stun.l.google.com`）与 Bilibili CDN（`*.mcdn.bilivideo.cn`）等需要真实 IP 的域名。

DNS 配置会覆盖原订阅中的 `dns` 区块。使用自定义 DNS、企业内网或特殊域名解析的用户，应在应用前备份并检查配置。

## Sniffer（域名嗅探）

v2 新增 sniffer 覆盖，脚本会写入 `config.sniffer`，替换原订阅的 sniffer 定义：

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

嗅探用于在纯 IP 连接中还原域名以便命中域名规则；米家云与 Apple 推送域名跳过嗅探，避免影响设备连接。

若原订阅依赖自定义 sniffer 设置，应用 v2 前请先备份。

## 图标与界面

每个生成的策略组都配置一个独立图标地址，共 36 个策略组图标映射，与 v1 完全一致。通用策略使用无符号前缀的四字中文名称，地区策略使用旗帜与英文名称。

业务及地区图标主要来自 Qure 与 Qure Style SVG 图标项目，通过远程地址由客户端加载，可能受客户端版本、网络访问和本地缓存影响。

## v2.0.1 与 v1.2.6 的差异

```mermaid
timeline
    title 版本演进
    v1.2.6 : 36 组全选项 : 52 条规则 : 环视正则
    v2.0.0 : Concord 适配 : 业务选项精简 : DNS + Sniffer 覆盖
    v2.0.1 : 流媒体缺区回落 : AI 默认走专线 : 局域网内嵌直连
```


| 项目 | v1.2.6 | v2.0.1 |
| --- | --- | --- |
| 脚本文件 | `Nico-Flow.js` / `flclash.js` | 新增 `Nico-Flow-v2.js`，v1 文件不动 |
| 策略组 | 36 个，业务组含全部通用与地区选项 | 36 个，名称不变，20 个业务组选项精简 |
| Microsoft 默认 | 香港 | DIRECT |
| 地区正则 | 含环视 `(?<![a-z])` / `(?![a-z])` | 无环视，Rust regex 兼容边界，补全三字码与节点词 |
| 中转节点 | “深港-美国”类节点同时进入香港组 | 静态归类排除，出口地区优先 |
| 排除正则 | 含“节点”“GB”字样即排除 | 收窄防误杀，新增信息节点关键词 |
| 健康检查 | 超时 8 秒，无 `expected-status` | 超时 5 秒，常规组 `204`、AI 专线 `200` |
| 分流规则 | 52 条 | 57 条（含 7 条内嵌私有网段直连） |
| 规则提供器 | 27 远程 + 4 内嵌进程 | 27 远程 + 0 内嵌，进程规则直接内嵌于 rules |
| 规则缓存路径 | `./ruleset/flclash-portable/NN.yaml` | `./ruleset/nico-flow-v2/<slug>.yaml`，与 v1 隔离 |
| 回环拒绝 | 含 `127.0.0.0/8`、`::1/128` | 移除，仅保留 `0.0.0.0/32`、`::/128` |
| AI 核心域名 | 13 条（含 `muse.ai`） | 12 条（移除 `muse.ai`） |
| 国内兜底 | ChinaMax 后直接 MATCH | ChinaMax 后补充 `GEOIP,CN,DIRECT` |
| DNS 上游 | 4 家境外 DoH，`geosite:private,cn` 策略 | 2 家境外 DoH，`rule-set:Lan,ChinaMax` 策略，Fake-IP 排除补充 |
| Sniffer | 保留原订阅定义 | 脚本覆盖写入 |

相同部分：36 个策略组名称与顺序、27 个远程规则 URL、36 个图标 URL、节点重名与链式代理校验、`smart` 类型、`default-selected` 与 `empty-fallback` 行为。

## 兼容性与安全边界

### 会修改哪些配置

| 区块 | 行为 |
| --- | --- |
| `proxies` | 保留原节点定义 |
| `proxy-providers` | 保留原 Provider 定义；新策略组引用其名称 |
| `proxy-groups` | 根据脚本重新生成 |
| `rules` | 替换为 Nico Flow v2 的规则 |
| `rule-providers` | 替换为 Nico Flow v2 的规则提供器 |
| `dns` | 替换为 Nico Flow v2 的 DNS |
| `sniffer` | 替换为 Nico Flow v2 的 sniffer |
| `mode` | 设置为 `rule` |
| `find-process-mode` | 设置为 `strict` |
| `hosts`、端口及其他未涉及配置 | 保留原定义 |

脚本支持直接包含 `proxies` 的配置、仅包含 `proxy-providers` 的配置，以及两者并存的配置。

对于动态 Provider，脚本不会自行下载节点订阅或读取远程订阅凭据，而是将加载交给客户端内核。

### 使用条件

- 目标环境为 FlClash（Concord Rust 内核）；全部筛选正则已按 Rust `regex` 语法编写，不含环视。
智能优选使用 `smart` 类型；不支持该类型的内核不能直接使用当前配置。

对于不支持 Smart 的版本，可在自行维护的脚本副本中将 `PORTABLE_SMART_TYPE` 替换为 `url-test`，并重新验证。
`default-selected`、`empty-fallback`、进程规则及正则语法的支持情况与客户端和内核版本相关；

`default-selected` 与 `empty-fallback` 已在目标环境实机验证生效。
原机场的策略组会被替换。如果现有链式代理依赖未保留的原策略组，或节点名称与新策略组冲突，脚本会报告相应问题，而不是擅自改写节点凭据或链路。

特殊订阅应先检查依赖关系。

### 隐私与使用范围

脚本不内置账号、节点密码或个人订阅地址，不执行外部 JavaScript，也不包含向作者上传用户配置的逻辑。

客户端运行仍会访问配置中列出的 DNS 服务、健康检查地址、规则源及图标地址，这是配置正常工作的网络依赖。

请使用可信节点和规则源，遵守所在地法律法规与各服务的使用条款，不公开分享含有私人订阅凭据的原始配置文件。

## 常见问题

**v2 会覆盖 v1 吗？**  
不会。v2 是独立文件与独立缓存目录，v1 的 `Nico-Flow.js`、`flclash.js` 保持原样；切回 v1 只需重新绑定 v1 脚本地址。

**为什么业务组的选项变少了？**  
v2 精简选项架构：每个业务组只保留与业务相关的出口。需要其他出口时，可先在默认代理或地区组中调整，或切回 v1。

**为什么故障转移或手动选择显示的节点比原订阅少？**  
先查看节点名称是否命中四条排除表达式；流量、公告、到期等信息节点会被排除。动态 Provider 则须等待加载完成。

**为什么某个地区组没有节点？**  
订阅可能没有该地区节点，或名称未匹配地区正则。脚本设置空组兜底为 REJECT，不会偷偷将该组改成直连或其他地区。

**为什么 AI 服务还是无法连接？**  
检查连接记录中的命中规则、所选地区组、实际出口 IP、服务可用地区和节点健康状态。远程规则与应用进程匹配也可能需要更新。

**远程规则更新失败怎么办？**  
检查规则下载日志及默认代理当前出口，并确认上游地址是否可访问。首次冷启动或上游规则格式变化都可能影响加载结果。

**脚本更新会覆盖原来的设置吗？**  
会重新生成策略组、分流规则、规则提供器、DNS、sniffer 等部分；具体保留项见上方配置区块表。原始订阅与用户额外配置建议提前备份。

## 测试与维护

v2.0.1 提交前已用 Node.js 执行断言校验，覆盖：静态订阅、仅 Provider 订阅、混合订阅、缺失部分地区订阅均能正常执行 `main(config)`；

准确生成 36 个策略组、57 条规则、27 个规则提供器且无悬空引用；全部 `filter` / `exclude-filter` 不含环视；

边界用例“🇬🇧 GB 10Gbps”“香港专线节点01”不被排除、“剩余流量：100GB”“官网：example.com”被排除、“深港-美国01”只归入美国组；

Microsoft 默认 DIRECT、TikTok 不含香港、PayPal 不含自动测速组与默认代理、规则不含 `muse.ai` 与 `127.0.0.0/8` 且包含 `GEOIP,CN,DIRECT`。

模拟测试不代表已在所有 FlClash / Concord 版本、运行模式或具体节点上完成实机验证。

第三方规则是否持续可用、所有图标的实际呈现及服务连接情况，以客户端运行结果为准。

## 来源与致谢

- [FlClash](https://github.com/concord-net/FlClash) — 客户端项目。
- [Mihomo](https://github.com/MetaCubeX/mihomo) — 代理内核及配置机制。
[clash-verge-script](https://github.com/xiaolin-007/clash-verge-script) — DNS 架构参考。
[Qure](https://github.com/Koolson/Qure) 和 [Qure Style SVG](https://github.com/aaANDkk/Qure_Style_SVG) — 策略组图标。
- 所有远程规则集的维护者 — 具体仓库及文件参见上方规则清单。

第三方规则、图标及相关资源的著作权和使用许可，以各自项目的声明为准。Nico Flow 是独立配置项目，与所引用的客户端、服务及图标项目不存在官方关联。
