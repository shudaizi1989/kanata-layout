# 维护说明

## 两个版本如何维护

`config/kanata.kbd` 是默认基础版入口，`experimental/plus.kbd` 是增强试验版入口。每次修改都要说明影响的版本。

- 共有行为只在 `layout/common.kbd` 中维护。修改后同时检查两个版本。基础版独有的键位和 Tab 参数放在 `layout/basic.kbd`。
- 共有行为的回归用例在 `tests/cases.txt` 中标为 `both`，让两版都运行。预期行为有意不同时，分别用 `basic` 和 `plus` 记录各自的预期。
- 增强版独有的实验功能在 `layout/plus.kbd` 中独立维护，用 `plus` 用例验证，保持基础版行为不变。

## 验证与运行

- 新的按键行为在 `tests/cases.txt` 添加正常操作及释放顺序用例，在 `docs/keymap.md` 同步使用说明。
- 用 `node tests/run.mjs` 做离线回放，用 Kanata 的 `--check --cfg` 校验两个入口。记录真机验证范围。
- 两个入口均用两行平级 `include`，先加载公共模块，再加载版本模块。模块内禁止嵌套引用。调整入口格式时，同步检查 `scripts/Manage-Layout.ps1` 和测试、教程共用的 `scripts/read-layout.mjs`。
- 运行目录和工作树分开。用 `scripts/Manage-Layout.ps1` 部署、切换或回滚。修改模块内容后检查并重载即可。更改部署逻辑后运行 `tests/deployment.ps1` 验证。
- `legacy/` 保存迁移前原件。运行程序、模拟器缓存、个人路径与本机备份留在 Git 之外。
