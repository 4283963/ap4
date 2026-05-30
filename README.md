# 宣纸捞纸手艺记录系统

这是一个为宣纸手工作坊设计的捞纸师傅手艺记录系统，包含移动端、算法后端和管理端三个部分。

## 系统架构

```
┌─────────────┐         ┌─────────────┐         ┌─────────────┐
│             │         │             │         │             │
│  paper-app  │  ────►  │  paper-ai   │  ────►  │ paper-dash  │
│  (手机端)    │  上传   │  (算法后端) │  存储   │  (管理端)   │
│  React Native│  照片   │  Python     │  数据   │  React Web │
│             │         │  FastAPI    │         │  Ant Design│
└─────────────┘         └─────────────┘         └─────────────┘
```

## 项目结构

```
ap4/
├── paper-ai/              # Python 后端算法服务
│   ├── app/
│   │   ├── __init__.py    # FastAPI 应用入口
│   │   ├── api.py         # API 路由
│   │   ├── algorithm.py   # 厚度均匀度分析算法
│   │   ├── auth.py        # 认证模块
│   │   ├── config.py      # 配置
│   │   ├── database.py    # 数据库连接
│   │   ├── models.py      # 数据模型
│   │   └── schemas.py     # 数据验证
│   ├── uploads/           # 照片存储目录
│   ├── data/              # 数据库文件目录
│   ├── main.py            # 启动文件
│   └── requirements.txt   # Python 依赖
│
├── paper-app/             # React Native 移动端
│   ├── src/
│   │   ├── api/           # API 接口
│   │   ├── components/    # 通用组件
│   │   ├── navigation/    # 导航配置
│   │   ├── screens/       # 页面组件
│   │   └── utils/         # 工具函数
│   ├── App.tsx            # 应用入口
│   ├── package.json
│   └── app.json           # Expo 配置
│
└── paper-dash/            # Web 管理端
    ├── src/
    │   ├── api/           # API 接口
    │   ├── components/    # 通用组件
    │   ├── pages/         # 页面组件
    │   ├── store/         # 状态管理
    │   └── utils/         # 工具函数
    ├── public/            # 静态资源
    ├── index.html
    ├── main.tsx           # 应用入口
    └── package.json
```

## 功能说明

### 1. paper-ai (Python 后端)

**核心功能：**
- 接收移动端上传的捞纸动作照片
- 使用 OpenCV 进行图像分析，计算：
  - **厚度均匀度**：将图像分块计算灰度值标准差
  - **纸浆黏稠度**：分析 HSV 颜色空间和纹理特征
  - **水流状态**：分析 Sobel 边缘梯度和方向分布
- 综合评分判断是否合格
- 提供 RESTful API 供移动端和管理端调用

**技术栈：**
- FastAPI - Web 框架
- OpenCV + NumPy - 图像处理
- SQLAlchemy + SQLite - 数据存储
- JWT - 身份认证

**主要 API：**
| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/auth/login` | 登录获取 token |
| GET | `/api/masters` | 获取师傅列表 |
| POST | `/api/masters` | 新增师傅 |
| POST | `/api/records/upload` | 上传照片并分析 |
| GET | `/api/records` | 获取记录列表 |
| GET | `/api/stats/summary` | 获取汇总统计 |
| GET | `/api/stats/daily` | 获取每日统计 |
| GET | `/api/stats/masters` | 获取师傅统计 |

### 2. paper-app (React Native 移动端)

**核心功能：**
- 登录系统
- 选择当前捞纸师傅
- 相机拍照 / 相册选择
- 照片上传和实时分析结果展示
- 今日数据统计（捞纸数量、合格数、合格率）
- 历史记录查看和详情
- 分析结果展示（综合评分、厚度均匀度、黏稠度、水流状态）

**技术栈：**
- React Native + TypeScript
- Expo - 开发和构建工具
- Expo Camera - 相机功能
- React Navigation - 页面导航
- Axios - 网络请求
- AsyncStorage - 本地存储

### 3. paper-dash (Web 管理端)

**核心功能：**
- 登录系统
- **数据概览仪表盘**：
  - 今日捞纸数量、合格数、在岗师傅数、综合评分
  - 近两周趋势图（柱状图 + 折线图）
  - 质量分布饼图
  - 师傅合格率排名
  - 最近记录列表
- **捞纸记录管理**：
  - 按师傅、状态、时间范围筛选
  - 记录列表展示（照片缩略图、评分、状态）
  - 详情弹窗（大图、详细评分、分析结果）
- **师傅管理**：
  - 师傅信息 CRUD
  - 展示今日和累计合格率
  - 支持停用/启用师傅

**技术栈：**
- React 18 + TypeScript
- Vite - 构建工具
- Ant Design 5 - UI 组件库
- Tailwind CSS - 样式框架
- ECharts - 图表库
- Zustand - 状态管理
- React Router - 路由

## 快速启动

### 方式一：使用启动脚本（推荐）

```bash
# 1. 安装依赖
chmod +x start.sh
./start.sh install

# 2. 启动后端服务
./start.sh backend

# 3. 新开终端，启动管理端
./start.sh dash

# 4. 新开终端，启动移动端
./start.sh app
```

### 方式二：手动启动

#### 启动 paper-ai 后端

```bash
cd paper-ai

# 创建虚拟环境
python3 -m venv venv
source venv/bin/activate

# 安装依赖
pip install -r requirements.txt

# 启动服务 (端口 8000)
python main.py
```

API 文档：http://localhost:8000/docs

默认账号：`admin` / `admin123`

#### 启动 paper-dash 管理端

```bash
cd paper-dash

# 安装依赖
npm install

# 启动开发服务器 (端口 3000)
npm run dev
```

访问：http://localhost:3000

#### 启动 paper-app 移动端

```bash
cd paper-app

# 安装依赖
npm install

# 启动 Expo
npm start

# 然后：
# - 按 i 启动 iOS 模拟器
# - 按 a 启动 Android 模拟器
# - 或用手机 Expo Go 扫描二维码
```

## 默认数据

系统首次启动时会自动创建：

- **管理员账号**：admin / admin123
- **示例师傅**：
  - 李师傅 (EMP001) - 15年经验
  - 王师傅 (EMP002) - 20年经验
  - 张师傅 (EMP003) - 8年经验

## 算法原理

### 厚度均匀度分析

1. 将图片转为灰度图
2. 平均分成 5×5 = 25 个区块
3. 计算每个区块的平均灰度值
4. 计算 25 个区块灰度值的变异系数（标准差/均值）
5. 均匀度 = 1 - 变异系数 × 3

### 纸浆黏稠度分析

1. 转换到 HSV 颜色空间，提取纸浆区域（特定颜色范围）
2. 计算纸浆区域占比
3. 使用 Canny 边缘检测和 Laplacian 算子分析纹理
4. 综合计算黏稠度评分，判断是否在最佳范围（0.3-0.7）

### 水流状态分析

1. 使用 Sobel 算子计算 x 和 y 方向梯度
2. 计算梯度的幅度和方向
3. 分析梯度幅度的均值和标准差（流动强度和稳定性）
4. 分析梯度方向的分布均匀性
5. 综合计算水流状态评分

### 综合评分

```
综合评分 = 厚度均匀度 × 0.4 + 黏稠度 × 0.3 + 水流状态 × 0.3

合格条件：综合评分 >= 0.85
```

## 部署建议

### 生产环境部署

**paper-ai:**
- 使用 Gunicorn + Nginx 部署
- 数据库可更换为 PostgreSQL
- 图片存储可使用云存储（OSS/S3）

**paper-dash:**
- 执行 `npm run build` 构建静态文件
- 使用 Nginx 部署

**paper-app:**
- 使用 EAS Build 构建 iOS/Android 安装包
- 修改 `paper-app/src/api/config.ts` 中的 API 地址为实际服务器地址

### 性能优化

- 后端 API 可加入 Redis 缓存统计数据
- 图片上传可加入压缩预处理
- 算法分析可使用异步任务队列（Celery）

## 开发说明

### 目录约定

- `paper-ai/app/` - 后端源代码
- `paper-app/src/` - 移动端源代码
- `paper-dash/src/` - 管理端源代码

### 代码风格

- Python: 遵循 PEP 8 规范
- TypeScript: 使用 ESLint + Prettier
- 组件命名: PascalCase
- 函数命名: camelCase

### 扩展功能建议

1. 加入视频流实时分析
2. 增加深度学习模型提高准确率
3. 加入师傅技能评级系统
4. 生成月度/季度质量报告
5. 对接生产管理系统

## 许可证

MIT License
