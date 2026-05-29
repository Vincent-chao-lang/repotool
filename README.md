# GitHub 仓库管理工具

一个基于 Flask 的 Web 应用，提供可视化的 GitHub 仓库批量管理功能。支持在浏览器中方便地管理多个仓库，包括批量设置可见性、删除仓库等操作。

## 功能特性

- 🔐 **安全登录**: GitHub Personal Access Token 验证，Token 仅存储在会话中
- 📊 **统计面板**: 实时显示仓库总数、公开/私有/Fork 统计信息
- 🔍 **搜索过滤**: 支持按名称搜索，可过滤非 Fork 仓库或仅显示公开仓库
- 📋 **批量操作**:
  - 批量设置仓库为公开或私有
  - 批量删除仓库（带二次确认）
- ⚡ **快速操作**: 单个仓库可直接切换可见性
- 🕐 **时间排序**: 仓库列表按创建时间从近到远显示
- 🎨 **响应式设计**: 支持桌面和移动设备
- 💡 **实时反馈**: 操作结果即时提示，成功/失败状态清晰显示

## 技术栈

- **后端**: Flask 3.0.0
- **前端**: HTML + CSS + Vanilla JavaScript
- **API**: GitHub REST API v3
- **依赖**: requests 2.31.0

## 安装步骤

### 1. 克隆或下载项目

```bash
cd repotool
```

### 2. 安装依赖

```bash
pip install -r requirements.txt
```

### 3. 启动应用

```bash
python app.py
```

应用将运行在 http://localhost:5001

## 使用说明

### 获取 GitHub Token

1. 访问 [GitHub Developer Settings](https://github.com/settings/tokens)
2. 点击 "Generate new token (classic)"
3. 选择权限: `repo` (完整仓库访问权限)
4. 生成后复制 Token

### 登录和使用

1. 打开浏览器访问 http://localhost:5001
2. 输入 GitHub Token 登录
3. 登录后将看到你的所有仓库
4. 使用顶部工具栏搜索或过滤仓库
5. 勾选要操作的仓库，使用底部按钮批量操作

### 主要功能

#### 搜索和过滤
- **搜索框**: 按仓库名称实时搜索
- **只显示非 Fork**: 勾选后隐藏 Fork 的仓库
- **只显示公开**: 勾选后仅显示公开仓库

#### 批量操作
- 选择要操作的仓库（可使用全选）
- 点击底部按钮执行操作：
  - **设为公开**: 将选中仓库设为公开可见
  - **设为私有**: 将选中仓库设为私有
  - **删除选中仓库**: 删除选中的仓库（需二次确认）

#### 单个仓库操作
- 点击仓库行右侧的按钮直接切换可见性
- 点击仓库名称可跳转到 GitHub 页面

## 项目结构

```
repotool/
├── app.py                  # Flask 主应用（路由和后端逻辑）
├── github_api.py           # GitHub API 封装（API 调用）
├── requirements.txt        # Python 依赖
├── static/
│   ├── css/
│   │   └── style.css       # 应用样式
│   └── js/
│       └── app.js          # 前端交互逻辑
└── templates/
    ├── login.html          # 登录页面
    └── dashboard.html      # 主控制面板
```

## API 端点

| 端点 | 方法 | 功能 |
|------|------|------|
| `/` | GET | 首页/登录页 |
| `/login` | POST | Token 验证登录 |
| `/dashboard` | GET | 主控制面板 |
| `/api/repos` | GET | 获取仓库列表 |
| `/api/visibility` | POST | 批量设置可见性 |
| `/api/delete` | POST | 批量删除仓库 |
| `/logout` | GET | 退出登录 |

## 安全说明

- Token 仅存储在当前会话中，不会保存到服务器或数据库
- 删除操作需要模态框二次确认
- 所有 API 错误都会在前端显示提示信息
- 建议使用后点击"退出"清除会话

## 常见问题

### 端口被占用
如果端口 5001 被占用，可修改 `app.py` 最后一行的端口号：
```python
app.run(debug=True, port=端口号)
```

### Token 验证失败
- 确认 Token 正确复制完整
- 确认 Token 有 `repo` 权限
- 尝试重新生成 Token

### 仓库列表为空
- 确认 GitHub 账户有仓库
- 检查网络连接
- 查看 Token 权限是否正确

## 注意事项

- 删除仓库操作不可逆，请谨慎操作
- 建议在操作前先在测试仓库上验证
- 大量仓库操作可能需要较长时间
- 应用为开发模式，生产环境建议使用 WSGI 服务器

## 许可证

MIT License

## 贡献

欢迎提交 Issue 和 Pull Request！

---

**提示**: 这是一个开发工具，请妥善保管你的 GitHub Token，不要分享给他人。
