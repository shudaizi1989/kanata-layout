# kanata-layout

**[打开 Kanata Lab 交互式教程](https://shudaizi1989.github.io/kanata-layout/)**　四章共 22 课。已运行基础版时选择「实战」，没有安装 Kanata 时选择「模拟」。[查看练习说明](tutorial/README.md)

给 Windows QWERTY 键盘用的 [Kanata](https://github.com/jtroo/kanata) 布局。按住 **Tab**，右手在字母区移动光标。松开 Tab，接着打字。**CapsLock** 代替 Ctrl，右 Alt 同时按住 Ctrl 和 Shift。

例如，要从光标向右扩选到下一个词边界，按住 Tab 和右 Alt，再点 L。按第二次 L 继续扩选。词边界由当前应用决定。

## 选一个版本

| 配置 | 用途 | 验证范围 |
| --- | --- | --- |
| [基础版](config/kanata.kbd) | 日常使用。保留原有导航、功能键和行尾换行 | Windows 已试用，111 组模拟 |
| [增强版](experimental/plus.kbd) | 独立试验。增加选词、临时扩选和层内剪贴板操作 | 160 组模拟，[呼出 uTools](docs/design.md#utools-兼容性) 已通过 Windows 真机验证 |

两份配置各自完整，只加载一份。详细键位和按键顺序见[键位指南](docs/keymap.md)。

## 第一次使用

1. 在 [Kanata 1.13.0 发布页](https://github.com/jtroo/kanata/releases/tag/v1.13.0) 选择适合本机的 Windows 压缩包。Intel / AMD 64 位系统可以使用其中的 `kanata_windows_gui_winIOv2_x64.exe`，改名为 `kanata.exe`，放在仓库以外的运行目录。无需外部命令权限或额外驱动。
2. 退出处理相同按键的 AutoHotkey 脚本。在仓库根目录打开 PowerShell，执行下方命令。程序旁的 `kanata.kbd` 会用一行 `include` 引用本仓库的基础版。

```powershell
$dir = Read-Host 'Kanata 运行目录'
.\scripts\Manage-Layout.ps1 -KanataDir $dir -Action Deploy
```

3. 双击 `kanata.exe`，在空白记事本中试 `Tab + H/J/K/L`。单击 Tab 应能照常缩进。

**紧急退出**　同时按实体左 Ctrl、空格和 Esc。此组合按改键前的物理键识别。

## 日常维护

**日常只改 [config/kanata.kbd](config/kanata.kbd)**。保存、检查后从托盘重载配置或重新启动 Kanata。无需再部署。切换 Git 分支、拉取更新后，重载时会采用工作树里的当前内容。

```powershell
$dir = Read-Host 'Kanata 运行目录'
.\scripts\Manage-Layout.ps1 -KanataDir $dir -Action Check
node tests/run.mjs
```

测试需要 Node.js 22.12+ 和本机模拟器缓存。新克隆首次运行前执行 `.\scripts\Get-Simulator.ps1`。已有对应缓存时可以全程离线。见[测试说明](tests/README.md)。

只有在切换版本、移动仓库或修复入口时才需要重新部署。在仓库根目录用 PowerShell 按需选择下面的一条命令。

```powershell
# 指向当前仓库的基础版
.\scripts\Manage-Layout.ps1 -KanataDir $dir -Action Deploy

# 试用增强版
.\scripts\Manage-Layout.ps1 -KanataDir $dir -Action Deploy -Profile Plus

# 恢复上一个入口文件
.\scripts\Manage-Layout.ps1 -KanataDir $dir -Action Rollback
```

脚本先校验入口和它引用的配置，再原子替换运行目录的入口。上一个入口保存为 `kanata.kbd.bak`，回滚时两者对调。首次从旧版迁移时，这份备份是旧的完整配置。重复部署相同入口会保留备份。用 `-WhatIf` 预览替换。

入口回滚只恢复入口文件。要找回同一份配置的历史键位，请查看 Git 历史。完成后从托盘重载或重启 Kanata。脚本不会结束进程或设置开机启动。

[Kanata 1.13.0 的 include 规则](https://github.com/jtroo/kanata/blob/v1.13.0/docs/config.adoc#include)只支持一层引用。入口包含本机路径，留在仓库外。若将来把配置再拆成多个文件，可以改为通过 `kanata.exe --cfg "项目配置的完整路径"` 直接启动。

## 项目记录

- [为什么选择 Tab，哪些行为需要实测](docs/design.md)
- [版本记录](CHANGELOG.md)
- [迁移前的 AutoHotkey v1 脚本](legacy/Caps2Ctrl.ahk.txt)
