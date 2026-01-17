/**
 * SVN 日志服务器 - 使用 BAT 脚本版本（Windows 专用）
 *
 * 这个版本使用 BAT 脚本来执行 SVN 命令，避免 Node.js 环境变量问题
 */

const express = require('express');
const { exec } = require('child_process');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const os = require('os');
const fs = require('fs');

const app = express();
const PORT = 3000;

// 中间件
app.use(cors());
app.use(bodyParser.json({ limit: '50mb' }));
app.use(bodyParser.urlencoded({ extended: true, limit: '50mb' }));

// 确保 BAT 脚本存在
const batScriptPath = path.join(__dirname, 'svn-log.bat');
if (!fs.existsSync(batScriptPath)) {
    console.error('错误: 找不到 svn-log.bat 文件');
    console.error('请确保 svn-log.bat 文件存在于:', batScriptPath);
}

// SVN 日志接口
app.post('/svn-log', (req, res) => {
    const { url, dateRange, verbose = false } = req.body;

    if (!url) {
        return res.status(400).json({ error: '缺少 SVN URL' });
    }

    // 生成缓存文件名
    const cacheKey = Buffer.from(url + (dateRange || '')).toString('base64').replace(/[^a-zA-Z0-9]/g, '').substring(0, 50);
    const tempDir = os.tmpdir();
    const cacheFile = path.join(tempDir, `svn-log-${cacheKey}.txt`);

    console.log('[' + new Date().toISOString() + '] 接收到日志请求');
    console.log('[' + new Date().toISOString() + '] URL:', url);
    console.log('[' + new Date().toISOString() + '] 日期范围:', dateRange);
    console.log('[' + new Date().toISOString() + '] 缓存文件:', cacheFile);
    console.log('[' + new Date().toISOString() + '] BAT 脚本:', batScriptPath);

    // 使用 BAT 脚本
    const batCommand = `"${batScriptPath}" "${url}" "${dateRange}" "${cacheFile}"`;

    console.log('[' + new Date().toISOString() + '] 执行命令:', batCommand);

    exec(batCommand, {
        encoding: 'utf8',
        maxBuffer: 50 * 1024 * 1024,
        timeout: 300000,
        shell: true,
        env: process.env
    }, (error, stdout, stderr) => {
        if (error) {
            console.error('[' + new Date().toISOString() + '] 执行失败:', error.message);
            console.error('[' + new Date().toISOString() + '] 错误代码:', error.code);
            console.error('[' + new Date().toISOString() + '] stderr:', stderr);

            return res.status(500).json({
                error: `获取日志失败: ${error.message}`,
                details: stderr,
                command: batCommand,
                code: error.code
            });
        }

        console.log('[' + new Date().toISOString() + '] 成功获取日志');
        console.log('[' + new Date().toISOString() + '] 日志长度:', stdout.length);

        res.json({
            success: true,
            log: stdout,
            url: url,
            size: stdout.length
        });
    });
});

// 测试接口
app.get('/test-svn', (req, res) => {
    const testCommand = 'svn --version';

    console.log('[' + new Date().toISOString() + '] 测试 SVN 命令');

    exec(testCommand, {
        encoding: 'utf8',
        shell: true
    }, (error, stdout, stderr) => {
        if (error) {
            console.error('SVN 不可用:', error.message);
            return res.status(500).json({
                error: 'SVN 命令不可用',
                details: error.message
            });
        }

        console.log('SVN 可用');
        res.json({
            success: true,
            version: stdout.trim(),
            env: process.env.PATH
        });
    });
});

// 健康检查
app.get('/health', (req, res) => {
    res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        service: 'SVN Log Service (BAT Version)',
        platform: os.platform(),
        arch: os.arch()
    });
});

// 根路径
app.get('/', (req, res) => {
    res.json({
        name: 'SVN 日志服务 (BAT 版本)',
        version: '1.0.0',
        endpoints: {
            '/svn-log': 'POST - 获取SVN日志',
            '/test-svn': 'GET - 测试SVN命令',
            '/health': 'GET - 健康检查'
        }
    });
});

// 启动服务器
app.listen(PORT, () => {
    console.log('='.repeat(60));
    console.log(`SVN 日志服务已启动 (BAT 版本)`);
    console.log(`服务地址: http://localhost:${PORT}`);
    console.log('='.repeat(60));
    console.log('使用说明:');
    console.log('1. 确保系统已安装 SVN 命令行工具');
    console.log('2. 确保已安装 svn-log.bat 脚本');
    console.log('3. 在网页中输入 SVN URL 和日期');
    console.log('4. 点击"获取日志"按钮');
    console.log('');
    console.log('调试:');
    console.log('- 访问 http://localhost:3000/test-svn 测试 SVN 是否可用');
    console.log('- 查看控制台日志了解详细信息');
    console.log('='.repeat(60));
});
