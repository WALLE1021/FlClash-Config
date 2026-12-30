<a id="nicoflow"></a>

# NicoFlow · FlClash 脚本｜自动分流与覆写脚本

![版本](https://img.shields.io/badge/NicoFlow-v2.0.5-blue) ![客户端](https://img.shields.io/badge/FlClash-脚本-green) ![默认推荐](https://img.shields.io/badge/Standard-默认推荐-orange)

NicoFlow 是一款为 FlClash 设计的 JavaScript 覆写脚本，支持节点自动分组、智能选择、故障转移、AI 专线、流媒体分流和独立应用出口管理。

提供精简版、通用版和完整版，适用于从初次使用代理工具到需要精细化分流的不同用户。

项目附带完整的 FlClash 脚本导入教程、配置说明、规则集清单和常见问题解决方案。

> [!IMPORTANT]
> NicoFlow 不提供代理节点，也不包含可直接使用的节点订阅。使用前需要自行准备可用的节点配置。

[🚀 快速开始](#quick-start) · [🔗 脚本地址](#script-links) · [🧭 版本选择](#versions) · [📖 使用教程](docs/tutorial.md) · [🛠️ 故障排查](docs/faq.md)

> [!WARNING]
> **验证状态**：Concord 内核运行与 FlClash 真机验证均未系统完成，请以实际设备结果为准。
>
> **风险提示**：启用 NicoFlow 会替换原有策略组与分流规则，自定义 DNS 和域名嗅探（Sniffer）配置可能不再沿用；使用企业内网规则、特殊链式代理或自定义规则的用户，请提前备份原始设置。

> [!TIP]
> 日常使用推荐 🔵 Standard；首次使用可以选择 🟢 Lite；需要精细化出口管理选择 🟣 Full。确认原订阅可用 → 添加脚本 → 绑定订阅 → 应用配置 → 切到规则模式 → [验证生效](#verify)。

<a id="toc"></a>

## 📑 目录

- [🧭 版本选择](#versions)
- [🚀 快速开始](#quick-start)
- [🔀 多机场订阅（进阶）](#multi-subscription)
- [✅ 如何确认已经生效](#verify)
- [📖 使用教程](docs/tutorial.md)
- [🎛️ 常用操作、分流与更新恢复](docs/guide.md)
- [🛠️ 常见问题与故障排查](docs/faq.md)
- [🔒 兼容性与隐私](docs/compatibility.md)
- [⚙️ 技术文档](docs/technical.md)
- [📝 更新记录与致谢](docs/changelog.md)

---

<a id="versions"></a>

## 🧭 版本选择

### 🔵 Standard · 通用版（推荐）

适合大多数日常用户。可以分别管理 AI、社交媒体、流媒体、Google、系统服务和游戏平台，兼顾使用便利性与出口控制。

```text
https://raw.githubusercontent.com/WALLE1021/FlClash-Config/refs/heads/main/Nico-Flow-Standard.js
```

### 🟢 Lite · 精简版

适合第一次使用 FlClash，或者只需要国内直连、境外代理的用户。保留自动选择和手动选择，不需要理解复杂的策略组。

```text
https://raw.githubusercontent.com/WALLE1021/FlClash-Config/refs/heads/main/Nico-Flow-Lite.js
```

### 🟣 Full · 完整版

适合需要分别控制 ChatGPT、Claude、Gemini、Threads、YouTube、Netflix 等应用出口的进阶用户。

```text
https://raw.githubusercontent.com/WALLE1021/FlClash-Config/refs/heads/main/Nico-Flow-Full.js
```

### 按需求选版本

| 使用需求 | 推荐版本 |
|---|---|
| 第一次使用代理工具 | 🟢 Lite |
| 只需要国内直连、境外代理 | 🟢 Lite |
| 日常使用 AI、社交和视频服务 | 🔵 Standard |
| 希望 AI 使用独立出口 | 🔵 Standard / 🟣 Full |
| 希望社交媒体和视频使用不同地区 | 🔵 Standard / 🟣 Full |
| 希望 ChatGPT 与 Claude 使用不同出口 | 🟣 Full |
| 希望 YouTube 与 Netflix 使用不同地区 | 🟣 Full |
| 希望为 PayPal 单独指定出口 | 🟣 Full |
| 希望独立调整 Apple 和 Microsoft | 🟣 Full |
| 希望进一步控制各应用的分流行为 | 🟣 Full |

### 📊 版本对比

| 项目 | 🔵 Standard | 🟢 Lite | 🟣 Full |
|---|:---:|:---:|:---:|
| 策略组 | 15 | 3 | 36 |
| 内置规则 | 67 | 73 | 65 |
| 远程规则集 | 15 | 3 | 27 |
| 分类出口 | ✅ | ❌ | ✅ |
| 单应用出口 | ❌ | ❌ | ✅ |
| AI 专线 | ✅ | ❌ | ✅ |
| 地区组 | 5 | 0 | 5 |

✅ 支持　❌ 不支持

- **自动选择**　Standard 和 Full 使用 Smart，Lite 使用 URL-Test。
- **国内规则集**　Standard 和 Lite 使用 ChinaLite，Full 使用 ChinaMax。

Standard 虽然没有独立应用出口控制，但仍有应用识别规则，AI、社交、流媒体等业务按分类归入对应策略组。

内置分流规则数量与远程规则集规模属于不同统计口径。Lite 虽然拥有更多本地保底规则，但远程规则集数量和总体规则数据量更少，不代表它比 Full 更复杂。

[↑ 返回顶部](#nicoflow) · [返回目录](#toc)

---

<a id="quick-start"></a>

## 🚀 快速开始

### 📌 使用前准备

| 组成部分 | 主要作用 |
|---|---|
| 节点订阅 | 提供可用的代理节点 |
| NicoFlow | 整理节点并生成分流策略 |
| FlClash | 执行配置并建立网络连接 |

#### 📋 使用前检查

- [ ] 已安装支持脚本功能的 FlClash。
- [ ] 已准备可用的节点订阅。
- [ ] 原始订阅能够正常建立代理连接。
- [ ] 当前网络能够访问脚本及远程规则资源。

本教程主要适用于通过链接或兼容配置文件导入、且提供扩展脚本入口的配置。FlClash 内置的自定义配置类型可能采用不同的管理方式，不一定提供与普通订阅相同的扩展脚本入口。

FlClash 官方项目：[concord-net/FlClash](https://github.com/concord-net/FlClash)

官方下载：[FlClash Releases](https://github.com/concord-net/FlClash/releases/latest)

请优先从官方仓库下载，不建议使用来源不明的第三方安装包。

> [!WARNING]
> 启用 NicoFlow 后，原有策略组与分流规则将被替换，自定义 DNS 和域名嗅探（Sniffer）配置可能不再沿用。使用企业内网规则、特殊链式代理或自定义规则的用户，请提前备份原始设置。远程脚本更新可能改变配置行为；客户端还需要访问第三方 DNS、规则集、健康检查及图标服务器。私人订阅地址、节点密码和访问凭据不得公开分享。

<details>
<summary><strong>💾 使用前建议备份哪些内容</strong></summary>

| 备份内容 | 用途 |
|---|---|
| 原始订阅地址或配置文件 | 恢复订阅原始状态 |
| 当前正常运行的脚本文件 | 固定版本或回退旧版本 |
| 自定义 DNS 设置 | 解除绑定后对照恢复 |
| 自定义分流规则 | 解除绑定后对照恢复 |
| 策略组当前选择截图 | 切换或恢复后重新选定出口 |
| 特殊链式代理配置 | 排查链式引用与恢复原配置 |

备份保存在私人、安全的位置。含有订阅地址、UUID、密码、Token 或其他凭据的配置，不要提交到公开仓库。

</details>

<a id="script-links"></a>

### 🔗 脚本地址

每个订阅同一时间只需要绑定一个 NicoFlow 版本，无需同时添加三个版本。

> [!IMPORTANT]
> 以下地址为 NicoFlow 远程脚本地址，需要添加至 FlClash 的脚本功能中。远程脚本地址与节点订阅地址是两类不同的地址：请勿将脚本地址作为节点订阅直接导入，也不要把节点订阅地址填进脚本导入框。

<a id="script-standard"></a>

#### 🔵 01 · Standard 通用版（推荐）

仅供「脚本」导入，请勿填入节点订阅。

```text
https://raw.githubusercontent.com/WALLE1021/FlClash-Config/refs/heads/main/Nico-Flow-Standard.js
```

<a id="script-lite"></a>

#### 🟢 02 · Lite 精简版

仅供「脚本」导入，请勿填入节点订阅。

```text
https://raw.githubusercontent.com/WALLE1021/FlClash-Config/refs/heads/main/Nico-Flow-Lite.js
```

<a id="script-full"></a>

#### 🟣 03 · Full 完整版

仅供「脚本」导入，请勿填入节点订阅。

```text
https://raw.githubusercontent.com/WALLE1021/FlClash-Config/refs/heads/main/Nico-Flow-Full.js
```

[首次使用，从第一步开始](docs/tutorial.md) · [已验证订阅，继续第四步](docs/tutorial.md#add-script)

<details>
<summary><strong>📚 常见术语解释</strong></summary>

- **节点**：一个可连接的代理服务器入口，包含服务器、端口与凭据等信息。
- **订阅**：服务商提供的配置地址或文件，客户端从中加载节点列表。
- **策略组**：一组可选出口的集合，规则命中后由策略组当前选中的成员决定实际出口。
- **规则集**：一组域名或 IP 规则的集合，远程规则集由客户端按间隔下载更新。
- **DIRECT**：直连，不经过代理节点。
- **REJECT**：拒绝连接。空策略组使用 REJECT 时，命中该组的流量会被拒绝，而不是自动改走直连。
- **Smart**：内核提供的智能选择类型，具体选择机制由内核实现决定，不同内核版本可能有差异。
- **URL-Test**：自动测速选择类型，周期性测试延迟并选择较快的节点；容差（tolerance）等参数会影响切换时机，不保证始终使用绝对最低延迟的节点。
- **Fallback**：故障转移类型，按成员顺序使用，当前成员不可用时切换到下一个。它与业务 Select 策略组不同：Select 由用户手动选定成员，不会自动按顺序切换。
- **Proxy Provider**：动态节点来源（proxy-providers），节点由客户端运行时加载，脚本生成时看不到其内部节点。
- **Rule Provider**：远程或其他形式的规则数据来源（rule-providers），NicoFlow 的远程规则集即以此形式生成。
- **DNS**：域名解析系统，决定域名如何解析为 IP；脚本会配置国内外分流解析。

</details>

[↑ 返回顶部](#nicoflow) · [返回目录](#toc)

---


---

<a id="multi-subscription"></a>

## 🔀 多机场订阅（进阶）

同一脚本可以分别绑定到多个订阅：每个订阅同一时间只需要绑定一个 NicoFlow 版本，无需同时添加三个版本。多个机场订阅可各自绑定同一版本，或按需求分别选择 Lite / Standard / Full；绑定后需对每个订阅分别应用配置，并按[如何确认已经生效](#verify)逐个验证。详细绑定步骤见[使用教程](docs/tutorial.md)。


---

<a id="verify"></a>

## ✅ 如何确认已经生效

### 🔍 快速识别所用版本

先看代理页是否出现对应版本的标志性策略组：

| 版本 | 标志性策略组 |
|---|---|
| 🟢 Lite | 默认代理、手动选择、自动选择 |
| 🔵 Standard | AI服务、社交媒体、流媒体、系统服务 |
| 🟣 Full | ChatGPT、Claude、Threads、Netflix、故障转移 |

这些策略组只用于快速识别版本，不能单独证明全部规则已经生效；完整清单见[技术文档](docs/technical.md#technical)各版本折叠模块。客户端可能额外展示内置策略、隐藏部分策略或采用不同布局，界面可见组数与脚本生成组数不完全等同。

### ✅ 按五个层次确认

验证分为五个层次，前一层正常不代表后一层必然正常：

1. **脚本绑定**：当前选中的订阅正确，扩展脚本行显示 NicoFlow 脚本名；
2. **配置生成**：卡片菜单 `更多` → `运行时配置` 中，`proxy-groups`、`rules`、`rule-providers` 已按所选版本生成；
3. **内核加载**：代理页面存在对应版本的策略组，日志无持续的配置或规则集错误；
4. **资源与节点可用性**：「手动选择」中存在有效节点，规则集状态无持续下载或解析错误；
5. **实际业务分流**：访问代表性目标，在请求记录中查看命中规则、策略链路与实际出口。

运行时配置预览只能检查脚本生成的内容，不能单独证明运行中的内核已经成功加载对应配置，需要结合代理页面、日志、规则集加载状态与请求记录判断。

规则集的来源与管理方式分为四类：客户端独立保存的规则集资源、订阅原有的规则集、脚本动态生成的 `rule-providers`、内核运行中的外部规则集。

NicoFlow 动态生成的远程规则集由内核根据配置加载和更新，与客户端独立添加的规则集资源采用不同的管理方式。部分客户端版本可能无法在资源管理页面直接查看或手动同步这些规则集。

判断是否正常应结合运行时配置、日志及实际请求记录。如果客户端提供运行中规则集的管理入口，可以进一步检查其状态；如果对应资源确实出现在管理页面中，并且该入口支持操作，可以尝试手动同步。

请求记录在导航项「请求」中（旧版叫「连接」）。移动端可先在「工具」页查找，部分状态或布局下也可能直接出现在主导航栏。日志在导航项「日志」；若找不到，先到 `工具` → `常规` 打开「日志捕获」。

### 🎯 代表性目标的预期结果

下表假设脚本生成时已从静态节点名称识别出首选地区，客户端没有沿用其他选择，且相关规则集正常加载。请访问具体域名，在「请求」中核对命中规则、策略链路和实际出口。

**仅使用动态节点源时**，Full 的 Threads、instagram 和 Google 组初始选中「默认代理」。看到这个结果时，先检查节点来源和实际请求。Netflix 等地区受限业务另有选择规则，详见[Full 默认地区说明](docs/technical.md#full-defaults)。

| 访问目标 | 预期结果 |
|---|---|
| `chatgpt.com`<br>`claude.ai` | **通用**　AI服务 → ⭐ AI专线<br>**精简**　默认代理<br>**完整**　各自应用组 → ⭐ AI专线 |
| `threads.net`<br>`instagram.com` | **通用**　社交媒体<br>**精简**　默认代理<br>**完整**　Threads、instagram 组，默认香港 |
| `youtube.com`<br>`netflix.com` | **通用**　流媒体<br>**精简**　默认代理<br>**完整**　Youtube 组默认香港，Netflix 组默认新加坡（依赖规则集） |
| `google.com` | **通用**　Google服务（依赖规则集）<br>**精简**　默认代理<br>**完整**　Google 组，默认香港（依赖规则集） |
| 百度 / 淘宝等国内站 | 三版均为直连* |
| 局域网设备 | 三版均为直连* |

\* 国内网站及局域网设备在命中对应直连规则时使用 DIRECT。实际结果受到规则优先级、规则集覆盖及运行状态影响，TUN 入站目标端口 853 等提前拒绝规则除外。

完整对照见[分流说明](docs/guide.md#routing)。

[↑ 返回顶部](#nicoflow) · [返回目录](#toc)

---


---

## 📚 更多文档

- [📖 使用教程](docs/tutorial.md)
- [🎛️ 常用操作、分流说明、更新切换与恢复](docs/guide.md)
- [🛠️ 常见问题与故障排查](docs/faq.md)
- [🔒 兼容性与隐私](docs/compatibility.md)
- [⚙️ 技术文档](docs/technical.md)（含图标与规则集网址清单）
- [📝 更新记录与来源致谢](docs/changelog.md)

[↑ 返回顶部](#nicoflow) · [返回目录](#toc)
