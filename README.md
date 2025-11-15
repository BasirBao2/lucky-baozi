# Lucky DoneHub 🎰

一个集成了签到、抽奖、幸运密码、成就系统、积分商城等多功能的综合性游戏化平台，基于 FastAPI + Vue 3 构建。

## 📋 项目简介

Lucky DoneHub 是一个功能丰富的游戏化积分管理平台，集成了以下核心功能：

- 🎯 **签到系统**：每日签到获取奖励
- 🎲 **抽奖系统**：多种奖励等级的抽奖机制
- 🔐 **幸运密码**：密码彩票下注系统（支持多种玩法）
- 🏆 **成就系统**：完成任务解锁成就获得奖励
- 🛒 **积分商城**：使用积分兑换各种商品
- 📊 **排行榜**：多维度排行榜展示
- 💎 **额度划转**：DoneHub 和 NewAPI 平台额度互转
- 🎁 **Key 投喂**：GPT-Load 平台 Key 投喂功能
- 🃏 **21点游戏**：经典纸牌游戏
- 👥 **管理后台**：完善的管理功能

## 🛠️ 技术栈

### 后端技术栈

- **框架**: FastAPI 0.109.0
- **数据库**: 
  - MySQL（生产环境）
  - SQLite（开发环境）
  - SQLAlchemy 2.0.23 ORM
  - 异步数据库驱动（aiomysql, aiosqlite）
- **认证**: 
  - JWT (python-jose)
  - LinuxDo OAuth2 集成
  - BCrypt 密码加密
- **定时任务**: APScheduler 3.10.4
- **HTTP 客户端**: httpx, requests

### 前端技术栈

- **框架**: Vue 3.4.0
- **构建工具**: Vite 7.2.0
- **UI 框架**: Element Plus 2.5.0
- **状态管理**: Pinia 2.1.7
- **路由**: Vue Router 4.2.5
- **图表**: ECharts 6.0.0
- **HTTP 客户端**: Axios 1.6.2
- **样式**: Sass 1.93.3

## 📁 项目结构

```
lucky-donehub/
├── backend/                    # 后端服务
│   ├── app/
│   │   ├── api/               # API 路由
│   │   │   ├── achievement.py      # 成就相关
│   │   │   ├── admin.py            # 管理员功能
│   │   │   ├── auth.py             # 认证授权
│   │   │   ├── blackjack.py        # 21点游戏
│   │   │   ├── donate.py           # Key投喂
│   │   │   ├── leaderboard.py      # 排行榜
│   │   │   ├── lottery.py          # 抽奖
│   │   │   ├── lucky_code.py       # 幸运密码
│   │   │   ├── quota_transfer.py   # 额度划转
│   │   │   ├── redemption.py       # 兑换码
│   │   │   ├── sign.py             # 签到
│   │   │   └── ...
│   │   ├── core/              # 核心模块
│   │   │   ├── dependencies.py     # 依赖注入
│   │   │   ├── exceptions.py       # 异常处理
│   │   │   ├── security.py         # 安全相关
│   │   │   └── password.py         # 密码工具
│   │   ├── models/            # 数据模型
│   │   │   ├── user.py             # 用户模型
│   │   │   ├── lottery.py          # 抽奖模型
│   │   │   ├── lucky_code.py       # 幸运密码模型
│   │   │   ├── achievement.py      # 成就模型
│   │   │   └── ...
│   │   ├── schemas/           # Pydantic 模型
│   │   ├── services/          # 业务逻辑层
│   │   │   ├── achievement_service.py
│   │   │   ├── balance_service.py
│   │   │   ├── lottery_service.py
│   │   │   ├── lucky_code_scheduler.py  # 幸运密码定时任务
│   │   │   ├── quota_transfer_service.py
│   │   │   └── ...
│   │   ├── utils/             # 工具函数
│   │   ├── config.py          # 配置文件
│   │   ├── database.py        # 数据库连接
│   │   └── main.py            # 应用入口
│   ├── .env                   # 环境变量
│   ├── requirements.txt       # Python 依赖
│   ├── run.py                 # 启动脚本
│   └── Dockerfile             # Docker 配置
│
├── frontend/                   # 前端项目
│   ├── src/
│   │   ├── api/               # API 接口封装
│   │   ├── assets/            # 静态资源
│   │   ├── components/        # 公共组件
│   │   ├── composables/       # 组合式函数
│   │   ├── layouts/           # 布局组件
│   │   ├── router/            # 路由配置
│   │   ├── stores/            # Pinia 状态管理
│   │   ├── styles/            # 全局样式
│   │   ├── utils/             # 工具函数
│   │   ├── views/             # 页面组件
│   │   │   ├── HomePage.vue        # 首页
│   │   │   ├── SignPage.vue        # 签到页
│   │   │   ├── LotteryPage.vue     # 抽奖页
│   │   │   ├── AchievementPage.vue # 成就页
│   │   │   ├── LeaderboardPage.vue # 排行榜
│   │   │   ├── QuotaTransfer.vue   # 额度划转
│   │   │   ├── DonatePage.vue      # Key投喂
│   │   │   ├── Admin.vue           # 管理后台
│   │   │   └── LuckyCode/          # 幸运密码模块
│   │   │       ├── BetPage.vue         # 下注页
│   │   │       ├── ResultsPage.vue     # 开奖结果
│   │   │       ├── MyPage.vue          # 我的下注
│   │   │       ├── LeaderboardPage.vue # 排行榜
│   │   │       ├── ShopPage.vue        # 商城
│   │   │       └── AdminPage.vue       # 管理页
│   │   ├── App.vue            # 根组件
│   │   └── main.js            # 入口文件
│   ├── public/                # 公共资源
│   ├── index.html             # HTML 模板
│   ├── package.json           # 依赖配置
│   ├── vite.config.js         # Vite 配置
│   └── Dockerfile             # Docker 配置
│
├── docker-compose.yml         # Docker Compose 配置
├── start_backend.ps1          # 后端启动脚本（Windows）
├── start_frontend.ps1         # 前端启动脚本（Windows）
└── README.md                  # 项目文档
```

## 🚀 快速开始

### 前置要求

- Python 3.9+
- Node.js 16+
- MySQL 8.0+（生产环境）
- Docker & Docker Compose（可选）

### 本地开发环境部署

#### 1. 克隆项目

```bash
git clone https://github.com/yourusername/lucky-donehub.git
cd lucky-donehub
```

#### 2. 后端部署

```bash
# 进入后端目录
cd backend

# 创建虚拟环境
python -m venv venv

# 激活虚拟环境
# Windows
venv\Scripts\activate
# Linux/Mac
source venv/bin/activate

# 安装依赖
pip install -r requirements.txt

# 复制环境变量文件并配置
cp .env.example .env
# 编辑 .env 文件，配置数据库连接等信息

# 初始化数据库（MySQL 环境）
python init_mysql.py

# 创建管理员账号（可选）
python create_admin.py

# 启动后端服务
python run.py
# 或使用 uvicorn
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

后端服务将在 `http://localhost:8000` 启动
API 文档地址：`http://localhost:8000/docs`

#### 3. 前端部署

```bash
# 进入前端目录
cd frontend

# 安装依赖
npm install

# 启动开发服务器
npm run dev
```

前端服务将在 `http://localhost:5173` 启动

### 使用 Docker 部署

```bash
# 在项目根目录下执行
docker-compose up -d

# 查看日志
docker-compose logs -f

# 停止服务
docker-compose down
```

服务端口映射：
- 前端：`http://localhost:5173`
- 后端：`http://localhost:8687`

### 生产环境部署

使用生产配置文件：

```bash
# 使用生产环境 Docker Compose
docker-compose -f docker-compose.prod.yml up -d
```

## 🔧 配置说明

### 后端环境变量（.env）

```bash
# 应用配置
APP_NAME=Lucky Hub
APP_VERSION=2.0.0
DEBUG=False
SECRET_KEY=your-secret-key-here

# 服务器配置
HOST=0.0.0.0
PORT=8000

# 数据库配置（MySQL）
DATABASE_URL=mysql+aiomysql://user:password@host:3306/game-hub?charset=utf8mb4

# 数据库配置（SQLite - 开发环境）
# DATABASE_URL=sqlite+aiosqlite:///./lucky.db

# LinuxDo OAuth2 配置
LINUXDO_CLIENT_ID=your-client-id
LINUXDO_CLIENT_SECRET=your-client-secret
LINUXDO_REDIRECT_URI=http://localhost:8000/api/auth/callback

# 前端 URL
FRONTEND_URL=http://localhost:5173

# DoneHub API 配置
DONEHUB_BASE_URL=https://api.yourdomain.com
DONEHUB_ACCESS_TOKEN=your-access-token
DONEHUB_DB_URL=mysql+aiomysql://user:password@host:3306/done-hub

# NewAPI 配置
NEWAPI_BASE_URL=https://api.yourdomain.com
NEWAPI_ADMIN_ACCESS_TOKEN=your-admin-token
NEWAPI_ADMIN_USER_ID=1
NEWAPI_DB_URL=mysql+aiomysql://user:password@host:3306/new-api

# GPT-Load 配置
GPT_LOAD_BASE_URL=http://your-gptload-url
GPT_LOAD_AUTH_KEY=your-auth-key
GPT_LOAD_DB_URL=mysql+aiomysql://user:password@host:3306/gpt-load

# JWT 配置
JWT_SECRET_KEY=your-jwt-secret-key
JWT_ALGORITHM=HS256
JWT_ACCESS_TOKEN_EXPIRE_MINUTES=10080

# 业务配置
SIGN_REWARD_MIN=500
SIGN_REWARD_MAX=1000
LOTTERY_COST=0
LOTTERY_MAX_DAILY_SPINS=5

# CORS 配置
CORS_ORIGINS=["http://localhost:5173","http://localhost:3000"]
```

### 前端环境变量

```bash
# .env.development
VITE_API_BASE_URL=http://localhost:8000

# .env.production
VITE_API_BASE_URL=https://api.yourdomain.com
```

## 📚 核心功能说明

### 1. 签到系统
- 每日签到获取随机奖励
- 连续签到获得额外奖励
- 签到记录查询

### 2. 抽奖系统
- 多等级奖励设置
- 每日免费抽奖次数
- 抽奖记录统计

### 3. 幸运密码彩票
- **多种玩法**：
  - 精确匹配：完全匹配密码
  - 包含匹配：密码包含关键字
  - 开头匹配：密码以关键字开头
  - 结尾匹配：密码以关键字结尾
- **自动开奖**：定时生成密码并结算
- **赔率计算**：不同玩法不同赔率
- **实时展示**：当前期号、倒计时、中奖记录
- **排行榜**：总收益、单期最高收益排行

### 4. 成就系统
- 多类型成就（签到、抽奖、额度划转等）
- 成就进度追踪
- 成就奖励自动发放
- 成就通知推送

### 5. 积分商城
- 使用积分兑换商品
- 特权购买（VIP 功能）
- 商品库存管理

### 6. 额度划转
- DoneHub → NewAPI 额度转换
- 每日限额控制
- 捐赠奖励机制
- 划转记录查询

### 7. Key 投喂（GPT-Load）
- 多渠道 Key 投喂
- WebSocket 实时更新
- 统计排行榜

### 8. 排行榜
- 积分排行
- 签到排行
- 抽奖排行
- 成就排行

### 9. 管理后台
- 用户管理
- 系统配置
- 数据统计
- 奖励设置

## 🔐 认证与授权

项目支持多种认证方式：

1. **LinuxDo OAuth2**：使用 LinuxDo 账号登录
2. **管理员密码**：管理后台独立认证
3. **JWT Token**：API 接口认证

## 📊 数据库架构

项目使用多数据库架构：

- **game-hub**：主数据库，存储用户、积分、抽奖等数据
- **done-hub**：DoneHub 平台数据（只读）
- **new-api**：NewAPI 平台数据
- **gpt-load**：GPT-Load 平台数据

## 🎨 开发指南

### API 文档

后端启动后访问：`http://localhost:8000/docs`

使用 Swagger UI 查看和测试所有 API 接口。

### 添加新功能

1. **后端开发流程**：
   ```
   models (数据模型) → schemas (请求/响应模型) → services (业务逻辑) → api (路由)
   ```

2. **前端开发流程**：
   ```
   api (接口封装) → composables (逻辑复用) → views (页面组件)
   ```

### 代码规范

- **后端**：遵循 PEP 8 规范，使用中文注释
- **前端**：遵循 Vue 3 风格指南，使用组合式 API
- **提交规范**：使用约定式提交（Conventional Commits）

## 🧪 测试

### 后端测试

```bash
# 运行所有测试
pytest

# 运行特定测试
pytest tests/test_api.py
```

### 前端测试

```bash
# 运行单元测试
npm run test

# 运行 E2E 测试
npm run test:e2e
```

## 📦 构建部署

### 前端构建

```bash
cd frontend
npm run build
```

构建产物在 `frontend/dist` 目录。

### 后端部署

推荐使用 Docker 部署或使用 systemd 服务：

```bash
# 使用 systemd（示例）
sudo nano /etc/systemd/system/lucky-hub.service

[Unit]
Description=Lucky Hub Backend
After=network.target

[Service]
Type=simple
User=www-data
WorkingDirectory=/path/to/lucky-donehub/backend
Environment="PATH=/path/to/venv/bin"
ExecStart=/path/to/venv/bin/uvicorn app.main:app --host 0.0.0.0 --port 8000

[Install]
WantedBy=multi-user.target
```

## 🛠️ 常用脚本

### Windows PowerShell 脚本

- `start_backend.ps1`：启动后端服务
- `start_frontend.ps1`：启动前端服务
- `deploy_package.ps1`：生产环境部署脚本

### Python 工具脚本

- `init_mysql.py`：初始化 MySQL 数据库
- `create_admin.py`：创建管理员账号
- `check_routes.py`：检查路由配置
- `check_user_role.py`：检查用户角色

## 🐛 故障排查

### 常见问题

1. **数据库连接失败**
   - 检查 `.env` 文件中的数据库配置
   - 确认数据库服务已启动
   - 检查防火墙和网络连接

2. **前端无法访问后端 API**
   - 检查 CORS 配置
   - 确认前端环境变量中的 API 地址正确
   - 检查后端服务是否正常运行

3. **OAuth2 登录失败**
   - 检查 LinuxDo 应用配置
   - 确认回调地址正确
   - 检查客户端 ID 和密钥

4. **定时任务未执行**
   - 查看后端日志
   - 检查 APScheduler 配置
   - 确认数据库连接正常

## 📄 License

本项目采用 [LICENSE](LICENSE) 协议开源。

## 👥 贡献指南

欢迎提交 Issue 和 Pull Request！

1. Fork 本仓库
2. 创建特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 提交 Pull Request

## 📞 联系方式

- 项目地址：[https://github.com/yourusername/lucky-donehub](https://github.com/yourusername/lucky-donehub)
- 问题反馈：[Issues](https://github.com/yourusername/lucky-donehub/issues)

## 🙏 致谢

感谢所有为本项目做出贡献的开发者！

---

⭐ 如果这个项目对你有帮助，请给一个 Star 支持一下！
