@echo off
chcp 65001 >nul
title 知时 · 每日整链数据更新
cd /d "%~dp0"

echo.
echo  ============================================================
echo   知时 · 每日整链数据更新
echo   采集 → 理解 → 派生 → 自检（一条命令跑完）
echo  ============================================================
echo.
echo   顺序已写死在 tools\run_daily_update.js 里，包括：
echo     备份上一轮 → 采公开通知 → 标题清洗 → 注入裸原文 →
echo     抽要点 → 清洗标签 → 重抽受众 → 重算倒计时 →
echo     记忆/AI 快照按 URL 重映射 → 重建回流基线 →
echo     大模型理解（有 Key 才真调）→ 产物回流 → 导出网页数据 →
echo     重建各项发布物 → KPI 同步 → 两版 zip → 全量自检 27 项
echo.
echo   任一步失败会立刻停下（不带坏数据往下跑）。
echo   报告落在 .cache\daily_reports\ 里，控制台也会打印摘要。
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo   [错误] 没找到 Node。本脚本需要 Node 才能跑。
  echo          装一下 Node 后重新双击；或者用 Windows 任务计划里
  echo          已注册的「知时每日数据更新 07:30」自动跑。
  pause
  exit /b 1
)

node "tools\run_daily_update.js" %*
if errorlevel 1 (
  echo.
  echo   ✗ 本轮有问题，请看上面的失败步骤。
  pause
  exit /b 1
)

echo.
echo   全部完成。想看结果：打开「知时.html」或「知时门户.html」。
echo.
pause
