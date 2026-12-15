# V42 / 10 决策风洞 · V1

## 当前功能
- 浏览器本地 Monte Carlo：10,000 次可复现三角分布采样，P10/P50/P90，达标比例，直方图，单变量端点敏感性；参数可编辑、导出 JSON。
- 本地模型 JSON 导入不发送文件。示例为完全虚构的通用产品模型。
- 云端服务：经授权上传文本型 PDF、DOCX、XLSX、HTML、TXT、MD、CSV、JSON（5 MB）；提取文字，调用方舟返回有界多项式模型，Python 执行实际运算并返回结果。扫描 PDF/图片 OCR 尚未支持。
- 不自动估计 SEM、PLS 或因果效应，不将假设模拟称为实证。独立三角分布和单因素敏感性是 V1 边界；真实数据统计估计为下一阶段。

## veFaaS 部署（需要云账户操作者）
使用本目录 Dockerfile 构建镜像并部署 Web 容器（HTTP 8000，HTTPS 入口，超时至少 150 秒）。安装 requirements.txt。设置环境变量：
- ARK_API_KEY：服务端方舟密钥
- ARK_MODEL：账户中实际可用的支持 JSON 输出模型或推理接入点
- TUNNEL_TOKEN：随机生成的独立访问令牌，不能复用 API Key
- ALLOWED_ORIGINS：https://zhanglingshare.github.io （按实际站点修改）
- PORT：8000（或平台规定端口）
启用云端访问控制、限流、日志脱敏、模型调用预算及适用的数据安全政策。此服务默认无原文持久化；云平台与模型的日志/保留策略必须另外核实。商密仅可走单独授权私有部署，禁止公共仓库保存。不要把密钥填入网页、代码或 GitHub。

GET /health 返回配置状态；POST /analyze 接收 JSON name/base64/classification=authorized-cloud，Bearer TUNNEL_TOKEN；POST /simulate 接收 model/n/seed，返回实际计算。前端填写 HTTPS 服务地址和访问令牌。前端默认未绑定部署地址。
验证时使用非敏感样例；检查 /health 后真实上传、复算、核对结果与本地同模型同种子结果。模型调用需真实有效的账号和配置，目前没有完成云端部署及联网端到端验收。
