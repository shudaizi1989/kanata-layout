# kanata-layout

**[打开 Kanata Lab 交互式教程](https://shudaizi1989.github.io/kanata-layout/)**　基础版 4 章 22 课，增强版 7 章 34 课。已运行对应配置时选择「实战」，跨版本体验可选「模拟」并点屏幕键盘。切换教程不会改变系统改键。[查看练习说明](tutorial/README.md)

给 Windows QWERTY 键盘用的 [Kanata](https://github.com/jtroo/kanata) 布局。按住 **Tab**，右手在字母区移动光标。松开 Tab，接着打字。**CapsLock** 代替 Ctrl，右 Alt 同时按住 Ctrl 和 Shift。

例如，要从光标向右扩选到下一个词边界，按住 Tab 和右 Alt，再点 L。按第二次 L 继续扩选。词边界由当前应用决定。

## 选一个版本

| 配置 | 用途 | 验证范围 |
| --- | --- | --- |
| [基础版](config/kanata.kbd) | 日常使用。保留原有导航、功能键和行尾换行 | Windows 已试用，259 组模拟 |
| [增强版](experimental/plus.kbd) | 独立试验。增加选词、临时扩选和层内剪贴板操作 | 2,951 组模拟。[本版快捷键和 uTools 已通过 Windows 真机复测](docs/safety.md#准备导航与编辑后换行保护) |

增强版的编辑键长按只执行一次，带额外修饰键时会拦截。刚按下 Tab、尚未进入导航层时，V 和空格按重叠了会保留普通输入。按住 Tab，先点 D、F 或 S 时，请先移动或选词，再用编辑键、数字行或空格。

**编辑后换行**　复制、剪切、撤销或删除后，先移动或选词，再点空格。用 Tab + V 粘贴后，想在行尾换行，请松开 Tab 再按 Tab + 空格。

两版通过 Tab 层输出的功能键都不附加修饰键。试用前可先看[安全练习与复测步骤](docs/safety.md)。

参加增强版日常试用时，参照[试用计划与转正验收标准](docs/plus-trial.md)。遇到问题可复制[异常记录模板](docs/plus-trial.md#异常记录模板)。

两个入口共用 `layout/` 目录。保留仓库的目录结构，每次只加载一个入口。详细键位和按键顺序见[键位指南](docs/keymap.md)。

**从旧版升级**　如果运行目录的 `kanata.kbd` 只有一行 `include`，更新仓库后请先按下方步骤重新部署一次，再重载 Kanata。旧入口会造成嵌套引用。默认部署基础版，使用增强版时追加 `-Profile Plus`。

## 第一次使用

1. 在 [Kanata 1.13.0 发布页](https://github.com/jtroo/kanata/releases/tag/v1.13.0) 选择适合本机的 Windows 压缩包。Intel / AMD 64 位系统可以使用其中的 `kanata_windows_gui_winIOv2_x64.exe`，改名为 `kanata.exe`，放在仓库以外的运行目录。无需外部命令权限或额外驱动。
2. 退出处理相同按键的 AutoHotkey 脚本。在仓库根目录打开 PowerShell，执行下方命令。程序旁的 `kanata.kbd` 会直接引用仓库中的公共模块和基础版模块。

```powershell
$dir = Read-Host 'Kanata 运行目录'
.\scripts\Manage-Layout.ps1 -KanataDir $dir -Action Deploy
```

3. 双击 `kanata.exe`，在空白记事本中试 `Tab + H/J/K/L`。单击 Tab 应能照常缩进。

**紧急退出**　同时按实体左 Ctrl、空格和 Esc。此组合按改键前的物理键识别。

## 日常维护

| 要改的行为 | 编辑的文件 |
| --- | --- |
| 两版共用的空格组合、退格、行尾换行、Tab 判定和基础键位 | [layout/common.kbd](layout/common.kbd) |
| 基础版的 Tab 判定键、导航和功能键 | [layout/basic.kbd](layout/basic.kbd) |
| 增强版的 Tab 判定键、选词、扩选、剪贴板和功能键 | [layout/plus.kbd](layout/plus.kbd) |

修改模块后，检查对应入口，再从托盘重载或重启 Kanata。修改公共模块时检查两版。只要模块路径不变，无需重复部署。

```powershell
$dir = Read-Host 'Kanata 运行目录'
.\scripts\Manage-Layout.ps1 -KanataDir $dir -Action Check
.\scripts\Manage-Layout.ps1 -KanataDir $dir -Action Check -Profile Plus
node tests/run.mjs
```

测试需要 Node.js 22.12+ 和本机模拟器缓存。新克隆首次运行前执行 `.\scripts\Get-Simulator.ps1`。已有对应缓存时可以全程离线。见[测试说明](tests/README.md)。

**临时试用**　先退出托盘中正在运行的 Kanata，再用 `kanata.exe --cfg "增强版入口的完整路径"` 启动。退出后按平时方式重新打开，即可加载原来的默认配置。不要同时运行两个实例。

更改默认版本、移动仓库、变更引用路径或迁移旧入口时需要重新部署。在仓库根目录用 PowerShell 按需选择下面的一条命令。

```powershell
# 指向当前仓库的基础版
.\scripts\Manage-Layout.ps1 -KanataDir $dir -Action Deploy

# 将以后默认加载的版本改为增强版
.\scripts\Manage-Layout.ps1 -KanataDir $dir -Action Deploy -Profile Plus

# 恢复上一个入口文件
.\scripts\Manage-Layout.ps1 -KanataDir $dir -Action Rollback
```

脚本先校验入口和它引用的配置，再原子替换运行目录的入口。上一个入口保存为 `kanata.kbd.bak`，回滚时两者对调。回滚可恢复旧的独立配置，也会将指向本仓库入口的旧单行引用展开成平级引用。重复部署相同入口会保留备份。用 `-WhatIf` 预览替换。

入口回滚只恢复入口文件。要找回同一份配置的历史键位，请查看 Git 历史。完成后从托盘重载或重启 Kanata。脚本不会结束进程或设置开机启动。

[Kanata 1.13.0 的 include 规则](https://github.com/jtroo/kanata/blob/v1.13.0/docs/config.adoc#include)只支持一层引用。项目入口使用两行相对路径，部署脚本将它们改写为两行绝对路径，保存在仓库外的运行目录。也可以用 `kanata.exe --cfg "项目入口的完整路径"` 直接启动。

## 项目记录

- [为什么选择 Tab，哪些行为需要实测](docs/design.md)
- [版本记录](CHANGELOG.md)
- [迁移前的 AutoHotkey v1 脚本](legacy/Caps2Ctrl.ahk.txt)
