# 示例项目 (Examples)

## 目录说明

```
examples/
├── todo-app/                 # 简单的 Todo 应用
│   ├── src/
│   │   ├── main.js          # 主入口
│   │   ├── components/      # 组件
│   │   └── utils/           # 工具函数
│   └── package.json
├── api-server/               # REST API 服务器
│   ├── src/
│   │   ├── server.js        # 服务器入口
│   │   ├── routes/          # 路由
│   │   └── controllers/     # 控制器
│   ├── config/              # 配置
│   └── package.json
├── data-processor/           # 数据处理工具
│   ├── src/
│   │   ├── processors/      # 处理器
│   │   ├── validators/      # 验证器
│   │   └── transformers/    # 转换器
│   └── data/                # 示例数据
├── react-todo/               # React Todo 应用（TypeScript）
│   ├── src/
│   │   ├── components/      # React 组件
│   │   ├── hooks/           # 自定义 Hooks
│   │   └── App.tsx
│   └── tsconfig.json
└── flask-api/                # Python Flask API（Python）
    ├── app.py
    ├── models/
    └── requirements.txt
```

## 示例 1：Todo 应用 (todo-app)

### 项目结构

```
todo-app/
├── src/
│   ├── main.js               # 主入口：初始化应用
│   ├── components/
│   │   ├── TodoList.js       # Todo 列表组件
│   │   ├── TodoItem.js       # 单个 Todo 项
│   │   ├── TodoInput.js      # 输入框组件
│   │   └── FilterControl.js  # 过滤器控件
│   └── utils/
│       ├── storage.js        # 本地存储
│       └── uuid.js           # UUID 生成
├── public/
│   └── index.html
└── package.json
```

### 分析结果

```json
{
  "files": 6,
  "functions": 15,
  "classes": 0,
  "complexity": {
    "highest": 8,
    "average": 3.2
  }
}
```

### 特点

- 模块化设计
- 函数式组件
- 低复杂度（适合学习）

### 复杂度分布

| 文件 | LOC | CC | 复杂度 |
|------|-----|----|--------|
| main.js | 25 | 2 | 低 |
| TodoList.js | 45 | 4 | 低 |
| TodoItem.js | 30 | 3 | 低 |
| TodoInput.js | 35 | 4 | 低 |
| FilterControl.js | 50 | 6 | 中 |
| storage.js | 40 | 2 | 低 |

## 示例 2：API 服务器 (api-server)

### 项目结构

```
api-server/
├── src/
│   ├── server.js             # 服务器配置
│   ├── routes/
│   │   ├── index.js          # 路由聚合
│   │   ├── users.js          # 用户路由
│   │   ├── posts.js          # 文章路由
│   │   └── auth.js           # 认证路由
│   ├── controllers/
│   │   ├── userController.js
│   │   ├── postController.js
│   │   └── authController.js
│   └── middleware/
│       ├── auth.js           # 认证中间件
│       ├── logger.js         # 日志中间件
│       └── validator.js      # 验证中间件
├── config/
│   ├── database.js           # 数据库配置
│   ├── jwt.js                # JWT 配置
│   └── server.js             # 服务器配置
├── models/
│   ├── User.js
│   └── Post.js
└── package.json
```

### 分析结果

```json
{
  "files": 13,
  "functions": 35,
  "classes": 4,
  "complexity": {
    "highest": 25,
    "average": 6.8
  }
}
```

### 特点

- MVC 架构
- 中间件模式
- 中等复杂度

### 高复杂度文件

| 文件 | LOC | CC | 复杂度 |
|------|-----|----|--------|
| authController.js | 120 | 25 | 高 |
| validator.js | 85 | 12 | 中 |
| postController.js | 95 | 10 | 中 |

### 依赖关系

```
server.js
  ├── routes/index.js
  │   ├── routes/users.js
  │   ├── routes/posts.js
  │   └── routes/auth.js
  └── middleware/
      ├── auth.js
      ├── logger.js
      └── validator.js
```

## 示例 3：数据处理工具 (data-processor)

### 项目结构

```
data-processor/
├── src/
│   ├── main.js               # 主入口
│   ├── processors/
│   │   ├── csvProcessor.js   # CSV 处理器
│   │   ├── jsonProcessor.js  # JSON 处理器
│   │   └── xmlProcessor.js   # XML 处理器
│   ├── validators/
│   │   ├── schemaValidator.js
│   │   ├── dataValidator.js
│   │   └── formatValidator.js
│   └── transformers/
│       ├── dataTransformer.js
│       ├── filterTransformer.js
│       └── sortTransformer.js
├── data/
│   ├── sample.csv
│   └── sample.json
└── package.json
```

### 分析结果

```json
{
  "files": 11,
  "functions": 28,
  "classes": 2,
  "complexity": {
    "highest": 18,
    "average": 5.4
  }
}
```

### 特点

- 多格式支持
- 链式处理
- 策略模式

### 复杂度分布

| 文件 | LOC | CC | 复杂度 |
|------|-----|----|--------|
| schemaValidator.js | 110 | 18 | 高 |
| dataTransformer.js | 95 | 12 | 中 |
| xmlProcessor.js | 80 | 10 | 中 |

## 示例 4：React Todo (react-todo)

### 项目结构

```
react-todo/
├── src/
│   ├── components/
│   │   ├── App.tsx           # 根组件
│   │   ├── TodoList.tsx      # Todo 列表
│   │   ├── TodoItem.tsx      # Todo 项
│   │   └── TodoForm.tsx      # 表单组件
│   ├── hooks/
│   │   ├── useTodos.ts       # 自定义 Hook
│   │   └── useFilter.ts      # 过滤 Hook
│   └── types/
│       ├── todo.ts             # 类型定义
│       └── index.ts
├── public/
│   └── index.html
├── tsconfig.json
└── package.json
```

### 分析结果

```json
{
  "files": 9,
  "functions": 22,
  "classes": 0,
  "complexity": {
    "highest": 10,
    "average": 4.1
  }
}
```

### 特点

- TypeScript
- React Hooks
- 类型安全

### 复杂度分布

| 文件 | LOC | CC | 复杂度 |
|------|-----|----|--------|
| App.tsx | 65 | 8 | 低 |
| useTodos.ts | 80 | 10 | 中 |
| TodoForm.tsx | 50 | 6 | 低 |
| TodoList.tsx | 45 | 4 | 低 |

## 示例 5：Flask API (flask-api)

### 项目结构

```
flask-api/
├── app.py                    # Flask 应用
├── models/
│   ├── __init__.py
│   ├── user.py
│   └── post.py
├── schemas/
│   ├── user_schema.py
│   └── post_schema.py
└── requirements.txt
```

### 分析结果

```json
{
  "files": 5,
  "functions": 12,
  "classes": 4,
  "complexity": {
    "highest": 15,
    "average": 4.5
  }
}
```

### 特点

- Python Flask
- ORM 模型
- JSON Schema

### 复杂度分布

| 文件 | LOC | CC | 复杂度 |
|------|-----|----|--------|
| app.py | 90 | 15 | 中 |
| user.py | 60 | 8 | 低 |
| post.py | 55 | 6 | 低 |

## 使用示例

### 分析小项目

```bash
# 分析 todo-app
node src/cli.js --path ./examples/todo-app --format json

# 生成报告
node src/cli.js --path ./examples/todo-app --report
```

### 分析中等项目

```bash
# 分析 api-server
node src/cli.js --path ./examples/api-server --lang js --mode full

# 持续监听
node src/cli.js --path ./examples/api-server --watch
```

### 对比不同项目

```bash
# 对比 React 版本和 Vanilla JS 版本
node src/cli.js compare ./examples/todo-app ./examples/react-todo
```

## 项目评分

| 项目 | 文件数 | 函数数 | 类复杂度 | 适合场景 |
|------|--------|--------|----------|----------|
| todo-app | 6 | 15 | 低 | 新手入门、学习 |
| react-todo | 9 | 22 | 低 | React 学习、类型安全示例 |
| flask-api | 5 | 12 | 低 | Flask 学习、Python 示例 |
| api-server | 13 | 35 | 中 | MVP 应用、学习架构 |
| data-processor | 11 | 28 | 中 | 工具开发、数据处理 |

## best practices

### 低复杂度项目（< 10）

- 单一职责：每个函数只做一件事
- 清晰命名：函数名明确表达意图
- 适度注释：关键逻辑添加注释

### 中等复杂度项目（10-25）

- 模块化：合理拆分模块
- 设计模式：使用合适的设计模式
- 测试：编写单元测试

### 高复杂度项目（> 25）

- 重构：考虑拆分大模块
- 文档：编写详细的文档
- 代码审查：定期进行代码审查
