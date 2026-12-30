---
name: "Kanata Lab"
description: "在同一屏对照编辑结果、操作提示和实体键位。"
colors:
  bg: "#14161b"
  side: "#191c22"
  paper: "#101216"
  line: "#2c3038"
  control: "#353a43"
  hover: "#252a32"
  text: "#eff1f6"
  dim: "#b5bbc6"
  muted: "#959daa"
  accent: "#65e1bf"
  solid: "#64e4be"
  ink: "#0d2a23"
  tint: "#203b36"
  gold: "#f3c074"
  purple: "#c5a6ff"
  red: "#ff998f"
  tray: "#0f1115"
  cap: "#31353e"
  wide: "#292d36"
  rim: "#464b54"
  edge: "#1e222b"
  letters: "#e1e5eb"
  light-bg: "#f9fafb"
  light-side: "#f0f2f5"
  light-paper: "#fff"
  light-line: "#dde2e9"
  light-control: "#c9d0da"
  light-hover: "#e7eaf0"
  light-text: "#18212b"
  light-dim: "#485569"
  light-muted: "#5c697c"
  light-accent: "#007659"
  light-solid: "#54deb7"
  light-ink: "#08251d"
  light-tint: "#d7f2e9"
  light-gold: "#985500"
  light-purple: "#7242b0"
  light-red: "#bc423a"
  light-tray: "#dce0e6"
  light-cap: "#fff"
  light-wide: "#f3f5f9"
  light-rim: "#fff"
  light-edge: "#b3bcc9"
  light-letters: "#27334a"
  solid-hover: "#80efce"
  hold-face: "#efbc73"
  modifier-face: "#bfa7ee"
  strike-letter: "#142328"
typography:
  headline:
    fontFamily: "\"Segoe UI\",\"Microsoft YaHei UI\",\"Microsoft YaHei\",sans-serif"
    fontSize: "1.92rem"
    fontWeight: 650
    lineHeight: 1.4
    letterSpacing: "-.025em"
  title:
    fontFamily: "\"Segoe UI\",\"Microsoft YaHei UI\",\"Microsoft YaHei\",sans-serif"
    fontSize: "1.3rem"
    fontWeight: 600
  body:
    fontFamily: "\"Segoe UI\",\"Microsoft YaHei UI\",\"Microsoft YaHei\",sans-serif"
    fontSize: "14px"
  practice:
    fontFamily: "\"Cascadia Mono\",Consolas,\"Microsoft YaHei\",monospace"
    fontSize: "2.05rem"
    lineHeight: 1.6
  practice-multi:
    fontFamily: "\"Cascadia Mono\",Consolas,\"Microsoft YaHei\",monospace"
    fontSize: "1.32rem"
    lineHeight: 1.6
  hint:
    fontFamily: "\"Cascadia Mono\",Consolas,\"Microsoft YaHei\",monospace"
    fontSize: ".94rem"
    fontWeight: 600
    lineHeight: 1.25
rounded:
  hint: "6px"
  control: "8px"
  editor: "14px"
  keyboard: "15px"
spacing:
  actions: "4px"
  icon: "8px"
  split: "12px"
  button: "16px"
  panel: "24px"
components:
  button-primary:
    backgroundColor: "{colors.solid}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    height: "38px"
    padding: "0 16px"
  button-primary-hover:
    backgroundColor: "{colors.solid-hover}"
  button-outline:
    backgroundColor: "{colors.side}"
    textColor: "{colors.text}"
    rounded: "{rounded.control}"
    height: "38px"
    padding: "0 16px"
  button-quiet:
    textColor: "{colors.dim}"
    rounded: "{rounded.control}"
    padding: "7px 9px"
  nav-current:
    backgroundColor: "{colors.tint}"
    textColor: "{colors.accent}"
    rounded: "{rounded.control}"
    padding: "0 14px"
    height: "42px"
  search:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.text}"
    rounded: "{rounded.control}"
    padding: "9px 12px"
  hint-hold:
    backgroundColor: "{colors.hover}"
    textColor: "{colors.gold}"
    typography: "{typography.hint}"
    rounded: "{rounded.hint}"
    padding: "3px 8px"
  editor:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.text}"
    rounded: "{rounded.editor}"
  key-strike:
    backgroundColor: "{colors.solid}"
    textColor: "{colors.strike-letter}"
  resume:
    backgroundColor: "{colors.side}"
    rounded: "{rounded.editor}"
    padding: "22px 25px"
---

# Design System: Kanata Lab

## Overview

**Creative North Star: "键盘练习台"**

把练习文本和键盘放在同一条视线上。学习者先看清光标与待改的字，再沿着提示找到对应的键。章节与进度靠边排列，给操作留出完整的宽度。

深色以石墨灰铺底，浅色以冷白铺底。键帽有清晰的侧边，按下时随手指动作下沉。编辑区保持平整，让光标、选区和纠错标记容易辨认。

**主要特征**

- 字体区分说明与可编辑文本。
- 键帽保留实体键盘的行列错位和宽度比例。
- 手势提示和编辑结果各自可读。

## Colors

颜色名对应 `src/style.css` 中的同名变量。`light-` 前缀表示浅色主题下的覆盖值。两套主题共用按住键与修饰键的实色键面。

| 用途 | 标记 | 使用位置 |
| --- | --- | --- |
| 薄荷绿 | `accent`、`solid`、`ink`、`tint` | 光标与完成提示用强调色，目标键与主按钮用实色，当前导航用浅染底色。 |
| 琥珀色 | `gold`、`hold-face` | 提示按住的键，标出待改文字。 |
| 淡紫色 | `purple`、`modifier-face` | 指示参与组合的修饰键。 |
| 珊瑚红 | `red` | 编辑框错误边线与对应纠错提示。 |
| 中性色 | `bg`、`side`、`paper`、`tray` | 分隔画布、侧栏、纸面与键盘底座。 |

## Typography

说明文字优先使用 Segoe UI 和微软雅黑 UI。练习文本、组合键提示以 Cascadia Mono 和 Consolas 等宽显示。练习区关闭连字，文本和光标共用行高与字距。多行题采用 `practice-multi`，以便观察跨行移动。统计表使用等宽数字。

## Layout

桌面侧栏宽 244px，可收起。正文默认上限 940px。视口宽度降至 1200px 时侧栏缩至 218px，正文两侧各留 30px。1000px 及以下改用 247px 抽屉。760px 及以下正文两侧各留 16px，页脚只显示当前训练阶段。

键盘最小宽度为 610px。视口宽度不超过 610px 时，练习页键盘最小宽度降至 505px，超出部分在键盘内部横向滚动。桌面短屏依次压缩纵向留白、标题栏和按键行高。

## Elevation & Depth

面板靠 1px 边线和底色区分。键盘底座使用内阴影，键帽用 3px 下沿呈现厚度。悬停时上移 1px，按下时下沉 3px 并缩短阴影。系统要求减少动态效果时关闭过渡。

## Shapes

提示键、操作控件、编辑区和键盘依次增大圆角。键帽圆角随容器宽度在 5px 到 9px 之间变化。课程节点与状态点为圆形。

## Components

- **操作按钮**　主按钮用于推进任务，描边按钮用于观看演示等操作，轻量按钮用于提示开关。按钮和搜索输入框聚焦时显示 2px 强调色轮廓，偏移 2px。常规禁用按钮的不透明度为 45%。
- **章节导航**　当前模块使用染色底，当前课由实心节点标出，完成后显示勾号。搜索结果在输入框下方展开，最大高度 280px。
- **编辑区**　题目、练习文本和行列状态纵向排列。聚焦时边线混入 48% 强调色，错误和完成时分别切换为红色和薄荷绿，配合文字反馈。
- **屏幕键盘**　映射键左上方显示原键，右下方显示输出。F、J 保留定位横线。键盘焦点轮廓偏移 1px。

## Do's and Don'ts

### Do:

- **Do** 给光标保留 2px 宽度，用琥珀色下划线标出待改片段。
- **Do** 在键盘旁保留按住、修饰键和目标键的文字图例。

### Don't:

- **Don't** 把建议手势的高亮当作已收到的实体按键。
- **Don't** 为适应窄屏而让键盘的同一行按键换行。
