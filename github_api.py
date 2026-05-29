import requests


class GitHubClient:
    """GitHub API 客户端封装"""

    def __init__(self, token):
        self.token = token
        self.base_url = "https://api.github.com"
        self.headers = {
            "Authorization": f"Bearer {token}",
            "Accept": "application/vnd.github+json"
        }

    def test_token(self):
        """测试 Token 是否有效"""
        url = f"{self.base_url}/user"
        res = requests.get(url, headers=self.headers)
        return res.status_code == 200

    def get_user_info(self):
        """获取当前用户信息"""
        url = f"{self.base_url}/user"
        res = requests.get(url, headers=self.headers)
        if res.status_code == 200:
            return res.json()
        return None

    def get_repos(self, type_filter="all"):
        """
        获取所有仓库（自动翻页）

        Args:
            type_filter: 仓库类型过滤 (all, owner, member)
        """
        repos = []
        page = 1

        while True:
            url = f"{self.base_url}/user/repos?per_page=100&page={page}&type={type_filter}"
            res = requests.get(url, headers=self.headers)

            if res.status_code != 200:
                return {"error": f"获取失败: {res.status_code}", "repos": []}

            data = res.json()
            if not data:
                break

            repos.extend(data)
            page += 1

        return {"repos": repos}

    def update_visibility(self, owner, name, is_private):
        """
        设置仓库可见性

        Args:
            owner: 仓库所有者
            name: 仓库名称
            is_private: 是否设为私有
        """
        url = f"{self.base_url}/repos/{owner}/{name}"
        data = {"private": is_private}

        res = requests.patch(url, json=data, headers=self.headers)

        if res.status_code == 200:
            return {"success": True, "repo": name}
        return {"success": False, "error": f"HTTP {res.status_code}", "repo": name}

    def delete_repo(self, owner, name):
        """
        删除仓库

        Args:
            owner: 仓库所有者
            name: 仓库名称
        """
        url = f"{self.base_url}/repos/{owner}/{name}"

        res = requests.delete(url, headers=self.headers)

        if res.status_code == 204:
            return {"success": True, "repo": name}
        return {"success": False, "error": f"HTTP {res.status_code}", "repo": name}

    def batch_update_visibility(self, repo_list, is_private):
        """
        批量设置仓库可见性

        Args:
            repo_list: 仓库列表，每个元素为 (owner, name) 元组
            is_private: 是否设为私有
        """
        results = []
        for owner, name in repo_list:
            result = self.update_visibility(owner, name, is_private)
            results.append(result)
        return results

    def batch_delete_repos(self, repo_list):
        """
        批量删除仓库

        Args:
            repo_list: 仓库列表，每个元素为 (owner, name) 元组
        """
        results = []
        for owner, name in repo_list:
            result = self.delete_repo(owner, name)
            results.append(result)
        return results
