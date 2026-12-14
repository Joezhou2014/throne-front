# 王座前线 · Throne Front

一个可直接在浏览器里玩的单页 RTS 塔防游戏。无需安装、无需账号，打开 GitHub Pages 即可开局。

## 在线试玩

- 仓库：<https://github.com/Joezhou2014/throne-front>
- GitHub Pages：<https://joezhou2014.github.io/throne-front/>

## 玩法简介

- 3 张地图：单门、双门、三门
- 5 档难度：普通、困难、噩梦、深渊、炼狱
- 40 波敌人，含精英、Boss、空袭、天气与地形机制
- 建造、升级、出售、修理、批量选择、快捷键操作
- 极限难度下包含空袭与精英机制，考验运营节奏

## 高级塔技能

特殊塔升到 4/5 级后会解锁专属技能，技能特效与音效均取自 Warcraft III 原版素材：

- 奥术塔：法力燃烧 / 法力灼烧
- 冰霜塔：霜冻新星 / 极寒新星
- 雷暴塔：连锁闪电 / 狂暴闪电
- 巨石塔：震荡波 / 大地裂震
- 烈焰塔：烈焰风暴 / 焚天火柱
- 能量塔：过载聚焦 / 湮灭光束
- 死亡塔：死亡之云 / 凋零领域

## 本地运行

1. 克隆仓库
2. 直接用浏览器打开 `index.html`，或启动任意静态服务器
3. 例如：`python -m http.server 8080`
4. 访问 `http://localhost:8080`

## 目录结构

- `index.html`：游戏入口
- `js/`：核心逻辑、地图、难度、UI、音效、空袭
- `assets/`：单位、塔、地形、图标、特效、音效
- `shots/`：游戏截图
- `browser-smoke*.js`：可选的浏览器冒烟测试脚本

## 支持作者与反馈

想支持作者，可以点一个 Star；有反馈、想法或合作，欢迎直接联系：

- 邮箱：davidchow2014@163.com

## 说明

本项目为非商业的学习与娱乐项目。
游戏中的 Warcraft III 风格素材仅用于个人学习与展示，相关版权归 Blizzard Entertainment 所有。
本项目与 Blizzard Entertainment 无关联，也不代表其官方立场。



