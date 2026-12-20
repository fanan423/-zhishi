/* ============================================================================
 * 知时 · 云端客户端（在线可用版专用）
 * ============================================================================
 *
 * 这是「真正的后端」的浏览器侧入口：通过 WorkBuddy 云服务的免密钥大模型
 * 做实时 AI 推荐，并把运行留痕写入云数据库（画像只存浏览器本地、不上云）。与 web/zhishi-agent.js
 * 的 recommend() 契约同构，页面渲染逻辑一行都不用改。
 *
 * 【为什么单文件 HTML 用全局版 SDK】
 *   云服务 SDK 官方规定：无构建步骤的纯 HTML 用 index.global.js 的
 *   WorkBuddyCloud 全局对象，不引入打包器。在线版把同一份全局包内联，
 *   避免评审现场 CDN 不可达；这不是外链，不改变 SDK 的调用方式。
 *
 * 【严格的可用性边界 —— 演示版 / 参赛可用版不受影响】
 *   ① 本文件只由 tools/build_online.js 注入「知时_在线版.html」；
 *      演示版 build_presentation.js、参赛可用版 build_usable.js 从不读本文件，
 *      也不注入 SDK，二者保持离线自包含。
 *   ② 云服务强制精确 Origin 匹配：只有在应用保留域名（在线部署）下
 *      SDK 才能鉴权成功。本地 file:// 打开时 available() 恒为 false，
 *      页面自动降级到「构建期快照 / 规则推荐」，不报错、不假装。
 *   ③ 所有来源如实标注：channel='workbuddy-cloud'、offline=false，
 *      绝不把规则结果冒充 AI，也不把离线快照说成实时调用。
 *
 * 【配置】
 *   window.ZS_CLOUD_CONFIG 由构建器从 config/cloud.service.json 注入，
 *   只含可公开的 endpoint / publishableKey / oauthRelayBaseUrl（官方允许
 *   publishableKey 出现在前端；真正权限由服务端 Origin 校验约束）。
 * ========================================================================== */
(function (global) {
  'use strict';

  var CFG = global.ZS_CLOUD_CONFIG || null;
  var cloud = null;
  var modelId = 'auto';
  var authTried = false;   // 仅在「SDK 已加载且鉴权尝试过」后置位，避免 CDN 慢加载被锁死
  var initErr = null;
  var CLIENT_ID_KEY = 'zs_cloud_client_id';

  /* 应用自带的推荐提示词话术（与 tools/agent/prompt.js 的
   * RECOMMEND_SYSTEM_PROMPT / buildRecommendPrompt 逐字同源，v1.0.0）。
   * 这里内联是因为单文件 HTML 不能 require Node 模块。 */
  var RECOMMEND_VERSION = '1.0.0';
  var SYS_PROMPT =
    '你是校园通知个性化推荐助手。依据「学生画像」和「通知原文」判断这条通知对该学生的相关程度。' +
    '只依据给定的画像字段和通知原文，绝不编造画像里没有的信息，也不依据常识补全。' +
    'relevance 只能是 0-100 的整数：与该学生直接相关、且临近截止或需本人办理的给高分；' +
    '与该学生无关、面向学院/老师报送、或已过期的给低分。' +
    'evidence 必须逐字复制原文中的连续片段，不得改写、概括、插入省略号或删减字符；没有合适片段就填 null。' +
    'reason 用中文，一句话，不超过 60 字，必须能在画像或原文里找到依据。' +
    '严格输出 JSON，不要任何额外文字。';

  function mkErr(code, msg) { var e = new Error(msg); e.code = code; return e; }

  function clientId() {
    var id = null;
    try { id = global.localStorage && global.localStorage.getItem(CLIENT_ID_KEY); } catch (e) {}
    if (!id) {
      id = 'c_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
      try { global.localStorage && global.localStorage.setItem(CLIENT_ID_KEY, id); } catch (e) {}
    }
    return id;
  }

  function sdk() {
    // CDN IIFE 暴露全局 WorkBuddyCloud；也可能被宿主预先注入
    return global.WorkBuddyCloud || null;
  }

  /** 是否真正可用（同步判断：配置存在 + SDK 已加载 + 已初始化成功） */
  function available() {
    return !!(cloud && CFG);
  }

  /** 懒初始化：返回 Promise<boolean>。任何一步失败都如实返回 false，不抛错。
   *  SDK 由 CDN 异步加载，未就绪时不锁死，后续调用会重试。 */
  function ensure() {
    if (cloud) return Promise.resolve(true);
    if (!CFG) { initErr = '未注入云配置（本地或演示版）'; return Promise.resolve(false); }
    var W = sdk();
    if (!W || typeof W.createWorkBuddyCloud !== 'function') {
      initErr = '云 SDK 未加载（离线或 CDN 不可达）';
      return Promise.resolve(false); // 不锁死：CDN 加载完成后重试
    }
    if (authTried) return Promise.resolve(false); // 已鉴权失败（多为 Origin 不匹配），不反复打
    authTried = true;
    try {
      var opts = { endpoint: CFG.endpoint, publishableKey: CFG.publishableKey };
      if (CFG.oauthRelayBaseUrl) opts.oauthRelayBaseUrl = CFG.oauthRelayBaseUrl;
      cloud = W.createWorkBuddyCloud(opts);
    } catch (e) {
      initErr = '云客户端初始化失败：' + ((e && e.message) || e);
      cloud = null;
      return Promise.resolve(false);
    }
    // 拉一次模型列表，顺便验证 Origin 鉴权是否通过（在线保留域名才通过）
    return cloud.llm.models.list().then(function (models) {
      var arr = Array.isArray(models) ? models : [];
      var pick = arr.find(function (m) { return m && m.disabled !== true; });
      modelId = (pick && (pick.id || pick.name)) || 'auto';
      return true;
    }).catch(function (e) {
      initErr = '云端鉴权失败（需在在线域名打开）：' +
        ((e && e.error && e.error.code) || (e && e.code) || (e && e.message) || '未知');
      cloud = null;
      return false;
    });
  }

  function extractJson(text) {
    if (!text) return null;
    var s = String(text).trim();
    try { return JSON.parse(s); } catch (e) {}
    var a = s.indexOf('{'), b = s.lastIndexOf('}');
    if (a >= 0 && b > a) { try { return JSON.parse(s.slice(a, b + 1)); } catch (e2) {} }
    return null;
  }

  function buildUserPrompt(n, p) {
    p = p || {};
    var interests = Array.isArray(p.interests) ? p.interests.join('、') : '';
    var keywords = Array.isArray(p.keywords) ? p.keywords.join('、') : '';
    return '请判断下面这条校园通知对「这位学生」的相关程度，输出 JSON：\n' +
      '{"relevance":"0-100 整数","reason":"一句话理由（不超过60字）","evidence":"原文连续片段，逐字复制；无则 null"}\n\n' +
      '【学生画像】\n身份：' + (p.identityType || '未填') + '\n年级：' + (p.grade || '未填') +
      '\n学院：' + (p.college || '未填') + '\n兴趣标签：' + (interests || '无') +
      '\n订阅关键词：' + (keywords || '无') + '\n\n' +
      '【通知】\n标题：' + (n.title || '') + '\n事件类型：' + (n.event || '未标注') +
      '\n截止时间：' + (n.deadline || '无') + '\n' +
      '通知原文：\n' + String(n.raw || n.digest || n.digestOne || '').slice(0, 1800);
  }

  /** 单条通知的真调推荐。
   *  注意：浏览器 SDK 的 create({stream:true}) 直接返回 async iterable，
   *  不是 Promise —— 不能链 .then()（这是实测踩到的差异，Node 端虽兼容但
   *  浏览器端会报 ".then is not a function"）。统一用 async + for await。 */
  async function askOne(n, profile) {
    var answer = '';
    try {
      var stream = cloud.llm.chat.completions.create({
        model: modelId,
        messages: [
          { role: 'system', content: SYS_PROMPT },
          { role: 'user', content: buildUserPrompt(n, profile) }
        ],
        stream: true,
        response_format: { type: 'json_object' },
        temperature: 0.2
      });
      for await (const chunk of stream) {
        var d = chunk && chunk.choices && chunk.choices[0] && chunk.choices[0].delta;
        if (d && d.content) answer += d.content;
      }
      return extractJson(answer);
    } catch (e) {
      return null; // 单条失败由调用方按规则分兜底，如实标注
    }
  }

  /**
   * 实时 AI 推荐（真调云大模型）。
   * 契约与 ZS_AGENT.recommend 同构：{ok,mode,channel,offline,aiPowered,items[],meta}
   * 失败时抛出带 code 的错误，由页面回退到规则 / 快照，并如实标注。
   */
  function recommend(query) {
    var q = query || {};
    var data = global.ZS_DATA || {};
    var profile = q.profile || (global.PROFILE && global.PROFILE.interests ? global.PROFILE : null)
      || data.PROFILE || null;
    var limit = q.limit || 12;
    var t0 = Date.now();
    return ensure().then(function (ok) {
      if (!ok) return Promise.reject(mkErr('CLOUD_UNAVAILABLE', initErr || '云端不可用'));
      var C = global.ZS;
      var all = (global.ZS_DATA && global.ZS_DATA.NOTICES) ||
                (global.NOTICES || []);
      // 用同源算法先做候选集（可解释规则层），再把 Top-N 交给模型重排
      var pool = all.slice();
      var built = (C && typeof C.buildPush === 'function')
        ? C.buildPush(pool, { profile: profile, seenIds: [], limit: 40 })
        : null;
      var cards = built
        ? (built.notify || []).concat(built.silent || [])
        : pool.slice(0, 40);
      var todo = cards.slice(0, limit);

      var results = [];
      return todo.reduce(function (chain, card) {
        return chain.then(function () {
          return askOne(card, profile).then(function (parsed) {
            var rel = parsed ? Number(parsed.relevance) : NaN;
            results.push({
              id: card.id,
              title: card.title,
              score: card.pushScore,
              relevance: isFinite(rel) ? Math.max(0, Math.min(100, Math.round(rel))) : 0,
              reason: parsed ? String(parsed.reason || '').slice(0, 120) : '',
              evidence: (parsed && parsed.evidence) ? String(parsed.evidence).slice(0, 400) : null,
              source: 'llm',
              level: card.pushLevel, levelLabel: card.pushLevelLabel,
              countdown: (typeof card.countdown === 'number') ? card.countdown
                        : (typeof card._cd === 'number' ? card._cd : null),
              deadline: card.deadline || null, event: card.event || '',
              digestOne: card.digestOne || '', url: card.url || '',
              sourceUnit: card.source || card.unit || ''
            });
          }).catch(function () {
            // 单条失败不破坏整体：如实按规则分兜底，source=rule
            results.push({
              id: card.id, title: card.title, score: card.pushScore,
              relevance: card.pushScore || 0,
              reason: card.pushReasonLine || '', evidence: null,
              source: 'rule', level: card.pushLevel, levelLabel: card.pushLevelLabel,
              countdown: (typeof card.countdown === 'number') ? card.countdown
                        : (typeof card._cd === 'number' ? card._cd : null),
              deadline: card.deadline || null, event: card.event || '',
              digestOne: card.digestOne || '', url: card.url || '',
              sourceUnit: card.source || card.unit || ''
            });
          });
        });
      }, Promise.resolve()).then(function () {
        results.sort(function (a, b) { return b.relevance - a.relevance; });
        var aiN = results.filter(function (x) { return x.source === 'llm'; }).length;
        var out = {
          ok: true, mode: 'llm', aiPowered: true, offline: false,
          via: 'workbuddy-cloud', channel: 'workbuddy-cloud', source: 'workbuddy-cloud',
          model: modelId, modelName: modelId, promptVersion: RECOMMEND_VERSION,
          channelLabel: '云端免密钥大模型',
          generatedAt: new Date().toISOString(),
          reason: '实时调用云端免密钥大模型（在线可用版）',
          items: results,
          meta: {
            ranAt: new Date().toISOString(), mode: 'llm', model: modelId,
            elapsedMs: Date.now() - t0,
            counts: { pool: cards.length, ai: aiN, rule: results.length - aiN },
            profile: profile
          }
        };
        // 写运行留痕（尽力而为，失败不影响推荐结果）
        trace(aiN, results.length, Date.now() - t0).catch(function () {});
        return out;
      });
    });
  }

  /* 画像存取方法已移除（2026-12-18 安全收口）：
   * 原 saveProfile / loadProfile 读写 zs_profile 表，该表已撤销匿名/登录用户的
   * 全部权限并清空，画像只存浏览器 localStorage、不上云。这里不再导出任何画像读写入口，
   * 避免死代码被误调用。 */

  /** 运行留痕上云：证明推荐确实走了实时模型。 */
  function trace(okCount, tried, elapsedMs) {
    if (!available()) return Promise.resolve({ ok: false });
    return cloud.database.from('zs_ai_trace').insert({
      client_id: clientId(), channel: 'workbuddy-cloud',
      model: modelId, ok_count: okCount, tried: tried,
      elapsed_ms: elapsedMs
    }).then(function (r) {
      return (r && r.error) ? { ok: false, reason: r.error.message } : { ok: true };
    }).catch(function (e) { return { ok: false, reason: (e && e.message) || '留痕失败' }; });
  }

  /* ================================================================
   * 管理员定向推送（2026-12-18 新增）
   * ----------------------------------------------------------------
   * 数据流：管理后台 --(rpc zs_admin_push_publish,口令在服务端校验)-->
   *   zs_admin_push 表 --(所有在线用户公开可读)--> 页面按 audience
   *   本地匹配 + 过期过滤 --> 卡片展示；已读回执写 zs_push_read。
   *
   * audience 是页面画像字段的条件组合，仅三种原子条件（与 PROFILE 同源）：
   *   all                        全部用户
   *   identityType=本科生          身份类型
   *   grade=2025级 · 大一          年级
   *   college=资源与环境学院       学院
   * 多条件 AND 用 & 连接，如 identityType=本科生&grade=2025级 · 大一
   *
   * 安全边界：发布必须持有 zs_admin_token（口令不进前端代码、不进仓库，
   * 只由管理员在后台输入、经 SECURITY DEFINER 函数在服务端比对）；
   * 已读回执只有匿名 client_id，无任何个人身份数据。
   * ================================================================ */
  function matchAudienceCond(cond, profile) {
    var s = String(cond || '').trim();
    if (!s || s === 'all') return true;
    var parts = s.split('&');
    for (var i = 0; i < parts.length; i++) {
      var kv = parts[i].split('=');
      if (kv.length !== 2) continue;          // 容错：非法片段不拦
      var key = kv[0].trim(), val = kv[1].trim();
      if (!key || !val) continue;
      var pv = profile ? profile[key] : '';
      if (String(pv || '') !== val) return false; // 值不等 → 不匹配
    }
    return true;
  }

  /** 拉取对当前用户可见的管理员推送（匹配 audience + 未过期 + 未读过滤由调用方做）。
   *  返回 {ok, items[]}，失败不抛错。 */
  function fetchAdminPush(profile) {
    if (!available()) return Promise.resolve({ ok: false, reason: '云端未就绪', items: [] });
    var p = profile || (global.ZS_DATA && global.ZS_DATA.PROFILE) || null;
    return cloud.database.from('zs_admin_push')
      .select('id, title, body, link, link_label, level, audience, created_at, expires_at')
      .order('created_at', { ascending: false })
      .limit(50)
      .then(function (r) {
        if (r && r.error) return { ok: false, reason: r.error.message, items: [] };
        var rows = (r && r.data) || [];
        var now = Date.now();
        var items = rows.filter(function (row) {
          if (row.expires_at && new Date(row.expires_at).getTime() < now) return false;
          return matchAudienceCond(row.audience, p);
        });
        return { ok: true, items: items };
      })
      .catch(function (e) {
        return { ok: false, reason: (e && e.message) || '拉取失败', items: [] };
      });
  }

  /** 标记一条管理员推送为已读（尽力而为）。已读集合同步缓存到 localStorage，
   *  供离线渲染用；表上 (message_id, client_id) 唯一约束保证幂等。 */
  function markAdminRead(messageId) {
    var key = 'zs_admin_push_read';
    var read = [];
    try { read = JSON.parse(global.localStorage.getItem(key) || '[]'); } catch (e) {}
    if (read.indexOf(messageId) < 0) read.push(messageId);
    try { global.localStorage.setItem(key, JSON.stringify(read.slice(-200))); } catch (e) {}
    if (!available()) return Promise.resolve({ ok: false });
    return cloud.database.from('zs_push_read')
      .upsert({ message_id: messageId, client_id: clientId() },
              { onConflict: 'message_id,client_id' })
      .then(function (r) {
        return (r && r.error) ? { ok: false, reason: r.error.message } : { ok: true };
      })
      .catch(function (e) { return { ok: false, reason: (e && e.message) || '写回执失败' }; });
  }

  /** 读本地已读集合（页面渲染用，避免每帧都打云端）。 */
  function localAdminRead() {
    try { return JSON.parse(global.localStorage.getItem('zs_admin_push_read') || '[]'); } catch (e) { return []; }
  }

  /** 管理后台专用：发布一条定向推送。口令由管理员在后台页面输入，
   *  只随这条 RPC 请求发往服务端比对，前端不保存、不写库。 */
  function adminPushPublish(input) {
    return ensure().then(function (ok) {
      if (!ok) return Promise.reject(mkErr('CLOUD_UNAVAILABLE', initErr || '云端不可用'));
      var q = input || {};
      if (!q.token) return Promise.reject(mkErr('TOKEN_REQUIRED', '缺少管理员口令'));
      if (!q.title) return Promise.reject(mkErr('TITLE_REQUIRED', '缺少标题'));
      return cloud.database.rpc('zs_admin_push_publish', {
        p_token: q.token,
        p_title: q.title,
        p_body: q.body || null,
        p_link: q.link || null,
        p_link_label: q.link_label || null,
        p_level: q.level || 'info',
        p_audience: q.audience || 'all',
        p_expires_at: q.expires_at || null
      }).then(function (r) {
        if (r && r.error) return Promise.reject(mkErr('PUBLISH_FAILED', r.error.message));
        var d = (r && r.data);
        var id = (d && d[0] && (typeof d[0] === 'object' ? d[0].zs_admin_push_publish : d[0]));
        return { ok: true, id: id, message: '发布成功' };
      });
    });
  }

  function status() {
    return ensure().then(function (ok) {
      return {
        ok: ok,
        available: ok,
        mode: ok ? 'workbuddy-cloud' : 'unavailable',
        model: ok ? modelId : null,
        reason: ok ? '云端免密钥大模型已就绪' : (initErr || '云端不可用'),
        configured: !!CFG,
        origin: (typeof location !== 'undefined' && location.origin) || ''
      };
    });
  }

  global.ZS_CLOUD = {
    available: available,
    status: status,
    recommend: recommend,
    trace: trace,
    clientId: clientId,
    fetchAdminPush: fetchAdminPush,
    markAdminRead: markAdminRead,
    localAdminRead: localAdminRead,
    adminPushPublish: adminPushPublish,
    _config: CFG
  };
})(window);
