#!/usr/bin/env node
/**
 * 知时 · 管理后台构建器（定向推送）
 * ================================================
 * 产出 `知时_管理后台.html`：在 web/admin-console.html 基础上注入
 * WorkBuddy 云 SDK（内联）+ 公开配置（endpoint/publishableKey），
 * 部署到应用保留域名后即可发布定向推送并看送达统计。
 *
 * 与 build_online.js 同一模式：
 *   ① 内联 SDK 全局包，评审/管理现场 CDN 不可达也能加载；
 *   ② 只注入公开配置（publishableKey 官方允许在前端，真正权限由
 *     服务端 Origin 校验约束）；
 *   ③ 管理员口令绝不进本文件、不进仓库 —— 只在发布时随 RPC 请求
 *     发往服务端的 zs_admin_push_publish 函数比对。
 *
 * 用法：node tools/build_admin_console.js
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'web', 'admin-console.html');
const OUT = path.join(ROOT, '知时_管理后台.html');
const CLOUD_CFG = path.join(ROOT, 'config', 'cloud.service.json');
const SDK_JS = path.join(ROOT, 'node_modules', '@tencent-ai', 'workbuddy-cloud-sdk', 'lib', 'index.global.js');

function main() {
  [SRC, CLOUD_CFG, SDK_JS].forEach(function (p) {
    if (!fs.existsSync(p)) { console.error('缺少文件：' + p); process.exit(1); }
  });
  let cfg;
  try { cfg = JSON.parse(fs.readFileSync(CLOUD_CFG, 'utf8').trim()); }
  catch (e) { console.error('云配置解析失败：' + e.message); process.exit(1); }
  if (!cfg.endpoint || !cfg.publishableKey) {
    console.error('云配置缺 endpoint / publishableKey'); process.exit(1);
  }
  const publicCfg = {
    endpoint: cfg.endpoint,
    oauthRelayBaseUrl: cfg.oauthRelayBaseUrl || '',
    publishableKey: cfg.publishableKey
  };
  const sdkJs = fs.readFileSync(SDK_JS, 'utf8');
  if (/<\/script/i.test(sdkJs)) { console.error('SDK 含 </script，不能直接内联'); process.exit(1); }
  const page = fs.readFileSync(SRC, 'utf8');

  /* 替换 CDN 外链为内联 SDK，并注入云配置 */
  const cdnTag = /<script src="https:\/\/cdn\.jsdelivr\.net[^"]*workbuddy-cloud-sdk[^"]*"><\/script>/;
  if (!cdnTag.test(page)) { console.error('未找到 SDK CDN 标签（web/admin-console.html 可能被改过）'); process.exit(1); }

  const out = page.replace(cdnTag,
    '<script>' + sdkJs + '</script>\n' +
    '<script>window.ZS_ADMIN_CLOUD_CONFIG=' + JSON.stringify(publicCfg) + ';</script>');

  fs.writeFileSync(OUT, out, 'utf8');
  const kb = (Buffer.byteLength(out, 'utf8') / 1024).toFixed(1);
  console.log('[OK] 已生成 知时_管理后台.html → ' + OUT + '（' + kb + ' KB）');
  console.log('     部署到应用保留域名后使用；管理员口令只由管理员持有，不进任何文件。');
}
main();
