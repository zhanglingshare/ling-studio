---
name: project-qa
description: 对有变化的项目执行风险导向的构建、测试、页面和部署检查。默认只运行安全、可审计的检查。
---

# Project QA · 质量检查员

## 目标
把“代码有变化”与“变化是否通过验证”严格分开。

## 输入
- 标准事件和受影响文件
- 仓库声明的测试/构建命令（仅作为候选，不自动信任）
- GitHub Actions 状态、公开部署 URL、截图

## 执行步骤
1. 识别语言、框架和项目类型。
2. 先读取仓库工作流和脚本，审查命令副作用。
3. 优先使用 GitHub Actions 已有结果；需要新运行时，仅在允许的隔离环境执行白名单测试。
4. 对前端项目检查页面 HTTP 状态、控制台错误、资源加载和关键页面截图。
5. 对变更文件选择针对性测试；没有测试时明确标记“无自动测试证据”。
6. 对比变更前后截图/测试结果，区分已复现问题与模型怀疑。
7. 生成可复查的 QA 报告。

## 输出
- build_status：passed | failed | not_run
- tests：命令、结果、日志链接
- page_status：HTTP 状态、检查时间、URL
- visual_findings：截图证据和缺陷定位
- regressions：confirmed | suspected | none_observed
- unverified：尚未覆盖的范围
- evidence、checked_at

## 安全
- 不执行不可信仓库的任意脚本。
- 不访问生产数据库、内网设备或真实 PLC。
- 不自动部署、合并、发布或修改业务仓库。
- HTTP 200 不等于功能合格；截图无明显错误也不等于交互通过。
