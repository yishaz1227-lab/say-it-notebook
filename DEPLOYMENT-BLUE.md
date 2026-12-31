# 蓝白新版与 DeepSeek

## 发布

`pnpm run build:vercel` 先构建原应用并保留到 `/legacy/`，然后生成蓝白新版首页。原 Vinext / Cloudflare 构建入口保持不变。新版源码在 `blue/`，服务端在 `api/ai.js` 与 `server/ai-service.mjs`。

Vercel Production 环境变量：

- `DEEPSEEK_API_KEY`：DeepSeek API 密钥，只放服务端，建议标记 Sensitive。
- `AI_ACCESS_CODE`：站长设置的独立体验码，仅提供给受邀体验者。不能填写 DeepSeek 密钥。
- `AI_ENABLED=true`：显式开启。设为 false 可立即在下一次部署后停止 AI。
- `DEEPSEEK_MODEL=deepseek-flash`：可省略，默认此模型。

环境变量变更需重新部署。`GET /api/ai` 只返回启用状态，不返回密钥。初期采用体验码保护，内存速率限制仅为单实例的辅助防护，不是全局额度上限；公开无体验码使用前应增加持久化配额/账号控制。服务端不记录录音或正文，不创建持久化云端副本；使用前向用户告知发送 DeepSeek，供应商处理受其政策约束。

## 数据和功能

- 原 `say-it-v2` 数据库以只读方式导入日记、图片、录音和场景稿件，重复打开不重复导入；原库保留，旧拾句仍可在 `/legacy/` 查看。
- 新版保存到原域名下的 `sayit-blue-preview` 数据库，音频先序列化 ArrayBuffer 后入库。
- localhost 的预览数据、裸域名与 www 的数据是不同浏览器来源，不能自动跨域迁移；原域名入口应保持一致。
- 转写使用浏览器解码并分成 45 秒、16kHz PCM16 WAV 片段，串行上传至 DeepSeek ASR。上限 30 分钟 / 原文件 40MB，分段结果本地保存供重试。原声始终保留。
- JSON 整理使用用户确认后的正文和参考稿，原文/原声不被覆盖。日记不评分；场景评分只有明确开启才生成，且仅评文字。
- PostHog 沿用原项目配置，延后初始化；新版只发送固定按钮名称，不发送日记正文、稿件、录音或动态标题；关闭自动抓取与会话回放。
- AI 未配置时返回明确提示，本地录音、文字、照片、月合集、待办正常工作。

## 验证与回滚

`pnpm test`、`pnpm run test:vercel`。测试使用模拟供应商响应，不消费真实 API。
上线后检查 `/release.json`、`/api/ai`、`/legacy/` 与首次录音/旧数据导入。真实 ASR 在 iOS/Android 的解码兼容性需真机验收；解码失败不会删除录音。

如需回滚，在 Vercel 将上一条 Production 部署 Promote to Production；或恢复本次发布前的 Git commit `acada41127fb681fb8489c6ea9e98206fb4cc6bc`。旧数据从未被删除，新库也不需清空。

参考：
- https://api-docs.deepseek.com/guides/asr/
- https://api-docs.deepseek.com/api/create-chat-completion/
