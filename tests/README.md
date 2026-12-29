# 离线按键回放

项目使用 [Kanata 网页模拟器](https://jtroo.github.io/)的 JavaScript 和 WebAssembly 组件。两者缓存在本机的 `.local/simulator/`，不进 Git。模拟器与 Windows 可执行文件独立构建，因此还要用本机 Kanata 检查配置。

在仓库根目录用 PowerShell 和 Node.js 22.12 或更新版本运行。已有缓存时第一步只验证文件。

```powershell
.\scripts\Get-Simulator.ps1
node tests/run.mjs
```

脚本和测试都会核对 [SHA-256 摘要](simulator.json)。若上游网页更换模拟器，下载脚本将拒绝新的文件。更新时先在本机审核组件和回放格式，再更新摘要并重跑全部用例。

## 添加场景

[cases.txt](cases.txt) 每行依次为适用配置、分组、物理输入、预期输出，以竖线分隔。适用配置为 `basic`、`plus` 或 `both`。下面两条用例分别检查右 Alt 选词和连续扩选后复制。

```text
both | navigation | +tab +ralt h -ralt -tab | LCtrl+LShift+Left
plus | extras | +tab . . c -tab | LCtrl+LShift+Right LCtrl+LShift+Right LCtrl+C
```

加号按下，减号松开，波浪号表示系统重复，无前缀表示点按。单个减号表示点按减号键。`410ms` 表示额外等待。默认每个动作后等待 25 毫秒，点按持续 30 毫秒。预期输出以空格分隔，`none` 表示没有普通按键输出。

回放核对每次普通按键按下时的修饰键，以及结尾是否还有按键未释放。请单独在真实桌面检查中文候选词确认、Alt + Tab、Win + Tab、焦点切换、长按重复与修饰键残留。
