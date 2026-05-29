from flask import Flask, render_template, request, session, redirect, url_for, jsonify
from werkzeug.utils import secure_filename
from functools import wraps
import os
from github_api import GitHubClient

app = Flask(__name__)
app.secret_key = os.urandom(24)


def login_required(f):
    """登录验证装饰器"""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if 'github_token' not in session:
            return redirect(url_for('index'))
        return f(*args, **kwargs)
    return decorated_function


@app.route('/')
def index():
    """首页 - 登录页或重定向到 dashboard"""
    if 'github_token' in session:
        return redirect(url_for('dashboard'))
    return render_template('login.html')


@app.route('/login', methods=['POST'])
def login():
    """处理登录 - 验证 Token"""
    token = request.form.get('token')

    if not token:
        return render_template('login.html', error='请输入 GitHub Token')

    # 测试 Token 是否有效
    client = GitHubClient(token)
    if not client.test_token():
        return render_template('login.html', error='Token 无效，请检查后重试')

    session['github_token'] = token
    return redirect(url_for('dashboard'))


@app.route('/dashboard')
@login_required
def dashboard():
    """主控制面板"""
    token = session['github_token']
    client = GitHubClient(token)

    # 获取用户信息
    user_info = client.get_user_info()
    if not user_info:
        return redirect(url_for('logout'))

    return render_template('dashboard.html', user_info=user_info)


@app.route('/api/repos')
@login_required
def api_repos():
    """获取仓库列表 API"""
    token = session['github_token']
    client = GitHubClient(token)

    result = client.get_repos()
    if 'error' in result:
        return jsonify({'error': result['error']}), 400

    repos = []
    for repo in result['repos']:
        repos.append({
            'id': repo['id'],
            'name': repo['name'],
            'full_name': repo['full_name'],
            'owner': repo['owner']['login'],
            'private': repo['private'],
            'fork': repo.get('fork', False),
            'description': repo.get('description', ''),
            'created_at': repo.get('created_at', ''),
            'updated_at': repo.get('updated_at', ''),
            'stargazers_count': repo.get('stargazers_count', 0),
            'language': repo.get('language', '')
        })

    return jsonify({'repos': repos})


@app.route('/api/visibility', methods=['POST'])
@login_required
def api_visibility():
    """批量设置可见性 API"""
    token = session['github_token']
    client = GitHubClient(token)

    data = request.get_json()
    repos = data.get('repos', [])
    is_private = data.get('is_private', True)

    if not repos:
        return jsonify({'error': '未选择仓库'}), 400

    repo_tuples = [(r['owner'], r['name']) for r in repos]
    results = client.batch_update_visibility(repo_tuples, is_private)

    success_count = sum(1 for r in results if r['success'])
    fail_count = len(results) - success_count

    return jsonify({
        'success': True,
        'results': results,
        'summary': {
            'total': len(results),
            'success': success_count,
            'failed': fail_count
        }
    })


@app.route('/api/delete', methods=['POST'])
@login_required
def api_delete():
    """批量删除仓库 API"""
    token = session['github_token']
    client = GitHubClient(token)

    data = request.get_json()
    repos = data.get('repos', [])

    if not repos:
        return jsonify({'error': '未选择仓库'}), 400

    repo_tuples = [(r['owner'], r['name']) for r in repos]
    results = client.batch_delete_repos(repo_tuples)

    success_count = sum(1 for r in results if r['success'])
    fail_count = len(results) - success_count

    return jsonify({
        'success': True,
        'results': results,
        'summary': {
            'total': len(results),
            'success': success_count,
            'failed': fail_count
        }
    })


@app.route('/logout')
def logout():
    """退出登录"""
    session.clear()
    return redirect(url_for('index'))


if __name__ == '__main__':
    app.run(debug=True, port=5001)
