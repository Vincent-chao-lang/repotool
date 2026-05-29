// ==================== 全局状态 ====================
let allRepos = [];
let filteredRepos = [];
let selectedRepos = new Set();


// ==================== 工具函数 ====================
function showToast(title, message, type = 'success') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;

    toast.innerHTML = `
        <div class="toast-header">
            <span class="toast-title">${title}</span>
            <button class="toast-close" onclick="this.parentElement.parentElement.remove()">&times;</button>
        </div>
        <div class="toast-body">${message}</div>
    `;

    container.appendChild(toast);

    // 3秒后自动关闭
    setTimeout(() => {
        toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}


// ==================== API 调用 ====================
async function fetchRepos() {
    try {
        const response = await fetch('/api/repos');
        if (!response.ok) {
            throw new Error('获取仓库列表失败');
        }
        const data = await response.json();
        return data.repos;
    } catch (error) {
        showToast('错误', error.message, 'error');
        return [];
    }
}


async function updateVisibility(repos, isPrivate) {
    try {
        const response = await fetch('/api/visibility', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                repos: repos,
                is_private: isPrivate
            })
        });

        if (!response.ok) {
            throw new Error('设置可见性失败');
        }

        const result = await response.json();
        return result;
    } catch (error) {
        showToast('错误', error.message, 'error');
        return { success: false };
    }
}


async function deleteRepos(repos) {
    try {
        const response = await fetch('/api/delete', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ repos })
        });

        if (!response.ok) {
            throw new Error('删除仓库失败');
        }

        const result = await response.json();
        return result;
    } catch (error) {
        showToast('错误', error.message, 'error');
        return { success: false };
    }
}


// ==================== 渲染函数 ====================
function updateStats(repos) {
    const total = repos.length;
    const publicCount = repos.filter(r => !r.private).length;
    const privateCount = repos.filter(r => r.private).length;
    const forkCount = repos.filter(r => r.fork).length;

    document.getElementById('stat-total').textContent = total;
    document.getElementById('stat-public').textContent = publicCount;
    document.getElementById('stat-private').textContent = privateCount;
    document.getElementById('stat-fork').textContent = forkCount;
}


function renderRepoTable(repos) {
    const tbody = document.getElementById('repo-table-body');

    if (repos.length === 0) {
        tbody.innerHTML = `
            <tr class="empty-state">
                <td colspan="6" class="empty-state">
                    <svg viewBox="0 0 16 16" fill="currentColor">
                        <path d="M5.75 8a1.25 1.25 0 112.5 0 1.25 1.25 0 01-2.5 0zm0 3.75a1.25 1.25 0 112.5 0 1.25 1.25 0 01-2.5 0zM5.75 4.25a1.25 1.25 0 112.5 0 1.25 1.25 0 01-2.5 0z"/>
                    </svg>
                    <div class="empty-state-text">没有找到仓库</div>
                    <div class="empty-state-subtext">请调整搜索条件或刷新重试</div>
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = repos.map(repo => {
        const isSelected = selectedRepos.has(repo.id);
        const statusBadge = repo.private
            ? '<span class="status-badge private">私有</span>'
            : '<span class="status-badge public">公开</span>';

        const forkBadge = repo.fork
            ? '<span class="status-badge fork">Fork</span>'
            : '';

        const languageHtml = repo.language
            ? `<span class="language-tag"><span class="language-dot"></span>${repo.language}</span>`
            : '<span style="color: var(--text-secondary)">-</span>';

        return `
            <tr data-repo-id="${repo.id}">
                <td>
                    <input type="checkbox" class="repo-checkbox"
                           data-repo-id="${repo.id}"
                           ${isSelected ? 'checked' : ''}>
                </td>
                <td>
                    <div>
                        <a class="repo-name" href="https://github.com/${repo.full_name}" target="_blank">${repo.name}</a>
                        <div class="repo-full-name">${repo.full_name}</div>
                    </div>
                </td>
                <td>
                    ${statusBadge}
                    ${forkBadge}
                </td>
                <td>${languageHtml}</td>
                <td>${repo.stargazers_count}</td>
                <td class="col-actions">
                    <button class="btn btn-secondary btn-small btn-toggle-visibility"
                            data-repo-id="${repo.id}"
                            data-is-private="${repo.private}">
                        ${repo.private ? '设为公开' : '设为私有'}
                    </button>
                </td>
            </tr>
        `;
    }).join('');

    // 添加事件监听
    addTableEventListeners();
}


// ==================== 过滤和搜索 ====================
function filterRepos() {
    const searchTerm = document.getElementById('search-input').value.toLowerCase();
    const noForkOnly = document.getElementById('filter-no-fork').checked;
    const publicOnly = document.getElementById('filter-public').checked;

    filteredRepos = allRepos.filter(repo => {
        // 搜索过滤
        const matchesSearch = repo.name.toLowerCase().includes(searchTerm) ||
                             repo.full_name.toLowerCase().includes(searchTerm);

        // Fork 过滤
        const matchesFork = !noForkOnly || !repo.fork;

        // 公开过滤
        const matchesPublic = !publicOnly || !repo.private;

        return matchesSearch && matchesFork && matchesPublic;
    });

    renderRepoTable(filteredRepos);
    updateSelectAllCheckbox();
}


// ==================== 选择逻辑 ====================
function updateSelectedCount() {
    const count = selectedRepos.size;
    document.getElementById('selected-count').textContent = count;
    updateButtonStates();
}


function updateButtonStates() {
    const hasSelection = selectedRepos.size > 0;
    document.getElementById('btn-set-public').disabled = !hasSelection;
    document.getElementById('btn-set-private').disabled = !hasSelection;
    document.getElementById('btn-delete').disabled = !hasSelection;
}


function updateSelectAllCheckbox() {
    const selectAllCheckbox = document.getElementById('select-all');
    const checkboxes = document.querySelectorAll('.repo-checkbox');
    const allChecked = checkboxes.length > 0 && Array.from(checkboxes).every(cb => cb.checked);
    selectAllCheckbox.checked = allChecked;
}


function toggleSelectAll() {
    const selectAllCheckbox = document.getElementById('select-all');
    const checkboxes = document.querySelectorAll('.repo-checkbox');

    checkboxes.forEach(checkbox => {
        checkbox.checked = selectAllCheckbox.checked;
        const repoId = parseInt(checkbox.dataset.repoId);
        if (selectAllCheckbox.checked) {
            selectedRepos.add(repoId);
        } else {
            selectedRepos.delete(repoId);
        }
    });

    updateSelectedCount();
}


// ==================== 模态框 ====================
function showConfirmModal(message, repoList, onConfirm) {
    const modal = document.getElementById('confirm-modal');
    const messageEl = document.getElementById('modal-message');
    const repoListEl = document.getElementById('modal-repo-list');
    const confirmBtn = document.getElementById('modal-confirm');

    messageEl.textContent = message;
    repoListEl.innerHTML = repoList.map(repo => `
        <div class="repo-item">${repo.full_name}</div>
    `).join('');

    modal.classList.add('active');

    // 清除之前的事件监听
    const newConfirmBtn = confirmBtn.cloneNode(true);
    confirmBtn.parentNode.replaceChild(newConfirmBtn, confirmBtn);

    newConfirmBtn.addEventListener('click', async () => {
        modal.classList.remove('active');
        await onConfirm();
    });
}


function hideModal() {
    const modal = document.getElementById('confirm-modal');
    modal.classList.remove('active');
}


// ==================== 操作函数 ====================
async function handleSetPrivate() {
    const repos = allRepos.filter(r => selectedRepos.has(r.id));
    if (repos.length === 0) return;

    showConfirmModal(
        `确定要将 ${repos.length} 个仓库设为私有吗？`,
        repos,
        async () => {
            const result = await updateVisibility(
                repos.map(r => ({ owner: r.owner, name: r.name })),
                true
            );

            if (result.success) {
                showToast(
                    '操作完成',
                    `成功设置 ${result.summary.success} 个仓库为私有${result.summary.failed > 0 ? `，${result.summary.failed} 个失败` : ''}`
                );

                if (result.summary.success > 0) {
                    await loadRepos();
                }
            }
        }
    );
}


async function handleSetPublic() {
    const repos = allRepos.filter(r => selectedRepos.has(r.id));
    if (repos.length === 0) return;

    showConfirmModal(
        `确定要将 ${repos.length} 个仓库设为公开吗？`,
        repos,
        async () => {
            const result = await updateVisibility(
                repos.map(r => ({ owner: r.owner, name: r.name })),
                false
            );

            if (result.success) {
                showToast(
                    '操作完成',
                    `成功设置 ${result.summary.success} 个仓库为公开${result.summary.failed > 0 ? `，${result.summary.failed} 个失败` : ''}`
                );

                if (result.summary.success > 0) {
                    await loadRepos();
                }
            }
        }
    );
}


async function handleDelete() {
    const repos = allRepos.filter(r => selectedRepos.has(r.id));
    if (repos.length === 0) return;

    showConfirmModal(
        `⚠️ 警告：确定要删除 ${repos.length} 个仓库吗？此操作不可撤销！`,
        repos,
        async () => {
            const result = await deleteRepos(
                repos.map(r => ({ owner: r.owner, name: r.name }))
            );

            if (result.success) {
                showToast(
                    '操作完成',
                    `成功删除 ${result.summary.success} 个仓库${result.summary.failed > 0 ? `，${result.summary.failed} 个失败` : ''}`,
                    'warning'
                );

                if (result.summary.success > 0) {
                    selectedRepos.clear();
                    await loadRepos();
                }
            }
        }
    );
}


async function handleToggleVisibility(button) {
    const repoId = parseInt(button.dataset.repoId);
    const isPrivate = button.dataset.isPrivate === 'true';

    const repo = allRepos.find(r => r.id === repoId);
    if (!repo) return;

    button.disabled = true;
    button.textContent = '处理中...';

    const result = await updateVisibility(
        [{ owner: repo.owner, name: repo.name }],
        !isPrivate
    );

    if (result.success) {
        const successCount = result.summary.success;
        if (successCount > 0) {
            showToast(
                '操作完成',
                `成功将 ${repo.name} 设为${!isPrivate ? '私有' : '公开'}`
            );
            await loadRepos();
        } else {
            button.disabled = false;
            button.textContent = isPrivate ? '设为公开' : '设为私有';
        }
    } else {
        button.disabled = false;
        button.textContent = isPrivate ? '设为公开' : '设为私有';
    }
}


async function loadRepos() {
    const tbody = document.getElementById('repo-table-body');
    tbody.innerHTML = `
        <tr class="loading-row">
            <td colspan="6" class="loading-cell">
                <div class="spinner"></div>
                <div>加载中...</div>
            </td>
        </tr>
    `;

    allRepos = await fetchRepos();
    // 按创建时间从近到远排序
    allRepos.sort((a, b) => {
        const dateA = new Date(a.created_at || 0);
        const dateB = new Date(b.created_at || 0);
        return dateB - dateA;
    });
    updateStats(allRepos);
    filterRepos();
}


// ==================== 事件监听 ====================
function addTableEventListeners() {
    // 复选框变化
    document.querySelectorAll('.repo-checkbox').forEach(checkbox => {
        checkbox.addEventListener('change', (e) => {
            const repoId = parseInt(e.target.dataset.repoId);
            if (e.target.checked) {
                selectedRepos.add(repoId);
            } else {
                selectedRepos.delete(repoId);
            }
            updateSelectedCount();
            updateSelectAllCheckbox();
        });
    });

    // 单个仓库可见性切换
    document.querySelectorAll('.btn-toggle-visibility').forEach(button => {
        button.addEventListener('click', (e) => {
            handleToggleVisibility(e.target);
        });
    });
}


function setupEventListeners() {
    // 全选/取消全选
    document.getElementById('select-all').addEventListener('change', toggleSelectAll);

    // 搜索输入
    document.getElementById('search-input').addEventListener('input', filterRepos);

    // 过滤器
    document.getElementById('filter-no-fork').addEventListener('change', filterRepos);
    document.getElementById('filter-public').addEventListener('change', filterRepos);

    // 批量操作按钮
    document.getElementById('btn-set-public').addEventListener('click', handleSetPublic);
    document.getElementById('btn-set-private').addEventListener('click', handleSetPrivate);
    document.getElementById('btn-delete').addEventListener('click', handleDelete);
    document.getElementById('btn-refresh').addEventListener('click', loadRepos);

    // 模态框关闭
    document.getElementById('modal-close').addEventListener('click', hideModal);
    document.getElementById('modal-cancel').addEventListener('click', hideModal);

    // 点击模态框背景关闭
    document.getElementById('confirm-modal').addEventListener('click', (e) => {
        if (e.target.id === 'confirm-modal') {
            hideModal();
        }
    });
}


// ==================== 初始化 ====================
document.addEventListener('DOMContentLoaded', () => {
    setupEventListeners();
    loadRepos();
});
