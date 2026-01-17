/**
 * SVN 本地命令执行服务
 *
 * 提供HTTP接口，通过本地 SVN 命令行工具获取日志
 *
 * 安装依赖:
 * npm install express cors body-parser
 *
 * 运行:
 * node svn-server.js
 *
 * 默认运行在: http://localhost:3000
 */

const express = require('express');
const { exec, execSync } = require('child_process');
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

// SVN 日志接口
app.post('/svn-log', (req, res) => {
    const { url, dateRange, verbose = false } = req.body;

    if (!url) {
        return res.status(400).json({ error: '缺少 SVN URL' });
    }

    // 生成缓存文件名（基于URL和日期范围）
    const cacheKey = Buffer.from(url + (dateRange || '')).toString('base64').replace(/[^a-zA-Z0-9]/g, '').substring(0, 50);
    const tempDir = os.tmpdir();
    const cacheFile = path.join(tempDir, `svn-log-${cacheKey}.txt`);

    // 构建 SVN 命令（直接使用 svn 命令）
    let command = `svn log "${url}"`;

    if (dateRange) {
        command += ` -r "{${dateRange}}:HEAD"`;
    }

    if (verbose) {
        command += ' -v';
    }

    // Windows 下使用不同的命令
    const isWindows = os.platform() === 'win32';
    const readCommand = isWindows ? `type` : `cat`;
    const fullCommand = `${command} > "${cacheFile}" && ${readCommand} "${cacheFile}"`;

    console.log('[' + new Date().toISOString() + '] 平台:', os.platform());
    console.log('[' + new Date().toISOString() + '] 执行命令:', command);
    console.log('[' + new Date().toISOString() + '] 完整命令:', fullCommand);
    console.log('[' + new Date().toISOString() + '] 缓存文件:', cacheFile);
    console.log('[' + new Date().toISOString() + '] 临时目录:', tempDir);

    // 执行 SVN 命令
    exec(fullCommand, {
        encoding: 'binary', // 使用二进制模式读取
        maxBuffer: 50 * 1024 * 1024, // 50MB
        timeout: 300000, // 5分钟超时
        shell: true,
        env: process.env, // 继承环境变量，确保 PATH 可用
        cwd: tempDir // 在临时目录中执行
    }, (error, stdout, stderr) => {
        if (error) {
            console.error('[' + new Date().toISOString() + '] SVN 命令执行失败:', error.message);
            console.error('[' + new Date().toISOString() + '] 错误代码:', error.code);
            console.error('[' + new Date().toISOString() + '] 错误详情:', stderr);

            return res.status(500).json({
                error: `获取日志失败: ${error.message}`,
                details: stderr,
                command: command,
                code: error.code,
                cacheFile: cacheFile
            });
        }

        // 在 Windows 上，SVN 输出可能是 GBK 编码，需要转换为 UTF-8
        let logContent;
        if (isWindows) {
            try {
                // 尝试从文件读取并转换编码
                const buffer = fs.readFileSync(cacheFile);
                // 尝试 GBK 编码（Windows 中文系统常见编码）
                const iconv = require('iconv-lite');
                logContent = iconv.decode(buffer, 'GBK');
            } catch (err) {
                // 如果 iconv-lite 不可用，尝试直接从缓存文件读取
                try {
                    logContent = fs.readFileSync(cacheFile, 'utf8');
                } catch (readErr) {
                    // 最后尝试使用 stdout
                    logContent = Buffer.from(stdout, 'binary').toString('utf8');
                }
            }
        } else {
            logContent = Buffer.from(stdout, 'binary').toString('utf8');
        }

        console.log('[' + new Date().toISOString() + '] 成功获取日志，长度:', logContent.length);

        res.json({
            success: true,
            log: logContent,
            url: url,
            size: logContent.length
        });
    });
});

// 测试接口 - 测试 SVN 命令是否可用
app.get('/test-svn', (req, res) => {
    const testCommand = 'svn --version';

    console.log('[' + new Date().toISOString() + '] 测试 SVN 命令:', testCommand);

    exec(testCommand, {
        encoding: 'utf8',
        shell: true,
        env: process.env
    }, (error, stdout, stderr) => {
        if (error) {
            console.error('SVN 命令不可用:', error.message);
            return res.status(500).json({
                error: 'SVN 命令不可用',
                details: error.message,
                stderr: stderr
            });
        }

        console.log('SVN 版本信息:', stdout);

        res.json({
            success: true,
            message: 'SVN 命令可用',
            version: stdout.trim(),
            path: process.env.PATH
        });
    });
});

// 健康检查接口
app.get('/health', (req, res) => {
    res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        service: 'SVN Local Command Service'
    });
});

// 根路径信息
app.get('/', (req, res) => {
    res.json({
        name: 'SVN 本地命令执行服务',
        version: '1.0.0',
        description: '通过本地 SVN 命令行工具获取日志',
        endpoints: {
            '/svn-log': 'POST - 获取SVN日志',
            '/health': 'GET - 健康检查'
        }
    });
});

// 启动服务器
app.listen(PORT, () => {
    console.log('='.repeat(60));
    console.log(`SVN 本地命令执行服务已启动`);
    console.log(`服务地址: http://localhost:${PORT}`);
    console.log('='.repeat(60));
    console.log('使用方法:');
    console.log('1. 在网页中配置 SVN 可执行文件的完整路径');
    console.log('2. 输入 SVN 仓库 URL 和日期范围');
    console.log('3. 点击"获取日志"按钮');
    console.log('');
    console.log('常见 SVN 可执行文件路径:');
    console.log('- TortoiseSVN: C:\\Program Files\\TortoiseSVN\\bin\\svn.exe');
    console.log('- SlikSvn: C:\\Program Files\\SlikSvn\\bin\\svn.exe');
    console.log('- CollabNet: C:\\Program Files\\CollabNet\\Subversion Client\\svn.exe');
    console.log('');
    console.log('提示: 使用 "where svn" 命令查找 SVN 路径');
    console.log('='.repeat(60));
});
