# 吉林大学前卫南区 · 三维校园共建计划

JLU South Campus 3D — an unofficial, community-maintained Blender reconstruction.

> 当前版本 F91（2026-12-31），是可编辑、可漫游的夏季校园初级模型，不是精确测绘成果，不代表吉林大学官方项目。现有模型仍有误差和粗糙区域，欢迎所有愿意帮忙的同学、建模爱好者共同完善。

本改进版发起人及维护者：**王子阳（[@wzysgsg6](https://github.com/wzysgsg6)）**；联系邮箱：**wangyao26@mails.jlu.edu.cn**。

原始校园模型与美术：张凯玄（[@ZhangKX5522](https://github.com/ZhangKX5522)），源自 [JLU Campus Blender](https://github.com/ZhangKX5522/JLU-Campus-Blender)，感谢其开源工作。改进版增加分区漫游、局部建筑及植被细化、材质与通行校验、动停一致性修复；不将上游成果据为己有。

## 体验和编辑

- [F91 预发行下载页](https://github.com/wzysgsg6/JLU-South-Campus-3D/releases/tag/v0.1-f91)：可编辑模型已全部发布。下载 `F91-campus-small.7z.001` 至 `.030` 全部30卷及 `F91-campus-small-SHA256SUMS.txt`、`F91-campus-small-RESTORE.md`，放到同一目录；用 7-Zip 打开第一卷即可解压 `F91-campus-public.blend`（工程、分卷 SHA-256 已核验）。使用 Blender 5.3.1 或兼容版本打开，建议先另存副本，不执行不明脚本。普通电脑可先查看视口，最终渲染请根据设备资源调节。原工程使用 CPU 四线程 Cycles。
- `F91-offline-walk.zip`：完整解压后打开 `F91_K区近景/00_近景漫游.html`。WASD 移动、拖动转向、F 切换飞行，右上角切换近景。保留解压后的文件夹结构。
- `src/` 是本轮近景开发的部分原始脚本，依赖历史工作目录和生成缓冲，不保证独立一键重建；可编辑 Blender 文件是本版的主要协作基线。

## 当前成果和不足

- 11 个片区、6,422 株模型树位；115 个站点实际浏览测试，541.63 米连续通行测试。八个同机位动停画面经测试一致。以上是有限的模型内测试，不是线下测绘。
- 全区可探索；东门、晏湖长楼附近细节较丰富。远景、建筑后侧、室内、窗框、树种、草地、湖岸及反光仍有估形与简模。
- 校园景观统一为夏季成叶期；春秋冬以后单独制作，不混用景观时相。

## 欢迎贡献

请先查看 [贡献指南](CONTRIBUTING.md)、[社区行为准则](CODE_OF_CONDUCT.md)、[授权说明](LICENSING.md) 与 [补拍和修正方向](docs/ROADMAP.md)。模型准确性优先于电影级光影。你可以提出 Issue、提交 Pull Request 或独立派生项目，同时保留原始作者与本改进版署名、注明自己的修改。

校方名称、标识及第三方照片的权利仍归相应权利人；项目不代表学校，不公开私人资料或未获授权的照片。

## 模型预览

![F42早期试帧，用于说明当前模型风格，非F91最终画面](docs/preview.png)
