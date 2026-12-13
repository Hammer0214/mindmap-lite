# MindMap Lite

一个纯本地的 Windows 思维导图桌面应用，目标是平替 XMind 的基础功能：键盘或鼠标建树、自动布局、撤销重做、保存为 XMind `.xmind` / FreeMind `.mm`，导出 SVG / PNG；旧版自有 `.json` 只读兼容。

不做云同步、协作、AI、多结构（鱼骨图 / 时间轴等），也不支持联系线、外框、标签、备注、图片等 XMind 高级元素。

## 功能

- **纯键盘建树**：`Tab` 子节点、`Enter` / `Shift+Enter` 同级、`↑↓←→` 导航、`F2` 编辑、`Delete` 删子树
- **纯鼠标操作**：选中节点后出现 `+` / `⋯` 快捷按钮，右键节点打开完整菜单；双击改文字，节点右侧按钮折叠
- **自动布局**：根节点在左、子节点向右，父节点在子块中垂直居中，节点最大宽 240px 自动换行，窗口缩放后重新排布
- **撤销重做**：命令模式 `{ do(), undo() }`，撤销栈存命令对象而不是整棵树的快照
- **文件能力**：系统对话框保存 / 打开 `.xmind` 与 `.mm`，旧版 `.json` 只读兼容；500ms 防抖草稿自动恢复到 `localStorage`
- **画布操作**：`Ctrl + 滚轮` 以光标为锚点缩放（20%–300%），空格 + 拖拽或中键拖拽平移
- **导出**：整张导图导出 SVG；PNG 为 2 倍分辨率，不随当前画布缩放变化

## 技术栈

| 层 | 选型 |
|---|---|
| 桌面 | Tauri 2（Rust） |
| UI | React 19 + TypeScript + Vite 6 |
| 状态 | Zustand 5 |
| 渲染 | 手写 SVG + 绝对定位 `textarea`，不使用 `foreignObject` |
| 样式 | 原生 CSS，无 UI 组件库 |
| 包管理 | pnpm |

布局算法不依赖任何导图或布局库，`layout(doc)` 是纯函数：不碰 DOM、不碰 React，只输入文档输出几何数据。

## 快速开始

需要 Node.js、pnpm 10、Rust 工具链。已在 Windows + Node 22 + pnpm 10 + Rust 1.100 验证。

```bash
pnpm install
pnpm tauri dev
```

`pnpm tauri dev` 会同时启动 Vite（`http://localhost:1420`）和应用窗口。**不要单独双击 `target/debug/mindmap-lite.exe`**，开发版必须配合 Vite，否则会报 `ERR_CONNECTION_REFUSED`。

生成可独立运行的 release 版（前端已内嵌，双击即用）：

```bash
pnpm tauri build --no-bundle
```

产物在 `src-tauri/target/release/mindmap-lite.exe`。

生成 Windows 安装版（NSIS，当前用户安装，不需要管理员权限）：

```bash
pnpm tauri build
```

产物在 `src-tauri/target/release/bundle/nsis/MindMap Lite_0.3.2_x64-setup.exe`。安装器会写入 `HKCU\Software\MindMapLite`（安装路径 / 版本 / 安装模式），并给 `.xmind` / `.mm` 注册“Open with MindMap Lite”。完成页有一个可勾选的 **“Set MindMap Lite as default for .xmind and .mm”**；不勾选则**不修改系统默认打开程序**。静默安装可用 `setup.exe /S /DEFAULTASSOC` 主动设置默认关联。卸载时会清理这些注册表项；通过“打开方式”启动时会直接载入该文件。

单独校验前端：

```bash
pnpm typecheck   # tsc --noEmit，strict + noUnused
pnpm build       # tsc && vite build
```

## 使用

### 键盘

| 按键 | 作用 |
|---|---|
| `Tab` | 新建子主题并进入编辑 |
| `Enter` / `Shift+Enter` | 在后面 / 前面新建同级 |
| `↑` `↓` | 切换同级节点 |
| `←` / `→` | 回到父节点 / 进入第一个子节点 |
| `F2` 或双击 | 编辑文字 |
| `Delete` | 删除当前节点及子树（根节点受保护） |
| 编辑框内 `Enter` | 确认 |
| 编辑框内 `Shift+Enter` | 换行 |
| 编辑框内 `Esc` | 取消修改 |
| `Esc` | 退出编辑 / 关闭右键菜单 |
| `Ctrl+Z` / `Ctrl+Shift+Z` / `Ctrl+Y` | 撤销 / 重做 |
| `Ctrl+S` / `Ctrl+Shift+S` / `Ctrl+O` | 保存 / 另存为 / 打开 |
| `Ctrl+滚轮` | 缩放画布 |
| 空格 + 拖拽 / 中键拖拽 | 平移画布 |

### 鼠标

1. 单击节点选中，右上角出现 `+`（新建子主题）和 `⋯`（更多操作）。
2. 右键节点打开菜单：新建子主题 / 同级、编辑、折叠展开、删除。根节点上无效项会自动置灰。
3. 所有菜单操作都可撤销，与键盘走同一套命令。
4. 顶部工具栏负责新建、打开、保存、另存为、导出、撤销、重做和缩放比例。

### 保存与导出

- 默认保存为 **XMind `.xmind`**，也可选 **FreeMind / Freeplane `.mm`**；「另存为」或 `Ctrl+Shift+S` 可随时切换格式。已有文件再次保存会直接覆写。
- 打开支持 `.xmind`、`.mm`，以及旧版 `.json`（只读兼容，不再作为保存目标）。`.xmind` 新版读 `content.json`，旧版回退到 `content.xml`；不支持的联系线、标签、样式等元素会在导入时丢弃。
- 编辑内容 500ms 后自动写入本机草稿，下次启动恢复；草稿是内部存储，不暴露给用户文件。
- 导出的是**整张导图**而不是当前视口，四周留 40px 白边；折叠的子树不会出现在结果中。

文件格式：

`.xmind` 是 ZIP 包，核心是 `content.json` 中的主题树：

```json
[
  {
    "id": "sheet-1",
    "class": "sheet",
    "title": "思维导图",
    "rootTopic": {
      "id": "topic-root",
      "title": "中心主题",
      "structureClass": "org.xmind.ui.logic.right",
      "children": {
        "attached": [{ "id": "topic-a", "title": "分支 A" }]
      }
    }
  }
]
```

`.mm` 是 FreeMind / Freeplane 的 XML：

```xml
<?xml version="1.0" encoding="UTF-8"?>
<map version="1.0.1">
  <node TEXT="中心主题">
    <node TEXT="分支 A" />
  </node>
</map>
```

## 项目结构

```
src/
├─ model/           文档类型、id、序列化与校验
├─ commands/        Command 接口、纯文档操作、命令工厂、鼠标/键盘共用动作
├─ store/           Zustand store：doc / 选中 / 编辑 / 视口 / 撤销栈 / 菜单
├─ layout/          文本测量、layout(doc)、视口变换（纯函数）
├─ components/      Toolbar / Canvas / NodeView / EditorOverlay / 右键菜单 / 浮动按钮
├─ hooks/           键盘闭环、画布手势
├─ fileio/          草稿、Tauri 对话框与 fs、.xmind/.mm/.json 编解码、打开保存动作
└─ export/          SVG 序列化、PNG 光栅化、导出动作
src-tauri/          Tauri 2 配置、Rust 入口、capabilities 权限、windows/hooks.nsh 安装器注册表钩子
```

关键约束：节点用「字典 + `rootId`」存储而不是嵌套 `children` 树；所有修改树的动作都封装成命令；SVG 只消费 `LayoutResult` 的几何数据；文本用 `<text>/<tspan>`，编辑态用 HTML `textarea` overlay。

## 许可证

[MIT](LICENSE)
