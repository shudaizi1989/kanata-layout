# 布局取舍

目标是在常用 Windows 应用中，减少打字、移动光标、选择和复制之间来回挪手的次数。评估一项改动时，记录完整编辑动作的耗时、误触和手指跨度。先让常用操作可靠，再考虑增加键位。

## 为什么选 Tab

[AutoHJKL](https://github.com/KiritaniAyaka/AutoHJKL) 也把右手八个导航动作放在 HJKL 和 UIOP。本布局保留这组指法，另用 Tab 进入导航层，给 CapsLock 留出独立的 Ctrl 功能。

[TouchCursor](https://martin-stone.github.io/touchcursor/help.html) 把导航交给空格，能减轻左小指负担。但快速输入时，空格和 H 的按压很容易重叠。[微软拼音](https://support.microsoft.com/zh-cn/windows/hardware/input-devices/microsoft-simplified-chinese-ime)还用空格确认候选词。因此默认保持空格的输入行为。

## uTools 兼容性

修复前，在 Windows 上使用 Kanata 1.13.0（WinIOv2）时，按左 Alt + 空格呼出 uTools 搜索框就能复现 `Clearing kanata states: Space` 通知，无需再启动其他应用。

原先的 `spc` 会让输出的空格保持按下，直到松开实体空格键。[Kanata 同步按键状态时](https://github.com/jtroo/kanata/blob/v1.13.0/src/kanata/windows/llhook.rs#L193-L275)，如果内部仍记录着空格按下，但 Windows 查询结果显示未按下，Kanata 就会清理这条记录并报错。这条通知只能确认两边的状态不同，具体原因尚未确定。

两版共用的 [`spacekey`](../layout/common.kbd) 用 `switch` 判断当前修饰键。只有左 Alt 生效时，`(macro spc)` 立即完成一次空格的按下和释放，左 Alt 仍由手指控制。这样缩短了空格保持按下的时间，同时保留默认的[按键状态同步](https://github.com/jtroo/kanata/blob/v1.13.0/docs/config.adoc#windows-only-windows-sync-keystates)和错误通知。代价是所有应用中的左 Alt + 空格长按都不再连发。

**重构前的 Windows 真机验证（2026-12-30）**　分别加载基础版和增强版后，按左 Alt + 空格均能正常呼出 uTools 搜索框，Kanata 未再显示上述通知。基础版试用的其他快捷键也正常。增强版在这一轮只验证了呼出 uTools。

**离线回放**　两版共用 [10 条回放用例](../tests/cases.txt)，检查两种松键顺序、实体空格松开前的输出状态、长按与连续点按，以及额外按住 Ctrl、Shift 或 Win 时的行为。回放只检查按键事件，无法模拟 uTools 对全局快捷键的处理。

## 模块化后的增强版实测

2026-12-30，在 Windows 上使用 Kanata 1.13.0（WinIOv2），通过 [增强版入口](../experimental/plus.kbd) 加载了提交 `125ff4b` 中的公共模块和增强版模块。

本次试用的快捷键均按预期工作。按左 Alt + 空格可以正常呼出 uTools 搜索框，Kanata 未再显示 `Clearing kanata states: Space` 通知。

后续调整增强版编辑保护和松键判定后，又用实体键盘复测了快捷键和 uTools。详见[优化后的增强版真机验证](safety.md#优化后的增强版真机验证)。

## 为什么保留两个版本

两个入口先加载公共模块，再加载各自的版本模块。公共模板 `setup-base` 接收按住 Tab 的动作、优先输出 Tab 的键组和优先开启导航的键组。增强版松开 Tab 时要清除选择状态，部分字母也有独立的防误触逻辑，因此由各版本传入这三个参数。导航层仍分别定义。两版数字行现已统一为普通功能键，使用共享用例防止分歧。增强键的时序、编辑保护和验证边界见[安全设计](safety.md)。

[Extend](https://dreymar.colemak.org/layers-extend.html) 把修饰键和剪贴板操作放进导航层。[Capslock+](https://capslox.com/capslock-plus/) 单设按词选择键。增强版借用这两点，右手沿用基础导航，左手 D 和 F 仅修饰导航动作。S 只在本次按住 Tab 的过程中记录选择状态。

例如，向右扩选两次后复制。基础版按住 Tab 和右 Alt，点两次 L，松开后用 CapsLock + C，共按下六次实体键。增强版按住 Tab，依次点句号、句号和 C，共四次。按键减少能否带来更好的手感，需要实际比较。

## 工具边界

Kanata 的[配置手册](https://github.com/jtroo/kanata/blob/v1.13.0/docs/config.adoc)覆盖临时层、按键顺序、虚拟键、鼠标和宏。采用已有引擎可以直接测试按下、重复与松开。当前没有必须自行编写键盘引擎的需求。

- [锁定状态](https://github.com/jtroo/kanata/discussions/1624)可能与内部状态不同。配置只切换 CapsLock，不强制它在启动时关闭。
- [WinIOv2](https://github.com/jtroo/kanata/releases/tag/v1.13.0) 使用 Windows 键盘钩子与 SendInput。跨权限窗口、其他改键程序和使用 AltGr 的布局需要分别验证。
- 选词宏使用应用自身的边界规则。需要读取选区、判断输入法或按前台程序切换行为时，再评估应用命令或额外自动化工具。
