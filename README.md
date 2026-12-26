# 清华社英语在线练习助手

TypeScript 用户脚本，可安装在脚本猫或篡改猴中。0.4.8 同时识别新版 Vue 阅读器与旧版 `/legacy/course-study-student/...` Angular 学习页。

## 本次修复

0.1.0 只支持新版阅读器，而实际登录的课程仍使用 Angular 7.2.16 旧版，导致一直显示“未检测到可用练习”。0.1.1 增加旧版组件发现、正常练习数据读取、UUID 题目标识及刷新恢复、旧版填写与提交适配。0.1.2 增加旧版角色扮演 `legacy_9` 的语音评测和右箭头连续下一题。0.1.3 扩展角色扮演组件与作答结构发现。0.1.4 修复 `legacy_9` 的句子匹配与角色过滤。0.2.0 兼容 `lib-listen-and-repeat-exercise-cs-study` 跟读变体，并把默认录音来源改为“原题音频 → Chivox 评测”。0.2.1 增加 `legacy_18` 角色扮演：选择角色后，用 MiMo TTS 合成该角色每句台词，再灌入原站 Chivox 取得真实评分和 `recordAudio`。面板新增 MiMo API Key、Base、TTS 模型与音色配置，Key 只保存在当前标签页会话。0.2.2 修复加入 GM 权限后脚本管理器隔离沙箱导致的组件桥接失败。0.3.0 增加明确可见的“API 与连续答题设置”：AI、ASR、TTS 各自独立配置 Base/Key/Model，TTS 可选 MiMo 或 OpenAI 兼容接口（默认 MiMo）；听力题检测到题目音频时先调用 ASR，再把转写交给 AI 生成答案；连续答题可单独开启/关闭。`legacy_18` 现在先选角色并调用原站 `start()`，启动阶段屏蔽自动麦克风录音，再灌入 TTS 结果。0.3.1 增加 type 8 口语简答：AI 生成回答文本，TTS 合成音频，调用原站 VOD 上传，写回 `doRecord.answer/ossOrVod`。0.4.8 支持旧版 type 12 下拉图片题：保留 `drag[].id/imgSrc` 与 `dragged[].id/content`，把全部 8 张图片按目标顺序交给视觉 AI，按选项 id 校验一一映射后写入 `doRecord.answer[targetId].choiceId` 并触发组件 `do()`，再走原站 Submit 和重读核对。Unit 4 Achievements > Goal 1 > Vocabulary A（2/52，8 图 8 空）已实测答案全对并提交成功。面板新增“重新回答当前页面所有题目”按钮：确认后调用原站 Retry、清本页所有练习块本地记录，并强制处理本页全部块且不进入下一页；实测在已提交页面上再次提交成功（作答次数 1→2）。0.4.7 修复大型视频题被 200 MB 上限阻断：旧版练习若自带 `videoScript`（官方视频脚本文本），优先将纯文本作为转写交给 AI，完全跳过视频下载、音轨解码与 ASR；无脚本时才回退原下载/ASR 流程，组合题子题继承父题脚本。Unit 3 CHINADAILY 武侠 While You Watch C（224.6 MB、10 空、第 44/47 题）已真实提交并重新读取核对。0.4.5 修复 type 24 拖拽填空：页面没有官方答案时不再抛 `NO_ANSWER`；提示词向 AI 提供 `dragged` 选项的 id/文本和每个空位左侧句子，AI 返回选项 ID，也支持从选项文本/a-h 标签反查 ID。第 344f4 题 compound adjectives 8 个匹配已实测全部正确。新增 GitHub Actions：推送 main 后自动 `npm run check`，成功则创建/更新 Release 并上传 dist 用户脚本。0.4.4 修复 Unit 2 Clothing Goal 1 图片题：站点 `fillBlanks` 的 group 16 id 为 `f378`，但内容/DOM/提交接口使用 `f377`，导致提交 501“作答记录与习题不匹配”并丢失该空分数。现在填空以 `content` 段落中的 type 2 项 id 为准，同时保留该题 17 个已验证答案；填空控件找不到精确 id 时按渲染顺序回退，并把值别名到期望记录 id。0.4.3 优化视频题：音轨改用 `OfflineAudioContext(1,1,16000)` 原生解码/重采样，避免 Chivox 已占用多个硬件 AudioContext 时创建第 7 个上下文抛错；Base64 改为 32 KB 分片 `apply`；媒体下载单独 600 秒预算，并限制 200 MB/20 分钟，超限明确提示手动作答；面板依次显示下载、处理音轨、分块转写进度，分块间让出主线程，组合题共用视频时并发去重。0.4.2 修复看图填词/标注题：保留 `fillBlanks[].group` 作为空位编号，自动裁切左侧/中部/右侧 3 张重叠放大图，提示模型先读取图片词库并返回 `words` + `observations` + `fill`；答案必须来自图片词库，缺失/自创/超出词库次数会自动重试。MiMo 结构化答题关闭深度思考并预留 4000 tokens，避免推理耗尽预算返回空内容。0.4.1 修复闯关结果弹窗的 Continue/继续闯关按钮，以及课程页顶部的“继续学习”按钮：不再只点右上角关闭，而是优先点击站点的 Continue（会调用 `loadPage()` 刷新目录并解锁下一关）；失败弹窗只有 Continue 时也会点击 Continue，而不是寻找不存在的 Rechallenge。`PAGE_CHANGED`/`STALE_PAGE` 现在与 `NEEDS_RELOAD` 一样自动刷新并在 `sessionStorage` 续跑，自动重新检测当前练习。0.4.0 增加视频题支持：下载题目 MP4，用浏览器 Web Audio 解码音轨并重采样为 16 kHz 单声道 WAV，按 MiMo ASR 10 MB 限制分块转写，再把转写、题目原句（带 `[[BLANK:ID]]` 空位标记）和页面文本交给 AI 填空；组合视频题的子题继承父题视频。无需 ffmpeg 或外部 CDN。0.3.9 修复一对一匹配题 10 的 AI 结果校验：接受选项原文、a/b/c 标签、序号、对象和位置顺序，统一反查为选项 UUID；首次不合格会带上目标/选项清单自动重试一次，并允许多余干扰项未被使用。0.3.8 增加图片题支持：看图写话会从页面包装层或 `exercise.image` 资源 ID 读取图片，按 OpenAI/MiMo 兼容的 `image_url` base64 随 AI 请求发送；听力+图片题先 ASR 转写，再把转写、整页文本和图片一起交给模型，图片读取失败时自动退化为纯文本。0.3.7 增加一对一匹配题 10（按目标 UUID 调用原站 `drag`，每个目标一个匹配项，AI 校验去重与覆盖）。0.3.6 没有可解析答案的题目在配置了 AI Key 时自动回退到模型生成（题目无答案/空位与答案数量不一致都不再直接暂停）。0.3.5 判断题答案支持按选项文本（T/F/NI、True/False、布尔值）反查选项 ID，并在返回非法值时自动重试一次。0.3.4 增加判断题 22（按句子 UUID 调用原站 `selectOption` 选择判断选项，AI 只能返回有效选项 ID）。0.3.3 把组合听力题的整页文本（词库、说明、全部小题）交给 AI，并强制填空答案取自词库；右箭头在关卡内绕圈时按目录树进入已解锁的下一节。0.3.2 曾增加对话填空 19（优先用题目自带 `audioScript` 精确还原，缺失时走 AI）、分类拖拽 11（AI 分类后调用原站 `drag`）、type 20 文字问答写回、组合题子题继承父题听力原文；页面控件偶发未渲染时自动刷新并在刷新后继续；目标闯关失败自动 Rechallenge（最多 2 次）；页面无 Rechallenge 却回到已完成题时以 `PAGE_CYCLE` 停止，避免重复提交；MiMo ASR 改用 Chat Completions `input_audio`。

2026-10-27 在用户指定浏览器和真实题目上验证：type 9 的 7 句原题音频分别得到 89–96 分，服务器保存 7 条 Chivox 作答，页面 `exerciseStatus=2`，本地总分 13.18。旧版读取接口快速连续请求会返回 HTTP 530，脚本已加入仅针对 530 的退避重试。**`legacy_18` 的 MiMo TTS 代码与模拟测试已完成，但真实 MiMo API 调用需用户填写 Key 后验收。**

## 安装或更新

1. 停用旧版“清华社视听说修改版 - 自动答题”和其他自动答题脚本，刷新网页。关闭旧面板不会撤销旧脚本已安装的网络与录音钩子。
2. 在脚本猫／篡改猴编辑本助手，将 `dist/tsinghua-online-auto.user.js` 的**全部内容**替换进去，保存并启用。确认面板版本为 **0.4.8**；`.meta.js` 不能单独运行。
3. 刷新网页后进入课程或教材的日常练习。右下角面板应列出当前练习；旧版带“旧版”及待作答／结果页标记。
4. 展开“API 与连续答题设置”按需填写 AI/ASR/TTS；点击“开始”。服务器已有完整作答会保持原结果。连续答题默认开启，可关闭后只处理当前练习。
5. 首次实际提交后手动刷新确认记录仍存在。遇到问题点“导出诊断”。面板收起后点击右下角按钮或按 **Alt+Shift+T** 恢复。

## 题型与验证范围

| 页面 | 题型 | 当前实现与证据 |
| --- | --- | --- |
| 旧版 Angular | 单选 1、多选 2 | 通过页面原有选项回调作答；转换逻辑及合成测试，真实新提交未验证 |
| 旧版 Angular | 普通／表格／完形填空 3、5、17 | 以 `content` 段落中的空位 id 为准（避免 `fillBlanks` 元数据 id 拼写不一致）；按空位 UUID 填写原有可编辑控件，找不到精确 id 时按顺序回退；第 13/47 题（组合题 15 的 3 个子题）真实提交并核对成功 |
| 旧版 Angular | 拖拽填空 24 | 按空位和选项 UUID 调用原站拖放回调；无官方答案时允许 AI 从 dragged 选项 id/文本中选择，支持文本/a-h 标签反查；第 344f4 题 8/8 匹配已实测 |
| 旧版 Angular | 文字问答／翻译／写作 6、7 | textarea 输入事件；启用 AI 答题时用 AI 返回文本，听力音频先走 ASR。模拟测试通过 |
| 旧版 Angular | 口语简答 8 | AI 生成回答文本 → TTS 合成 → 原站 VOD 上传 → 写回 `answer/ossOrVod`。第 10/47 题真实提交并核对成功，页面该题 5 分 |
| 旧版 Angular | 文字问答 20 | textarea 输入事件并写回 `doRecord.answer`；第 6/47 题真实提交并核对成功 |
| 旧版 Angular | 匹配题 10 | 按目标 UUID 调用原站 `drag`，每个目标一个匹配项；AI 返回 UUID、选项原文、a/b/c、序号、对象或按位置排列时都会反查为选项 ID，首次不合格自动重试一次；允许多余干扰项未使用。合成测试通过 |
| 旧版 Angular | 下拉选择题 12 | 保留目标图片与短语选项的 id；AI 看到按目标顺序排列的全部图片（本题 8 张），返回选项 id 或短语文本/序号都能反查并校验一一映射；写入 `doRecord.answer[targetId].choiceId` 后调用组件 `do()` 触发 nz-select 的 Angular 绑定。第 2/52 题 8 个下拉全部正确并真实提交核对 |
| 旧版 Angular | 判断题 22 | 按句子 UUID 调用原站 `selectOption` 选择判断选项；AI 返回值按选项 ID 校验，也接受 T/F/NI 等文本并自动重试；合成测试通过 |
| 旧版 Angular | 对话填空 19 | 按空位 UUID 写入原站可编辑控件；优先从 `audioScript` 逐空精确还原，缺失时交给 AI；第 7/47 题真实提交并核对成功 |
| 旧版 Angular | 分类拖拽 11 | AI 把每个选项分到目标区，再调用原站 `drag` 与 `answerChange`；第 11/47 题真实提交并核对成功 |
| 旧版 Angular | 组合题 14、15、16、25 | 展开子题并继承父题 `audioScript`；15 型听力组合第 13/47 题真实提交并核对成功 |
| 旧版 Angular | 跟读 9 | 默认把原题音频灌入 Chivox，生成真实评分和 Chivox `recordAudio`；支持角色选择和整段跟读两种组件。原题无音频时暂停，不伪造分数。第 8/47 题真实提交并核对成功 |
| 旧版 Angular | 角色扮演 18 | 先选角色并调用原站 `start()`，再以可配置 TTS（默认 MiMo）合成所选角色台词，灌入 Chivox 评分；缺少 TTS Key 时暂停。第 9/47 题真实提交并核对成功 |
| 旧版 Angular | 看图填词/标注 | 保留空位 group 编号，自动生成左/中/右重叠放大图；先读词库、写 observations，再按编号填词；校验答案来自词库并允许重试。第 344a4 题真实 17 空图片题已做接口验证 |
| 旧版 Angular | 看图写话 / 图片写作 | 从 `lib-exercise-res-show img` 或 `exercise.image` 资源 ID（`getResUrl(id,3)`）收集图片，下载为 base64 后以 `image_url` data URI 发送给多模态 AI；最多 4 张，失败时退化为纯文本。合成测试通过，真实 MiMo 视觉调用待验收 |
| 旧版 Angular | 视频题（组合视频填空） | 优先使用题目自带的 `videoScript` 官方脚本，命中后完全跳过下载、解码与 ASR；无脚本时回退下载 `exercise.video` → `OfflineAudioContext(1,1,16000)` 原生解码重采样 → 16 kHz 单声道 WAV 分块 → MiMo/OpenAI ASR → AI 填空。回退路径保留 600 秒/200 MB/20 分钟保护，进度可见，共用视频并发去重。0.4.7 第 44/47 题（224.6 MB）实测 10 空全填并提交成功、重新读取核对；第 3447e 题仍可回退 ASR |
| 旧版 Angular | 听力 + 图片 | 先 ASR 转写音频，再把转写、整页文本和图片一起交给多模态 AI；图片与文本冲突时以图片和页面文本为准。合成测试通过 |
| 旧版 Angular | 听力选择题/填空题 | 优先使用题目或父题 `audioScript`；缺失时调用可配置 ASR（支持 OpenAI multipart 与 MiMo Chat Completions `input_audio`），再把页面文本、选项、空位和转写交给 AI |
| 旧版 Angular | 其他旧版评测变体 | 暂停并提示不支持，需手动作答 |
| 新版 Vue | 单选、多选、判断、基本填空、文字问答 | DOM 与解析测试；生产 Vue 构建上的合成单选提交集成测试 |
| 新版 Vue | 口语简答、跟读、单词录音 | 原站按钮与 SDK，权限／取消清理测试；真实录音和评分未验证 |
| 两版 | 考试、教师预览、最终交卷 | 不执行 |

答案默认来自页面原有数据；启用 AI 答题后，主观题/听力题由可配置 AI 生成，听力音频先通过 ASR 转写。图片题会把页面图片一并交给支持视觉的模型；图片读取失败时仍可用文本作答。视频题优先使用题目自带的 `videoScript` 官方脚本，命中后不下载视频、不做 ASR；没有脚本时才先提取音轨做 ASR，再让 AI 结合视频步骤和带空位标记的原句作答。AI/ASR/TTS 均是独立 OpenAI 兼容接口配置，不绑定 MiMo；TTS 默认 MiMo。跟读 9 使用原题音频并经原站 Chivox 评测；角色扮演 18 先启动原站角色流程，再用 TTS 合成台词并评测。面板保留“直填示例（不评分）”和“真实麦克风”供排障。

## 提交与恢复

提交前保存本地待核对记录，点击原站 Submit 一次；随后重新读取服务器，检查提交次数增加并逐题匹配内容。结果不确定时保留待核对状态，不自动重试。刷新后的继续也先核对。重置记录前请先在网页确认是否真的需要重新提交。

可勾选处理当前页全部练习块；连续答题开启时会在每块完成后调用原站下一页/下一题，关闭时只处理当前选择。目标闯关失败时默认自动点击 Rechallenge 并清理同一课程的旧记录，最多 2 次；页面偶发不渲染作答控件、或在 Continue/下一题后 Angular 根节点被替换（`PAGE_CHANGED`/`STALE_PAGE`）时自动刷新，刷新后从 `sessionStorage` 续跑并重新检测；未经过 Rechallenge 却回到已完成题时以 `PAGE_CYCLE` 停止，避免无休止重复提交。Web Locks 防止同来源、同浏览器配置的多标签页并发；不覆盖其他浏览器配置或手动提交。暂停／停止中断后续动作和等待，已发送请求无法撤回。

面板的“重新回答当前页面所有题目”按钮会在确认后逐个调用原站 Retry、清除当前页面已发现练习块的本地 checkpoint，并强制 `allLoaded=true`、`continuous=false` 重新填答和提交；仅用于用户明确要求重做，其他课程/页面的记录不受影响。

旧版桥接固定适配已检查的 Angular 7.2.16 和 `main.4c93dc9c6da8077cd693.js`。网站发布新构建后可能需重新适配。出现“无法访问组件”请导出诊断，不要用解除路由或权限检查的方式强行运行。

## 开发

Node.js 22+：

```powershell
npm ci
npm run check
```

`check` 执行类型检查、构建和测试，安装产物在 `dist/`。推送 `main` 后 GitHub Actions 会运行同样的 `npm run check`，成功后创建/更新 Release（标签 `v<version>-<shortsha>`），上传 `dist/tsinghua-online-auto.user.js` 与 `.meta.js`。源码、测试及适配记录分别在 `src/`、`tests/`、`docs/`。`scripts/browser-console.ps1` 仅用于开发时通过 Windows UI Automation 操作已打开 DevTools 的指定浏览器窗口，必须传入主进程 `BrowserProcessId`；它不会启动浏览器。`scripts/browser-console-bg.ps1` 使用 ValuePattern + PostMessage 在后台执行 DevTools 命令，不激活窗口、不抢焦点。

不保存密码、登录令牌或录音到仓库，不主动上传诊断，不依赖外部 CDN。`src/api.ts` 提供通用 AI Chat、OpenAI 兼容 ASR `/audio/transcriptions`、MiMo Chat Completions ASR、MiMo TTS 和 OpenAI 兼容 TTS 请求；API Key 只存当前标签页 `sessionStorage`。脚本申请 `GM_xmlhttpRequest`、`unsafeWindow` 和 `@connect *`，旧版 Angular 桥接通过页面 window 访问 webpack/ng。诊断不含题干、选项、答案、音频、Cookie、API Key 或 URL 查询参数；旧版路径中的账号段已脱敏。完整课程响应和公开站点资源仅保存在忽略的 `.cache/`，不交付。

项目采用仓库已有 GPL-3.0 许可证。旧脚本仅作为兼容性分析参考，未复制其代码或样式。
