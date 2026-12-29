# Warlog — Agent Guidelines

## 1. Project Overview

Warlog is a Cloudflare Workers game companion app (heroes, skills, battle simulation).
Source: `src/` (TypeScript). Tests: `tests/` (Node test runner + Vitest + Chrome smoke).
Data: `src/data/` (JSON hero/skill tables). Docs: `docs/`.

## 2. Conventions

- Language: TypeScript, English comments and docs.
- Tests: `node --test` for unit, `vitest` for integration, `tests/sim41-browser.smoke.mjs` for Chrome smoke gate.
- Git: feature branches off `main`, single-commit PRs preferred.
- Worker dispatch: Atlas (Orca manager) picks agent/model per routing policy.

## 3. Key Constraints

- Low-star base skills MUST be derived from source table parameters + 5-star donor extrapolation.
- EW (equipment) low-star variants stay inactive — do not implement.
- Chrome smoke gate is environment-sensitive: check `uptime` load before blaming code failures.
- Source data files (`src/data/*.json`) can be large — never read whole file; use `jq` projection or `rg -n` slicing.

## 4. Anti-Patterns & Guardrails

<!-- ≤15 rules. Overflow → docs/harness/lessons.md -->

1. **[拆棒]** 单会话 ≤25 步或 ≤80k tokens（取先到）必须写 ≤1.5k 交接卡收口；子任务仅回传 ≤15 行结构化结论卡。
2. **[大文件禁裸读]** >250 行文件禁止全量 read_file；必须 `rg -n` 定位或 `jq` 投影后 ≤120 行窗口切片读取。
3. **[批处理]** 无依赖只读探查合并为单条聚合 shell 命令（≤50 行 stdout），完整日志落盘 `/tmp`。
4. **[缓存保护]** 热执行轮次内禁止动态切换工具集/MCP 或注入浮动时间戳，保持系统提示前缀静态以维持 >70% 缓存命中。
5. **[模型分层]** 确定性任务（文件 I/O、git、门禁脚本）使用 Tier 1 轻量模型；推理模型仅用于代码实现、架构分析和独立审查。
6. **[门禁聚合]** 提交前硬门禁（lint + type + test + build）合并为单条 `&&` 链命令，stdout 仅输出 pass/fail 汇总表。
7. **[日志不倾倒]** 禁止向上下文倾倒完整日志/构建输出；必须 `tail -n 30` 或 `rg` 过滤关键行。
8. **[JSON 不裸读]** JSON 数据文件先用 `jq 'keys|length'` 获取结构概览，再按字段投影提取，禁止通读全文。
9. **[跨阶段不累积]** 数据收集、分析、实现、验证、提交各阶段拆为独立 Worker 或子代理，不跨阶段累积上下文。
10. **[结论卡格式]** Worker 完成时输出结构化结论卡：`Task ID / Status / Changed files / Tests / Result / Risks`，≤15 行。
11. **[不重复探查]** 已读取的文件内容在同一会话内不再重复读取；需要刷新时先确认文件已变更（`stat -f %m`）。
12. **[>200k 硬水位]** 单节点上下文突破 200k tokens 必须立即收口，禁止继续跨阶段长跑。
