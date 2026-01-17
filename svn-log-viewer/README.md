# SVN 日志查看器

一个现代化的网页应用，通过本地 SVN 命令行工具查看和分析 SVN 仓库日志。支持通过 URL 直接获取指定日期范围的日志记录。

## 功能特性

- 🖥️ **本地命令执行**: 直接使用本地 SVN 命令行工具，无需额外配置
- 📅 **日期范围查询**: 指定起始日期，获取该日期到最新的日志
- 🔍 **搜索功能**: 可搜索版本号、作者、提交说明和文件路径
- 👥 **作者过滤**: 按作者筛选提交记录
- 📊 **统计信息**: 显示总提交数、作者数和日期范围
- 🎨 **美观界面**: 现代化的界面设计，类似 SVN 官方查看器
- 💾 **设置保存**: 自动保存 SVN 路径和仓库 URL

## 快速开始

### 1. 查找 SVN 可执行文件路径

在命令行中执行以下命令查找 SVN 路径：

```bash
where svn
```

常见路径：
- TortoiseSVN: `C:\Program Files\TortoiseSVN\bin\svn.exe`
- SlikSvn: `C:\Program Files\SlikSvn\bin\svn.exe`
- CollabNet: `C:\Program Files\CollabNet\Subversion Client\svn.exe`

### 2. 安装依赖并启动服务

```bash
cd svn-log-viewer
npm install
npm start
```

服务将运行在 `http://localhost:3000`

### 3. 打开网页配置

直接在浏览器中打开 `index.html` 文件，然后配置：

- **SVN 可执行文件路径**: 输入步骤1找到的路径，例如 `C:\Program Files\TortoiseSVN\bin\svn.exe`
- **SVN 仓库 URL**: 输入 SVN 仓库地址，例如 `https://116.236.237.38:22443/svn/emer/client`
- **起始日期**: 选择要查询的起始日期（将获取该日期到最新的日志）
- 点击 "📥 获取日志" 按钮开始获取

### 4. 首次认证（如需要）

如果 SVN 仓库需要认证，先在命令行执行一次 SVN 命令：

```bash
"C:\Program Files\TortoiseSVN\bin\svn.exe" log https://116.236.237.38:22443/svn/emer/client -r "{2026-01-01}:HEAD" -v
```

输入用户名和密码后，凭证会被缓存，网页就可以正常使用了。

## 使用示例

### 查询最近30天的日志

1. 起始日期选择30天前的日期
2. 点击 "获取日志"

### 查询特定日期后的日志

例如查询 2026-01-01 之后的所有日志：
1. 起始日期选择 `2026-01-01`
2. 点击 "获取日志"

### 搜索特定作者的提交

1. 获取日志后，在搜索框输入作者名
2. 或使用下拉框选择作者

### 查看文件变更历史

1. 获取日志后，在搜索框输入文件路径
2. 查看所有与该文件相关的提交

## 文件结构

```
svn-log-viewer/
├── index.html          # 主页面
├── style.css           # 样式文件
├── app.js              # 前端核心逻辑
├── svn-server.js       # 本地命令执行服务
├── package.json        # Node.js 依赖配置
└── README.md           # 说明文档
```

## 技术栈

### 前端
- 纯 HTML5 + CSS3 + JavaScript (ES6+)
- 无依赖第三方库
- 响应式设计，支持移动端

### 后端（本地命令执行服务）
- Node.js + Express
- CORS 支持
- 本地 SVN 命令行工具集成

## 浏览器兼容性

- Chrome/Edge (推荐)
- Firefox
- Safari
- Opera

需要支持 Fetch API 和 ES6+ 的现代浏览器。

## 常见问题

### Q: 为什么需要本地命令执行服务？

A: 由于浏览器的安全限制，网页无法直接执行系统命令。本地命令执行服务作为一个轻量级的后端服务，负责执行本地 SVN 命令并返回结果给前端。

### Q: 如何找到 SVN 可执行文件？

A: 在 Windows 命令行中执行 `where svn`，会显示 SVN 可执行文件的完整路径。如果没有安装 SVN 命令行工具，可以安装 TortoiseSVN（包含命令行工具）。

### Q: SVN 命令服务安全吗？

A: 服务运行在本地 (localhost)，仅用于执行 SVN 命令。SVN 凭证由 SVN 命令行工具管理，不会被服务存储。

### Q: 如何处理 SVN 认证？

A: 首次访问需要认证的 SVN 仓库时，建议先在命令行执行一次 SVN 命令来缓存凭证。输入用户名和密码后，凭证会被缓存，后续的请求就可以正常使用。

### Q: 支持多大的日志量？

A: 建议单次查询不超过 1000 条提交记录。过大的日志量可能导致浏览器性能问题。

### Q: 如何修改默认端口？

A: 编辑 `svn-server.js` 文件，修改 `PORT` 变量：

```javascript
const PORT = 8080; // 改为你想要的端口
```

然后同步修改 `app.js` 中的 `commandUrl`。

### Q: 如何修改默认日期范围？

A: 编辑 `app.js` 文件，找到 `loadSavedSettings()` 方法，修改默认日期：

```javascript
// 设置默认日期为30天前
const defaultDate = new Date();
defaultDate.setDate(defaultDate.getDate() - 30); // 修改这里的数字
this.startDateInput.value = this.formatDateShort(defaultDate);
```

### Q: 命令行参考格式是什么？

A: 完整的 SVN 命令格式如下：

```bash
svn log -r "{2026-01-01}:HEAD" -v https://116.236.237.38:22443/svn/emer/client
```

本工具会自动构建类似的命令。

## API 接口

### POST /svn-log

获取 SVN 日志

**请求体:**

```json
{
  "svnPath": "C:\\Program Files\\TortoiseSVN\\bin\\svn.exe",
  "url": "https://116.236.237.38:22443/svn/emer/client",
  "dateRange": "2026-01-01",
  "verbose": true
}
```

**响应:**

```json
{
  "success": true,
  "log": "------------------------------------------------------------------------\nr123 | author | ...",
  "url": "https://116.236.237.38:22443/svn/emer/client",
  "size": 12345
}
```

### GET /health

健康检查

**响应:**

```json
{
  "status": "ok",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "service": "SVN Local Command Service"
}
```

### GET /

服务信息

**响应:**

```json
{
  "name": "SVN 本地命令执行服务",
  "version": "1.0.0",
  "description": "通过本地 SVN 命令行工具获取日志",
  "endpoints": {
    "/svn-log": "POST - 获取SVN日志",
    "/health": "GET - 健康检查"
  }
}
```

## 特色功能

### 实时搜索
- 输入即时过滤
- 支持多关键词搜索
- 搜索范围广（版本号、作者、日期、说明、路径）

### 作者统计
- 显示每个作者的提交次数
- 点击侧边栏作者名快速过滤
- 按提交数量自动排序

### 路径变更展示
- 用颜色区分文件操作类型
  - 🟢 绿色: 添加 (A)
  - 🟠 橙色: 修改 (M)
  - 🔴 红色: 删除 (D)
- 支持长路径自动换行

### 设置持久化
- 自动保存 SVN 路径和仓库 URL
- 下次打开自动填充

## 注意事项

1. 确保系统已安装 SVN 命令行工具
2. SVN 命令服务仅运行在本地，不应暴露到公网
3. 定期更新依赖包以修复安全漏洞
4. 首次访问私有 SVN 仓库需要在命令行中进行认证
5. 大量日志查询可能需要较长时间，请耐心等待

## 更新日志

### v2.0.0 (2025-01-13)
- ✨ 支持通过本地 SVN 命令行工具获取日志
- ✨ 添加日期范围查询功能
- ✨ 可配置 SVN 可执行文件路径
- ✨ 自动保存配置到本地存储
- 🎨 优化界面设计
- ⚡ 添加加载动画

### v1.0.0 (2024-01-15)
- 首次发布
- 支持本地日志文件解析
- 添加搜索和过滤功能
- 添加统计信息展示

## 许可证

MIT License

## 贡献

欢迎提交问题和改进建议！
