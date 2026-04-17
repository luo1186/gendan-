# 智能采购跟单系统

一个现代化的全栈采购订单管理系统，支持订单跟踪、生产进度管理、异常处理等功能。

## 技术栈

**后端**
- Node.js + Express
- SQLite 数据库
- RESTful API

**前端**
- Vue 3
- Vue Router
- Axios
- Vite

## 功能特性

✅ **订单管理**
- 创建、查看、编辑、删除订单
- 批量导入订单
- 多条件筛选和搜索

✅ **生产跟踪**
- 6阶段进度管理（下单→备料→生产→质检→入库→发货）
- 实时进度可视化
- 进度百分比更新

✅ **跟进记录**
- 时间轴式跟进日志
- 多种跟进方式（电话、邮件、现场等）
- 完整沟通历史

✅ **异常处理**
- 异常记录和追踪
- 解决方案管理
- 状态更新

✅ **数据分析**
- 实时统计看板
- 订单状态概览
- 供应商管理

## 快速开始

### 本地开发

1. 安装依赖
```bash
npm install
cd server && npm install
cd ../client && npm install
cd ..
```

2. 启动开发服务器
```bash
npm run dev
```

- 后端运行在: http://localhost:3001
- 前端运行在: http://localhost:5173

### 生产部署

1. 构建前端
```bash
cd client
npm run build
cd ..
```

2. 启动生产服务器
```bash
npm start
```

## Railway 部署步骤

### 方法一：通过 GitHub（推荐）

1. **将代码推送到 GitHub**
   - 在 GitHub 创建新仓库
   - 推送代码到仓库

2. **在 Railway 创建项目**
   - 访问 https://railway.app
   - 点击 "New Project"
   - 选择 "Deploy from GitHub repo"
   - 选择你的仓库

3. **配置环境变量（可选）**
   - 点击项目设置
   - 添加环境变量：
     - `NODE_ENV=production`
     - `PORT=3001`

4. **部署完成**
   - Railway 会自动构建和部署
   - 获取分配的域名访问系统

### 方法二：通过 Railway CLI

1. **安装 Railway CLI**
```bash
npm install -g @railway/cli
```

2. **登录 Railway**
```bash
railway login
```

3. **初始化项目**
```bash
railway init
```

4. **部署**
```bash
railway up
```

5. **查看部署状态**
```bash
railway status
```

## 系统说明

### 数据库初始化

系统首次启动时会自动：
- 创建所有必要的数据表
- 插入示例订单数据（5条）
- 为每个订单创建默认的6阶段进度

### 默认示例数据

系统包含 5 个示例订单，涵盖不同状态：
- 已完成订单 × 2
- 生产中订单 × 1
- 质检中订单 × 1
- 待确认订单 × 1

### API 端点

- `GET /api/orders` - 获取订单列表
- `GET /api/orders/:id` - 获取订单详情
- `POST /api/orders` - 创建订单
- `PUT /api/orders/:id` - 更新订单
- `DELETE /api/orders/:id` - 删除订单
- `POST /api/orders/import` - 批量导入
- `PUT /api/progress/:id` - 更新进度
- `POST /api/follow-records` - 添加跟进记录
- `POST /api/exceptions` - 添加异常
- `GET /api/statistics` - 获取统计数据

## 目录结构

```
procurement-system/
├── server/              # 后端代码
│   ├── index.js        # Express 服务器
│   └── package.json
├── client/             # 前端代码
│   ├── src/
│   │   ├── views/      # 页面组件
│   │   ├── utils/      # 工具函数
│   │   ├── assets/     # 静态资源
│   │   ├── App.vue
│   │   └── main.js
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
├── railway.json        # Railway 配置
└── package.json        # 根配置
```

## 使用说明

### 创建订单
1. 点击"创建订单"按钮
2. 填写订单信息（订单号、产品名、供应商等）
3. 系统自动计算总金额
4. 提交后自动创建6阶段进度

### 更新进度
1. 进入订单详情页
2. 点击任意进度阶段
3. 输入新的进度百分比（0-100）
4. 系统自动更新状态

### 添加跟进
1. 在订单详情页点击"添加跟进"
2. 填写跟进人、方式、内容
3. 保存后显示在跟进记录时间轴

### 筛选订单
1. 使用搜索框搜索订单号、产品名、供应商
2. 按状态筛选（全部/待确认/生产中/质检中/已完成）
3. 按供应商筛选
4. 支持分页浏览

## 技术支持

如有问题，请检查：
- Node.js 版本 >= 16
- 端口 3001 是否被占用
- 数据库文件权限

## License

MIT
