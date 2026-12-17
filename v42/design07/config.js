// 07 实时服务地址（仅地址；密钥只在服务端读取，永远不写入前端或仓库）
// 正式部署时把线上函数 HTTPS 地址填在 DESIGN07_API；本地预览自动使用 8787 开发服务。
window.DESIGN07_API = (location.hostname === '127.0.0.1' || location.hostname === 'localhost')
  ? 'http://127.0.0.1:8787'
  : '';
