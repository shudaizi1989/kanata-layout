# 离线按键回放

项目使用 [Kanata 网页模拟器](https://jtroo.github.io/)的 JavaScript 和 WebAssembly 组件。两者缓存在本机的 `.local/simulator/`，不进 Git。模拟器与 Windows 可执行文件独立构建，因此还要用本机 Kanata 检查配置。

在仓库根目录用 PowerShell 和 Node.js 22.12 或更新版本运行。已有缓存时第一步只验证文件。

```powershell
.\scripts\Get-Simulator.ps1
node tests/run.mjs
```

脚本和测试都会核对 [SHA-256 摘要](simulator.json)。若上游网页更换模拟器，下载脚本将拒绝新的文件。更新时先在本机审核组件和回放格式，再更新摘要并重跑全部用例。

回放与教程共用 [read-layout.mjs](../scripts/read-layout.mjs)。模拟器按入口中两行 `include` 的顺序读取公共模块和版本模块。Kanata 自己读取项目入口，校验时请传入入口文件。

## Windows 部署与回滚

在仓库根目录执行 `./tests/deployment.ps1 -Validator "Kanata 控制台版的完整路径"`。测试在独立临时目录检查默认部署、增强版切换、重复部署、回滚、旧入口迁移和无效备份保护。最后会故意传入无效配置，预期 Kanata 报错，脚本确认原入口完好后才判定通过。

## 添加场景

[cases.txt](cases.txt) 每行依次为适用配置、分组、物理输入、预期输出，以竖线分隔。适用配置为 `basic`、`plus` 或 `both`。下面两条用例分别检查右 Alt 选词和连续扩选后复制。

```text
both | navigation | +tab +ralt h -ralt -tab | LCtrl+LShift+Left
plus | extras | +tab . . c -tab | LCtrl+LShift+Right LCtrl+LShift+Right LCtrl+C
```

加号按下，减号松开，波浪号表示系统重复，无前缀表示点按。单个减号表示点按减号键。`410ms` 表示额外等待。默认每个动作后等待 25 毫秒，点按持续 30 毫秒。预期输出以空格分隔，`none` 表示没有普通按键输出。

[safety.mjs](safety.mjs) 批量生成修饰键与功能键、增强版编辑键、松键顺序、长按和重新进入的组合。`raw` 用例直接给模拟器传时间轴，不叠加 25 毫秒的默认间隔。部分回放在实体键仍按住时结束，用来检查宏是否已经释放输出。普通字符和修饰键都必须释放。

增强版三键重叠要区分导航层是否已确认。覆盖 Tab 先松的 390 组输入、六个编辑键与方向、行页、空格及数字行的六种松手顺序，还有粘贴后再次按空格、快速松开 Tab 并重新进入。保留确认导航后的对应操作，防止通过禁用快捷键来消除误触。

[run.mjs](run.mjs) 另测七条模拟时间线。从决定动作的事件到目标键按下，耗时不得超过提交 `a001181` 同一回放的基准值加 5 毫秒。首次点 V 从松开 V 算起，已确认导航后从按下 V 算起。该指标用于发现额外等待，不代表实体键盘的端到端延迟。

回放核对每次普通按键按下时的修饰键，以及结尾是否还有按键未释放。请单独在真实桌面检查中文候选词确认、Alt + Tab、Win + Tab、焦点切换、长按重复与修饰键残留。
