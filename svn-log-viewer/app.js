// SVN日志查看器主程序
class SVNLogViewer {
    constructor() {
        this.logEntries = [];
        this.filteredEntries = [];
        this.authors = new Map();
        this.isSimpleView = true; // 默认简略展示

        this.initializeElements();
        this.attachEventListeners();
        this.loadSavedSettings();
    }

    initializeElements() {
        this.svnUrlInput = document.getElementById('svnUrl');
        this.startDateInput = document.getElementById('startDate');
        this.fetchBtn = document.getElementById('fetchBtn');
        this.logFileInput = document.getElementById('logFile');
        this.loadFileBtn = document.getElementById('loadFileBtn');
        this.searchInput = document.getElementById('searchInput');
        this.filterAuthor = document.getElementById('filterAuthor');
        this.clearBtn = document.getElementById('clearBtn');
        this.toggleViewBtn = document.getElementById('toggleViewBtn');
        this.copyLogBtn = document.getElementById('copyLogBtn');
        this.copyStatsBtn = document.getElementById('copyStatsBtn');
        this.logEntriesContainer = document.getElementById('logEntries');
        this.welcomeMessage = document.getElementById('welcomeMessage');
        this.noResults = document.getElementById('noResults');
        this.authorList = document.getElementById('authorList');
        this.totalCommitsEl = document.getElementById('totalCommits');
        this.totalAuthorsEl = document.getElementById('totalAuthors');
        this.dateRangeEl = document.getElementById('dateRange');
        this.loadingOverlay = document.getElementById('loadingOverlay');
        this.commandDisplay = document.getElementById('commandDisplay');
        this.commandText = document.getElementById('commandText');
        this.tabBtns = document.querySelectorAll('.tab-btn');
        this.tabContents = document.querySelectorAll('.tab-content');
    }

    attachEventListeners() {
        this.fetchBtn.addEventListener('click', () => this.fetchSVNLog());
        this.loadFileBtn.addEventListener('click', () => this.loadLogFile());
        this.searchInput.addEventListener('input', () => this.filterEntries());
        this.filterAuthor.addEventListener('change', () => this.filterEntries());
        this.clearBtn.addEventListener('click', () => this.clearFilters());
        this.toggleViewBtn.addEventListener('click', () => this.toggleView());
        this.copyLogBtn.addEventListener('click', () => this.copyLogToClipboard());
        this.copyStatsBtn.addEventListener('click', () => this.copyStatsToClipboard());

        // 保存设置
        this.svnUrlInput.addEventListener('change', () => this.saveSettings());

        // 标签页切换
        this.tabBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const tabName = e.target.dataset.tab;
                this.switchTab(tabName);
            });
        });
    }

    loadSavedSettings() {
        const savedUrl = localStorage.getItem('svnUrl');
        if (savedUrl) this.svnUrlInput.value = savedUrl;

        // 设置默认日期为30天前
        const defaultDate = new Date();
        defaultDate.setDate(defaultDate.getDate() - 30);
        this.startDateInput.value = this.formatDateShort(defaultDate);
    }

    saveSettings() {
        localStorage.setItem('svnUrl', this.svnUrlInput.value);
    }

    switchTab(tabName) {
        // 更新标签按钮状态
        this.tabBtns.forEach(btn => {
            if (btn.dataset.tab === tabName) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });

        // 更新标签内容显示
        this.tabContents.forEach(content => {
            if (content.id === `${tabName}Tab`) {
                content.classList.add('active');
            } else {
                content.classList.remove('active');
            }
        });

        // 隐藏或显示命令显示
        if (tabName === 'file') {
            this.commandDisplay.style.display = 'none';
        }
    }

    async loadLogFile() {
        const file = this.logFileInput.files[0];

        if (!file) {
            alert('请选择日志文件');
            return;
        }

        // 显示加载状态
        this.loadingOverlay.style.display = 'flex';
        this.loadFileBtn.disabled = true;

        try {
            // 读取文件内容
            const logContent = await this.readFileContent(file);

            // 解析日志
            this.parseSVNLog(logContent);

            // 隐藏命令显示
            this.commandDisplay.style.display = 'none';

        } catch (error) {
            console.error('读取文件失败:', error);
            alert(`读取文件失败: ${error.message}`);
        } finally {
            this.loadingOverlay.style.display = 'none';
            this.loadFileBtn.disabled = false;
        }
    }

    readFileContent(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();

            reader.onload = (e) => {
                resolve(e.target.result);
            };

            reader.onerror = () => {
                reject(new Error('文件读取失败'));
            };

            // 使用 UTF-8 编码读取，支持中文
            reader.readAsText(file, 'UTF-8');
        });
    }

    async fetchSVNLog() {
        const svnUrl = this.svnUrlInput.value.trim();
        const startDate = this.startDateInput.value;
        const commandUrl = 'http://localhost:3000/svn-log';

        // 验证输入
        if (!svnUrl) {
            alert('请输入SVN仓库URL');
            return;
        }

        if (!startDate) {
            alert('请选择起始日期');
            return;
        }

        // 构建并显示命令
        const command = `svn log -r "{${startDate}}:HEAD" -v "${svnUrl}"`;
        this.commandText.textContent = command;
        this.commandDisplay.style.display = 'block';

        // 显示加载状态
        this.loadingOverlay.style.display = 'flex';
        this.fetchBtn.disabled = true;

        try {
            // 通过SVN命令服务获取日志
            const logContent = await this.fetchLogViaCommand(svnUrl, startDate, commandUrl);

            // 解析日志
            this.parseSVNLog(logContent);

            // 保存设置
            this.saveSettings();

        } catch (error) {
            console.error('获取日志失败:', error);
            alert(`获取日志失败: ${error.message}\n\n请检查:\n1. SVN URL是否正确\n2. SVN命令服务是否运行\n3. 系统是否已安装SVN命令行工具`);
        } finally {
            this.loadingOverlay.style.display = 'none';
            this.fetchBtn.disabled = false;
        }
    }

    async fetchLogViaCommand(svnUrl, startDate, commandUrl) {
        const response = await fetch(commandUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                url: svnUrl,
                dateRange: startDate,
                verbose: true
            })
        });

        if (!response.ok) {
            throw new Error(`SVN命令服务错误: ${response.status} ${response.statusText}`);
        }

        const data = await response.json();

        if (data.error) {
            throw new Error(data.error);
        }

        return data.log;
    }

    parseSVNLog(content) {
        this.logEntries = [];
        this.authors.clear();

        // SVN日志格式解析
        // 标准格式:
        // ------------------------------------------------------------------------
        // r1 | author | date | num lines
        // message
        // ------------------------------------------------------------------------
        // (optional paths)

        const lines = content.split('\n');
        let currentEntry = null;
        let inMessage = false;
        let messageLines = [];

        for (let i = 0; i < lines.length; i++) {
            const line = lines[i].trim();

            // 检测新的日志条目开始
            if (line.match(/^r\d+\s*\|/)) {
                // 保存上一个条目
                if (currentEntry) {
                    currentEntry.message = messageLines.join('\n').trim();
                    this.logEntries.push(currentEntry);
                }

                // 解析新条目标题
                const parts = line.split('|').map(p => p.trim());
                if (parts.length >= 3) {
                    const revision = parts[0];
                    const author = parts[1];
                    const dateStr = parts[2];

                    currentEntry = {
                        revision: revision,
                        author: author,
                        date: this.parseDate(dateStr),
                        dateStr: dateStr,
                        message: '',
                        paths: []
                    };

                    // 统计作者
                    if (!this.authors.has(author)) {
                        this.authors.set(author, 0);
                    }
                    this.authors.set(author, this.authors.get(author) + 1);

                    inMessage = true;
                    messageLines = [];
                }
            } else if (inMessage && line === '------------------------------------------------------------------------') {
                // 消息结束，可能后面跟着路径信息
                inMessage = false;
            } else if (inMessage) {
                messageLines.push(lines[i]); // 保留原始格式和缩进
            } else if (currentEntry && line.match(/^[A-Z]\s+/)) {
                // 解析路径变更
                // 格式: A /path/to/file (from /path/from/file:revision)
                const actionMatch = line.match(/^([A-Z])\s+(.+)$/);
                if (actionMatch) {
                    const action = actionMatch[1];
                    const path = actionMatch[2];

                    currentEntry.paths.push({
                        action: action,
                        path: path,
                        type: this.getActionType(action)
                    });
                }
            }
        }

        // 保存最后一个条目
        if (currentEntry) {
            currentEntry.message = messageLines.join('\n').trim();
            this.logEntries.push(currentEntry);
        }

        // 反转数组，使版本号倒序显示（最新的在前）
        this.logEntries.reverse();

        this.filteredEntries = [...this.logEntries];
        this.updateUI();
    }

    parseDate(dateStr) {
        // SVN日期格式: 2024-01-15 14:30:25 +0800 (Tue, 15 Jan 2024)
        try {
            // 提取日期时间部分
            const dateTimeMatch = dateStr.match(/(\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}:\d{2})/);
            if (dateTimeMatch) {
                return new Date(dateTimeMatch[1]);
            }
            return new Date(dateStr);
        } catch (e) {
            return new Date();
        }
    }

    getActionType(action) {
        const types = {
            'A': 'added',      // 添加
            'D': 'deleted',    // 删除
            'M': 'changed',    // 修改
            'R': 'changed',    // 替换
            'E': 'changed'     // 合并
        };
        return types[action] || 'changed';
    }

    updateUI() {
        // 隐藏欢迎信息
        this.welcomeMessage.style.display = 'none';

        // 更新统计信息
        this.totalCommitsEl.textContent = this.logEntries.length;
        this.totalAuthorsEl.textContent = this.authors.size;

        if (this.logEntries.length > 0) {
            const firstDate = this.logEntries[this.logEntries.length - 1].date;
            const lastDate = this.logEntries[0].date;
            this.dateRangeEl.textContent = `${this.formatDateShort(firstDate)} - ${this.formatDateShort(lastDate)}`;
        }

        // 更新作者列表
        this.updateAuthorList();

        // 显示日志条目
        this.displayEntries();
    }

    updateAuthorList() {
        this.filterAuthor.innerHTML = '<option value="">所有作者</option>';

        const sortedAuthors = Array.from(this.authors.entries())
            .sort((a, b) => b[1] - a[1]);

        this.authorList.innerHTML = '';

        sortedAuthors.forEach(([author, count]) => {
            // 添加到过滤下拉框
            const option = document.createElement('option');
            option.value = author;
            option.textContent = `${author} (${count})`;
            this.filterAuthor.appendChild(option);

            // 添加到侧边栏列表
            const item = document.createElement('div');
            item.className = 'author-item';
            item.innerHTML = `
                <div class="author-name">${this.escapeHtml(author)}</div>
                <div class="author-commits">${count} 次提交</div>
            `;
            item.addEventListener('click', () => {
                this.filterAuthor.value = author;
                this.filterEntries();
            });
            this.authorList.appendChild(item);
        });
    }

    displayEntries() {
        this.logEntriesContainer.innerHTML = '';

        if (this.filteredEntries.length === 0) {
            this.noResults.style.display = 'block';
            return;
        }

        this.noResults.style.display = 'none';

        this.filteredEntries.forEach(entry => {
            const entryEl = this.createLogEntryElement(entry);
            this.logEntriesContainer.appendChild(entryEl);
        });
    }

    createLogEntryElement(entry) {
        const div = document.createElement('div');
        div.className = 'log-entry';

        if (this.isSimpleView) {
            // 简略展示：只显示日志说明
            div.innerHTML = `
                <div class="log-message-simple">${this.escapeHtml(entry.message || '(无提交说明)')}</div>
            `;
        } else {
            // 完整展示：显示所有信息
            let pathsHTML = '';
            if (entry.paths && entry.paths.length > 0) {
                const pathsList = entry.paths.map(path =>
                    `<div class="path-item ${path.type}">${path.action} ${this.escapeHtml(path.path)}</div>`
                ).join('');

                pathsHTML = `
                    <div class="log-paths">
                        <div class="log-paths-header">变更路径 (${entry.paths.length})</div>
                        <div class="paths-list">${pathsList}</div>
                    </div>
                `;
            }

            div.innerHTML = `
                <div class="log-header">
                    <div class="log-revision">${this.escapeHtml(entry.revision)}</div>
                    <div class="log-meta">
                        <div class="log-author">👤 ${this.escapeHtml(entry.author)}</div>
                        <div class="log-date">📅 ${this.escapeHtml(entry.dateStr)}</div>
                    </div>
                </div>
                ${pathsHTML}
                <div class="log-message">${this.escapeHtml(entry.message || '(无提交说明)')}</div>
            `;
        }

        return div;
    }

    filterEntries() {
        const searchTerm = this.searchInput.value.toLowerCase();
        const selectedAuthor = this.filterAuthor.value;

        this.filteredEntries = this.logEntries.filter(entry => {
            // 作者过滤
            if (selectedAuthor && entry.author !== selectedAuthor) {
                return false;
            }

            // 搜索过滤
            if (searchTerm) {
                const searchIn = [
                    entry.revision,
                    entry.author,
                    entry.message,
                    entry.dateStr,
                    ...entry.paths.map(p => p.path)
                ].join(' ').toLowerCase();

                return searchIn.includes(searchTerm);
            }

            return true;
        });

        this.displayEntries();
    }

    clearFilters() {
        this.searchInput.value = '';
        this.filterAuthor.value = '';
        this.filteredEntries = [...this.logEntries];
        this.displayEntries();
    }

    formatDateShort(date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    toggleView() {
        this.isSimpleView = !this.isSimpleView;
        this.toggleViewBtn.textContent = this.isSimpleView ? '📄 简略展示' : '📄 完整展示';
        this.displayEntries();
    }

    async copyLogToClipboard() {
        if (this.filteredEntries.length === 0) {
            alert('没有日志可复制');
            return;
        }

        try {
            // 生成格式化的日志文本（只包含版本号和日志说明）
            const logText = this.filteredEntries.map(entry => {
                let text = `${entry.revision} | ${entry.author} | ${entry.dateStr}\n`;
                text += `${entry.message || '(无提交说明)'}\n`;

                return text + '\n' + '-'.repeat(72) + '\n';
            }).join('\n');

            await navigator.clipboard.writeText(logText);

            // 显示成功提示
            const originalText = this.copyLogBtn.textContent;
            this.copyLogBtn.textContent = '✅ 已复制';
            this.copyLogBtn.disabled = true;
            setTimeout(() => {
                this.copyLogBtn.textContent = originalText;
                this.copyLogBtn.disabled = false;
            }, 2000);
        } catch (error) {
            console.error('复制失败:', error);
            alert('复制失败: ' + error.message);
        }
    }

    async copyStatsToClipboard() {
        if (this.logEntries.length === 0) {
            alert('没有统计数据可复制');
            return;
        }

        try {
            // 生成统计信息文本
            let statsText = `SVN 日志统计信息\n`;
            statsText += `${'='.repeat(50)}\n\n`;
            statsText += `总提交数: ${this.logEntries.length}\n`;
            statsText += `作者数: ${this.authors.size}\n`;
            statsText += `日期范围: ${this.dateRangeEl.textContent}\n\n`;

            statsText += `作者提交统计:\n`;
            statsText += `${'-'.repeat(50)}\n`;

            const sortedAuthors = Array.from(this.authors.entries())
                .sort((a, b) => b[1] - a[1]);

            sortedAuthors.forEach(([author, count], index) => {
                const percentage = ((count / this.logEntries.length) * 100).toFixed(1);
                statsText += `${(index + 1).toString().padStart(2, '0')}. ${author}: ${count} 次提交 (${percentage}%)\n`;
            });

            statsText += `\n${'='.repeat(50)}\n`;

            await navigator.clipboard.writeText(statsText);

            // 显示成功提示
            const originalText = this.copyStatsBtn.textContent;
            this.copyStatsBtn.textContent = '✅ 已复制';
            this.copyStatsBtn.disabled = true;
            setTimeout(() => {
                this.copyStatsBtn.textContent = originalText;
                this.copyStatsBtn.disabled = false;
            }, 2000);
        } catch (error) {
            console.error('复制失败:', error);
            alert('复制失败: ' + error.message);
        }
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// 初始化应用
document.addEventListener('DOMContentLoaded', () => {
    new SVNLogViewer();
});
