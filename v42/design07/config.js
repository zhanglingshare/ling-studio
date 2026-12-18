// 07 实时服务地址（仅地址；密钥只在服务端读取，永远不写入前端或仓库）
// 线上为独立 veFaaS + APIG 服务；本地预览自动使用 8787 开发服务。
(function () {
  var localApi = 'http://127.0.0.1:8787';
  var productionApi = 'https://submvbje5gbsmunmfopf1.apigateway-cn-beijing.volceapi.com';
  window.DESIGN07_API = (location.hostname === '127.0.0.1' || location.hostname === 'localhost')
    ? localApi
    : productionApi;
})();
