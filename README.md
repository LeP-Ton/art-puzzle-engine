# Art Puzzle Engine · 名画解谜引擎

在名画里寻物、推理和拼图。每个画卷有独立入口、玩法与存档。

[在线画廊](https://lep-ton.github.io/art-puzzle-engine/) · [GitHub 仓库](https://github.com/LeP-Ton/art-puzzle-engine)

## 画卷

| 子项目 | Pages 子路径 | 玩法与状态 |
| --- | --- | --- |
| 清明上河图 · 卷一 | `qingming-vol-1/` | 画中寻物，可游玩 |
| 清明上河图 · 卷二 | `qingming-vol-2/` | 线索推理，筹备中 |
| 清明上河图 · 卷三 | `qingming-vol-3/` | 画片拼合，筹备中 |
| 姑苏繁华图 | `gusu-prosperity/` | 路线探索，筹备中 |

卷一《汴京寻物》保留虹桥春市、汴河舟楫、城郭烟火三景，合计十四处寻物点与十七条百科。支持原图拖拽缩放、`1:1` 查看、长览、图鉴、提示和键盘操作。原版存档继续从同一浏览器读取。

## 本地运行

使用 Node.js 20 或更新版本。项目采用原生 HTML、CSS 和 JavaScript，依赖安装步骤可省略。

```sh
node server.mjs
```

默认打开 [本地画廊](http://127.0.0.1:4173/)。服务启动时组装与线上同结构的静态目录，修改源码后重启即可预览。配乐、音效和浏览器模块通过 HTTP 加载。

```sh
npm test
node scripts/build-pages.mjs
```

打包命令打印成品目录。可附加一个空目录作为输出路径，并用 `node server.mjs <成品目录>` 预览该成品。

## 单仓库结构

- `apps/gallery/` 保存根画廊、占位页模板和样式。
- `apps/<子项目名>/project.json` 定义标题、卷名、玩法、简介、排序与发布状态。每个可游玩的子项目在自己的 `public/` 中保存页面入口、玩法和素材。
- `packages/engine/` 提供原图坐标下的画卷浏览、按项目存档和音频控制。子项目可以按需调用引擎，自行决定玩法状态与界面。
- `scripts/build-pages.mjs` 扫描子项目清单并生成画廊链接及部署目录。根画廊在站点根路径，公共引擎在 `engine/`，画卷在与其目录同名的路径下。

新增画卷时，可复用现有项目的 `project.json` 结构。设为 `planned` 时会自动生成带玩法简介的筹备页。设为 `playable` 时发布该项目的 `public/index.html` 和其余公开文件。浏览器模块可通过相对路径导入，例如 `../engine/scroll-view.js`，需存档的玩法可用 `createProgressStore` 创建项目独立的存储键。

## 卷一画卷与音频

卷一主画卷和长览直接使用用户提供的原始 JPG，尺寸为 **38414 × 1800**，大小为 **18,637,705 字节**。源文件保留原有的 JPG 编码，小地图使用全卷缩略图，画廊封面使用虹桥局部。 [卷一图像资料](#图像资料)

右上角“听汴京”提供六首《汴京六景》配乐、七种动作音效与独立音量。配乐需主动开启，音效在首次操作后解锁。偏好按浏览器保存，切到后台时暂停。六首曲目采用琴、箫、筝、琵琶、笙的合成音色，旋律和编曲均为原创。

乐谱保存在 `scripts/scores/`，可通过 `node scripts/compose-score-a.mjs` 和 `node scripts/compose-score-b.mjs` 重新生成。离线音频制作使用 Python、NumPy 和 FFmpeg。

```sh
node scripts/render-sfx.mjs
python scripts/render-music.py --out /绝对路径/music-masters
node scripts/encode-music.mjs --ffmpeg /绝对路径/ffmpeg --masters /绝对路径/music-masters
```

成品配乐为 48 kHz 双声道、192 kbps MP3，音效为 48 kHz 双声道、24 bit WAV。成品清单记录时长、响度、峰值和 SHA256，供发布时核对。制作母带来自离线输出目录。

### 图像资料

主画卷使用用户提供的图像，物件点位经局部核对。青瓷参照图为國立故宮博物院的南宋十三世纪“龍泉窯 青瓷蓮瓣紋碗”，授权为 CC BY 4.0，用于延伸鉴赏。 [馆藏资料](https://digitalarchive.npm.gov.tw/Collection/Detail/23?dep=U)

## 发布与维护

`main` 的应用、公共引擎或 Pages 构建变更会触发“部署 Art Puzzle Engine”工作流。工作流检查脚本与素材，组装各个画卷并部署到 GitHub Pages，同时把指定的历史快照放在 `preview/`。也可以在 Actions 中手动发布。

项目规范和需求记录见 [AGENTS.md](AGENTS.md) 与 [项目文档索引](.agentdocs/index.md)。
