# 键位指南

## 基础版

| 手势 | 应用收到的按键 |
| --- | --- |
| CapsLock | 左 Ctrl |
| Ctrl + 空格 | 单次 CapsLock 切换 |
| 左 Alt + 空格 | 按住左 Alt，每次按下空格只发送一次 Alt + 空格，长按不连发 |
| 右 Alt | 持续按住 Ctrl + Shift |
| 左 Shift + Backspace | Delete |
| 单击 Tab | 松手时输出 Tab |
| Tab + H / J / K / L | ← / ↓ / ↑ / → |
| Tab + U / I / O / P | PgUp / Home / End / PgDn |
| Tab + 1 至 9、0、减号、等号 | F1 至 F12 |
| Tab + 空格 | End 后接 Enter |

**方向与行页键**可以叠加 Ctrl、Shift 和右 Alt。先按住 Tab，再加入修饰键最容易控制。例如，用 Tab + Shift + O 选到行尾。基础版的数字行只输出普通 F 键。

**呼出 uTools（两版通用）**　先按住左 Alt，再点空格。保持左 Alt 按下，松开空格再按一次即可再次触发。这条规则在所有应用中生效，只在左 Alt 是唯一修饰键时启用。单独长按空格仍可连发。详见 [uTools 兼容性说明](design.md#utools-兼容性)。

**Tab 的判定**　单独按住超过约 300 毫秒再松手，不补发 Tab。按住 Tab 后按 H 等导航键立即生效。如果刚缩进就要输入 H，先松开 Tab。左 Alt 或 Win 先按下时直接传递 Tab。普通 Ctrl 或 Shift 先按下，再长按 Tab 时优先保留切换标签或焦点的动作。

**注意**　某些聊天框会把 Enter 当成发送，首次请在空白文档里测试行尾换行。Ctrl + 空格可能占用输入法或代码补全快捷键。只有原 AutoHotkey 脚本强制初始化大小写状态，Kanata 配置沿用系统启动时的状态。

## 增强版

以下按键均在按住 Tab 时使用。

| 追加按键 | 动作 |
| --- | --- |
| N / M | 向左 / 向右按词移动 |
| 逗号 / 句号 | 从光标向左 / 向右按词扩选 |
| D + 导航键 | 临时加 Shift |
| F + 导航键 | 临时加 Ctrl |
| S | 切换持续扩选，松开 Tab 复位 |
| Z / X / C / V | 撤销 / 剪切 / 复制 / 粘贴 |
| 分号 / 单引号 | Backspace / Delete |

**连续操作**　按住 Tab，点两次句号、一次 C，再松手。应用会收到两次 Ctrl + Shift + → 和一次 Ctrl + C。在中文和代码里，词边界可能与预期不同。

**防误触**　刚按 Tab 就与 X 等键短暂重叠，先松 Tab 会输出 Tab 和 X，先松 X 则触发剪切。进入导航层后再按 X 立即剪切。增强版保留 F 键的物理修饰键，按住 Tab 和 Ctrl 再按 5 会发出 Ctrl + F5。
