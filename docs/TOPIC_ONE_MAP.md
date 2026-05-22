# 课题一地图模块

## 模块入口

- 中文路由：`/zh/topic-one`
- 英文路由：`/en/topic-one`
- 导航名称：中文 `课题一`，英文 `Topic One`
- 页面目标：在站点导航栏下全屏展示地图，不使用正文卡片，不显示 footer 和 AI 浮窗。

## 地图样式映射

- 2D 矢量图：`https://livablecitylab.hkust-gz.edu.cn/styles/OSM%20OpenMapTiles/style.json`
- 3D 地形图：`https://livablecitylab.hkust-gz.edu.cn/styles/demrender/style.json`

3D 初始视角对齐用户提供的 `test.html` 效果：

- `center: [113.5, 23.4]`
- `zoom: 10`
- `pitch: 45`
- `bearing: -17.6`

## 就绪状态策略

`课题一` 不再用 `map.isStyleLoaded()` 作为用户界面从“地图切换中...”变为“地图已就绪”的唯一条件。

原因是远程 3D 样式中的 sprite 或图片请求可能失败，也可能长时间 pending。此时 MapLibre 的画面已经渲染并可交互，但 `isStyleLoaded()` 仍可能不返回 `true`，会导致界面一直停留在“地图切换中...”。

当前实现把“就绪”定义为地图已经进入可渲染、可交互状态：

- `load` 事件触发时调用 `markMapReady(...)`
- `styledata` 事件触发时调用 `markMapReady(...)`
- 首个 `render` 事件触发时调用 `markMapReady(...)`
- sprite、图片格式和图片加载类错误作为非阻塞错误处理，不显示失败遮罩
- 只有在样式尚未进入可用状态前出现关键错误，才进入 `error` 状态

这保证了 3D 地形图即使存在远程资源延迟，也不会因为非关键资源阻塞状态切换。

正常就绪后不显示“地图已就绪”胶囊；仅在加载、切换或错误时显示状态提示。

## 交互与性能

- 页面只创建一个 MapLibre 实例，2D/3D 按钮切换通过 `map.setStyle(...)` 完成。
- 切换前记录当前中心点、缩放级别、方位角和俯仰角。
- 2D 模式关闭 terrain，视角恢复为 `pitch: 0` 和 `bearing: 0`。
- 3D 模式启用 terrain，并恢复到测试文件对应视角。
- 启用滚轮缩放、拖拽、旋转、双击缩放、触摸缩放旋转和键盘控制。
- 3D 模式下额外提供滚轮缩放兜底处理，避免远程地形样式在部分浏览器中滚轮无响应。
- 限制 3D 模式像素比和最大缩放级别，减少缩放时的瓦片与地形重算压力。

## 目录结构

```text
app/
  [lang]/
    topic-one/
      page.tsx
components/
  topic-one-map.tsx
app/
  layout.tsx
  globals.css
components/
  site-shell.tsx
lib/
  site.ts
docs/
  TOPIC_ONE_MAP.md
package.json
package-lock.json
```

## 验证命令

```powershell
npm run typecheck
npm run build:app
```

验证页面：

```text
http://localhost:3000/zh/topic-one
http://localhost:3000/en/topic-one
```
