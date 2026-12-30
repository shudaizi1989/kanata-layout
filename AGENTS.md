# 维护说明

## 两个版本如何维护

`config/kanata.kbd` 是日常基础版，`experimental/plus.kbd` 是增强试验版。每次修改都要说明影响的版本。

- 修复共有功能的缺陷时，同时检查并修复两个版本。
- 共有行为的回归用例在 `tests/cases.txt` 中标为 `both`，让两版都运行。预期行为有意不同时，分别用 `basic` 和 `plus` 记录各自的预期。
- 增强版独有的实验功能在 `experimental/plus.kbd` 中独立维护，用 `plus` 用例验证，保持基础版行为不变。

## 验证与运行

- 新的按键行为在 `tests/cases.txt` 添加正常操作及释放顺序用例，在 `docs/keymap.md` 同步使用说明。
- 用 `node tests/run.mjs` 做离线回放，用 Kanata 的 `--check --cfg` 校验改动的文件。记录真机验证范围。
- 运行目录和工作树分开。运行目录的 `kanata.kbd` 只引用工作树配置。修改键位后检查并重载即可。首次部署、切换版本或回滚入口用 `scripts/Manage-Layout.ps1`。保持被引用的布局文件自包含。
- `legacy/` 保存迁移前原件。运行程序、模拟器缓存、个人路径与本机备份留在 Git 之外。
