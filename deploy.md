# 部署指南

## 项目部署说明

本项目支持多种部署方式，包括本地运行、私有服务器部署和静态托管。

## 目录

- [准备工作](#准备工作)
- [本地开发](#本地开发)
- [生产构建](#生产构建)
- [静态托管部署](#静态托管部署)
- [Docker 部署](#docker-部署)
- [环境变量](#环境变量)
- [常见问题](#常见问题)

## 准备工作

### 系统要求

- Node.js 18 或更高版本
- npm 9 或更高版本

### 检查 Node.js 版本

```bash
node --version
npm --version
```

## 本地开发

### 安装依赖

```bash
npm install
```

### 启动开发服务器

```bash
npm run dev
```

开发服务器默认运行在 `http://localhost:3000`。

### 自动重载

开发服务器会自动监听源文件变化并重启。如需手动重启：

```bash
node scripts/dev.js
```

## 生产构建

### 创建生产版本

```bash
npm install
npm run build
```

构建完成后，会在 `dist/` 目录生成生产就绪的文件。

### 运行生产版本

```bash
npm start
```

### 使用 PM2 运行（推荐）

```bash
# 全局安装 PM2
npm install -g pm2

# 启动应用
pm2 start dist/index.js --name code-complexity-physics

# 查看状态
pm2 status

# 查看日志
pm2 logs code-complexity-physics

# 设置开机自启
pm2 startup
pm2 save
```

## 静态托管部署

### GitHub Pages 部署

本项目可以部署到 GitHub Pages。

#### 使用 GitHub Actions（推荐）

1. 将项目推送到 GitHub 仓库
2. 在仓库设置中启用 GitHub Pages
3. 选择 `main` 分支作为 source

#### 手动部署

1. 构建项目：
   ```bash
   npm run build
   ```

2. 将 `dist/public/` 的内容部署到静态托管服务

### 部署到 Vercel

1. 安装 Vercel CLI：
   ```bash
   npm install -g vercel
   ```

2. 部署：
   ```bash
   vercel
   ```

### 部署到 Netlify

1. 安装 Netlify CLI：
   ```bash
   npm install -g netlify-cli
   ```

2. 部署：
   ```bash
   netlify deploy --prod
   ```

## Docker 部署

### 构建 Docker 镜像

```bash
docker build -t code-complexity-physics .
```

### 运行容器

```bash
docker run -p 3000:3000 code-complexity-physics
```

### 使用 Docker Compose

```yaml
version: '3.8'

services:
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
    restart: unless-stopped
```

## 环境变量

### 开发环境

创建 `.env` 文件：

```env
NODE_ENV=development
PORT=3000
LOG_LEVEL=debug
```

### 生产环境

```env
NODE_ENV=production
PORT=3000
LOG_LEVEL=info
```

### 可用环境变量

| 变量名 | 说明 | 默认值 |
|--------|------|--------|
| NODE_ENV | 环境模式 | development |
| PORT | 服务器端口 | 3000 |
| LOG_LEVEL | 日志级别 | info |
| DATA_DIR | 数据目录 | ./data |

## 常见问题

### 端口已被占用

如果端口 3000 已被占用，可以修改端口：

```bash
PORT=8080 npm start
```

### 权限问题

在 Linux/Mac 上可能需要提升权限：

```bash
sudo npm install -g
```

### 构建失败

1. 清理缓存：
   ```bash
   npm cache clean --force
   rm -rf node_modules
   ```

2. 重新安装：
   ```bash
   npm install
   npm run build
   ```

### 日志查看

```bash
# 查看应用日志
npm run logs

# 使用 PM2 查看
pm2 logs code-complexity-physics
```

## 监控和维护

### 健康检查

```bash
curl http://localhost:3000/health
```

### 性能监控

使用 `--profiling` 参数运行分析：

```bash
node src/index.js --profiling
```

## 安全建议

1. **不要将 `.env` 提交到版本控制**
2. **使用 HTTPS**（生产环境）
3. **设置 CORS 限制**
4. **定期更新依赖**：
   ```bash
   npm audit fix
   npm update
   ```

## 更新和回滚

### 更新应用

```bash
# 拉取最新代码
git pull

# 安装新依赖
npm install

# 重启应用
pm2 restart code-complexity-physics
```

### 回滚到旧版本

```bash
# 使用 PM2 回滚
pm2 rollback code-complexity-physics

# 或手动重置
git reset --hard <commit-hash>
npm install
pm2 restart code-complexity-physics
```

## 贡献

欢迎提交 Issue 和 Pull Request！

## 许可证

MIT
