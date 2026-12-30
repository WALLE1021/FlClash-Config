<a id="changelog"></a>

## 📝 更新记录

Full、Standard、Lite 是产品版本差异；v1.2.6、v2.0.1、v2.0.4、v2.0.5、v2.0.6 是技术迭代历史。

**当前版本：Full v2.0.6（2026-12-30 · 共享域名分流与 DNS 防泄露优化；Standard / Lite 仍为 v2.0.5）**

- 优化 Cloudflare 验证请求分流；修复 Stripe 支付域名被错误分配至 AI 策略组；
- 优化抖音、今日头条、剪映、豆包等国内应用共享域名分流；
- 强化 DNS 防泄露，优化国内外加密 DNS 分流及代理故障处理；
- 加强 DNS、策略组及规则引用完整性校验；
- Full 保留 28 个可见策略组、6 个动态隐藏子组、27 个远程规则集，内置规则更新至 74 条。
- Developed-by: ChatGPT (OpenAI Codex, GPT-6)
- Delivered-by: Muse

**v2.0.5（2026-12-29 · 稳定性修复与工程质量改进）**

- **动态 Provider 引用与循环检测**：统一校验 `proxy-providers.*.proxy`、`proxy-providers.*.override.dialer-proxy`、`rule-providers.*.proxy` 与 `proxies[].dialer-proxy`；区分被移除的旧策略组与未知目标，并新增确定性下载依赖循环检测（存在 `DIRECT` 或独立出口时不误报）；
- **统一三版运行时引用校验**：Standard、Full 补齐并统一 `portableValidate`，完整校验重名、内置保留名冲突、自引用、循环、`default-selected`、`empty-fallback`、`use`、`RULE-SET`、规则目标（含 `AND`/`OR`/`NOT`/`MATCH`/`no-resolve`）及 DNS `nameserver-policy` 引用；校验失败不修改原始 `config`；
- **AI 专线与地区识别同源化**：统一地区关键词数据源 `PORTABLE_REGION_DEFS`，AI 专线动态歧义排除覆盖城市、机场代码、运营商及单字符分隔组合（含数字分隔如 `US1JP`、`LAX-TYO`、`软银-美国`、`SG-SEA`），同时保留严格英文边界；
- **台湾识别与边界修复**：补充 `taipei`、`臺灣`，修复 `台北南港` / `臺北南港` / `高雄小港` 因单字「港」触发的港台双命中（保留 `港` 与 `SEA` 识别）；
- **公告节点排除精细化**：`reset`、`expir`、`traffic`、`remaining`、`website` 补齐严格英文边界；`telegram`/`tg` 与 `GB`/`TB` 结合通知/配额语境判断，避免误删 `Telegram专线`、`Preset US`、`US 1Gbps`、`香港 10GB 专线` 等真实节点；
- **内置保留名与空字段处理**：三版统一抽出 `PORTABLE_BUILTIN`，节点与内置保留名冲突提前报错；空 `dialer-proxy` / Provider `proxy` 仅在校验通过后的浅拷贝上移除；
- **纯动态 Provider 输出一致性**：无静态成员但有 `use` 时，`select` 策略组省略空 `proxies: []` 与无效 `default-selected`；
- **自动化测试与资源检查**：新增 `tests/regression.js`、`tests/check-resources.js` 与两套 GitHub Actions 工作流；清理失效注释引用。

<details>
<summary><strong>📝 历史版本对照（v1.2.6 → v2.0.5）</strong></summary>

| 项目 | v1.2.6 | v2.0.4（Full 基准） | v2.0.5（Full / Standard / Lite） |
|---|---|---|---|
| 策略组 | 36 组全选项 | 36 组精简选项 | 36 / 15 / 3 组（不变） |
| 内置规则 | 52 条 | 65 条 | 65 / 67 / 73 条（不变） |
| 地区识别 | 环视正则 | Rust regex 兼容边界 | 同源词库 + 台湾/南港/AI 动态歧义修复 |
| 公告排除 | 宽泛匹配 | 宽泛匹配 | 边界 + 语境精准过滤 |
| 运行时校验 | 基础 | 仅静态重名与循环 | 三版统一 16 项校验 + Provider 依赖循环检测 |
| 自动化测试 | 无 | 手工脚本 | `tests/regression.js` + `check-resources.js` + CI |

</details>

[↑ 返回顶部](../README.md#nicoflow) · [返回目录](../README.md#toc)

---

<a id="credits"></a>

## 🙏 来源与致谢

以下为实际引用来源，不代表这些项目对 NicoFlow 的授权、背书或合作。

**客户端与内核**

- [FlClash](https://github.com/concord-net/FlClash) — 客户端项目
- [Mihomo](https://github.com/MetaCubeX/mihomo) — 代理内核与配置机制参考

**配置参考**

- [clash-verge-script](https://github.com/xiaolin-007/clash-verge-script) — DNS 架构参考

**规则数据**

- [MetaCubeX/meta-rules-dat](https://github.com/MetaCubeX/meta-rules-dat) — SocialWorld、ChinaLite、SteamCN、Google Play 等规则集
- [SynlenceLab/SynlenceRule](https://github.com/SynlenceLab/SynlenceRule) — 多数业务规则集
- [Amnesiash/ladder_rules_script](https://github.com/Amnesiash/ladder_rules_script) — Lan 规则集
- [VPSDance/ai-proxy-rules](https://github.com/VPSDance/ai-proxy-rules) — OpenAI、Gemini 规则集
- [bgpeer/rules](https://github.com/bgpeer/rules) — Claude 规则集
- [hbs1313/surgerule](https://github.com/hbs1313/surgerule) — Muse 规则集
- [heimian0722-hash/clashrule](https://github.com/heimian0722-hash/clashrule) — AI 综合规则集
- [Valiumlove/MultiClientProxyCore](https://github.com/Valiumlove/MultiClientProxyCore) — Disney 规则集
- [LM-Firefly/Rules](https://github.com/LM-Firefly/Rules) — GlobalMedia 规则集

**图标资源**

- [Qure](https://github.com/Koolson/Qure)
- [Qure Style SVG](https://github.com/aaANDkk/Qure_Style_SVG)
- [VqssLs](https://github.com/Zerolost/VqssLs) — Standard 社交媒体图标

感谢以上项目的维护者。规则集与图标的可用性与内容由各维护方负责。

[↑ 返回顶部](../README.md#nicoflow) · [返回目录](../README.md#toc)

<!-- 文档拆分由 Muse 完成，Nico 验收批准提交。 -->
