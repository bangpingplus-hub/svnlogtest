/**
 * SVN 代理服务器
 *
 * 由于浏览器的 CORS 限制，需要通过代理服务器访问 SVN 仓库
 *
 * 安装依赖:
 * npm install express cors body-parser
 *
 * 运行:
 * node proxy-server.js
 *
 * 默认运行在: http://localhost:8080
 */

const express = require('express');
const { exec } = require('child_process');
const cors = require('cors');
const bodyParser = require('body-parser');

const app = express();
const PORT = 8080;

// 中间件
app.use(cors());
app.use(bodyParser.json());

// SVN 日志接口
app.post('/svn/log', (req, res) => {
    const { url, dateRange, verbose = false } = req.body;

    if (!url) {
        return res.status(400).json({ error: '缺少 SVN URL' });
    }

    // 构建 SVN 命令
    let command = `svn log ${url}`;

    if (dateRange) {
        command += ` -r "${dateRange}"`;
    }

    if (verbose) {
        command += ' -v';
    }

    console.log('执行命令:', command);

    // 执行 SVN 命令
    exec(command, { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 }, (error, stdout, stderr) => {
        if (error) {
            console.error('SVN 命令执行失败:', error);
            return res.status(500).json({
                error: `获取日志失败: ${error.message}`,
                details: stderr
            });
        }

        res.json({
            success: true,
            log: stdout,
            url: url,
            dateRange: dateRange
        });
    });
});

// 健康检查接口
app.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 启动服务器
app.listen(PORT, () => {
    console.log(`SVN 代理服务器运行在 http://localhost:${PORT}`);
    console.log('使用方法:');
    console.log('1. 确保已安装 SVN 命令行工具');
    console.log('2. 在网页中配置代理服务器地址: http://localhost:8080');
    console.log('3. 输入 SVN URL 和日期范围，点击"获取日志"');
    console.log('');
    console.log('注意: 首次访问 SVN 仓库可能需要先在命令行中执行一次 svn 命令来缓存凭证');
});
