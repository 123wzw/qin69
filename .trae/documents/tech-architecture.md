## 1. 架构设计

```mermaid
flowchart TD
    "A[React前端]" -->|"HTTP POST /api/simulate"| "B[Express后端]"
    "B" -->|"spawn Python进程"| "C[Python计算引擎"]
    "C" -->|"JSON结果"| "B"
    "B" -->|"JSON响应"| "A"
    "A" -->|"Canvas渲染"| "D[声场热力图]"
```

前端（React + TypeScript + Tailwind）负责参数输入和结果可视化，Express后端接收参数后调用Python计算引擎执行瑞利-索末菲积分，计算完成后将声压幅值矩阵以JSON格式返回前端，前端使用Canvas渲染2D热力图。

## 2. 技术说明

- **前端**：React@18 + TypeScript + Tailwind CSS@3 + Vite
- **初始化工具**：vite-init
- **后端**：Express@4（TypeScript，ESM格式），作为Python计算引擎的中间层
- **计算引擎**：Python 3.x + NumPy，执行瑞利-索末菲积分计算
- **数据库**：无（纯计算工具，不需要持久化存储）
- **可视化**：HTML5 Canvas 原生渲染声场热力图（无需额外图表库）

## 3. 路由定义

| 路由 | 用途 |
|------|------|
| `/` | 仿真工作台主页面（参数输入 + 热力图可视化） |

## 4. API定义

### 4.1 仿真计算接口

**POST `/api/simulate`**

请求体：
```typescript
interface SimulateRequest {
  probe: {
    elementCount: number;    // 阵元数量 (8~128)
    pitch: number;           // 阵元间距 mm (0.1~2.0)
    frequency: number;       // 中心频率 MHz (1~20)
  };
  focus: {
    focalDepth: number;      // 焦距 mm (5~200)
    deflectionAngle: number; // 偏转角度 degree (-60~60)
  };
  media: Array<{
    name: string;            // 介质名称（如"钢"、"铝"、"空气"）
    velocity: number;        // 纵波声速 m/s
    density: number;         // 密度 kg/m³
    thickness: number;       // 层厚度 mm
  }>;
  grid: {
    xRange: [number, number]; // x轴范围 mm
    zRange: [number, number]; // z轴范围 mm
    resolution: number;       // 网格分辨率（每mm点数）
  };
}
```

响应体：
```typescript
interface SimulateResponse {
  pressure: number[][];       // 声压幅值矩阵 (2D数组)
  gridX: number[];            // x轴坐标数组 mm
  gridZ: number[];            // z轴坐标数组 mm
  maxPressure: number;        // 最大声压值
  focalPoint: { x: number; z: number }; // 实际焦点坐标
  beamWidth6dB: number;       // -6dB声束宽度 mm
  interfaces: number[];       // 介质界面z坐标数组 mm
}
```

## 5. 服务器架构图

```mermaid
flowchart LR
    "A[Express路由层]" --> "B[仿真服务层]"
    "B" --> "C[Python子进程调用]"
    "C" --> "D[NumPy计算引擎]"
```

Express路由层接收HTTP请求 → 仿真服务层校验参数并构建Python命令 → 调用Python子进程执行计算 → 解析Python输出的JSON结果 → 返回给前端

## 6. 数据模型

不适用（本项目为纯计算工具，不涉及数据库持久化）

### 6.1 Python计算引擎核心算法

瑞利-索末菲积分公式：

对于相控阵探头，空间中任意观测点P(x,z)的声压为各阵元贡献的叠加：

$$p(x,z) = \sum_{n=1}^{N} \frac{j \omega \rho v}{2\pi} \int_{S_n} \frac{e^{-jkr_n}}{r_n} dS_n$$

离散化近似：

$$p(x,z) \approx \sum_{n=1}^{N} A_n \frac{e^{-jkr_n}}{r_n} \cdot e^{j\phi_n}$$

其中：
- $N$ = 阵元数量
- $r_n$ = 第n个阵元中心到观测点的距离
- $k$ = 波数 ($2\pi f / c$)
- $\phi_n$ = 聚焦延迟相位（基于焦距和偏转角度计算）
- $A_n$ = 阵元振幅权重

多层介质处理：在界面处应用Snell定律计算透射系数和折射角，修正传播路径和相位。

Python计算流程：
1. 根据探头参数生成阵元坐标
2. 根据聚焦法则计算每个阵元的延迟时间
3. 建立空间网格
4. 对每个网格点，计算所有阵元的贡献叠加（含多层介质修正）
5. 取声压幅值的绝对值，归一化后返回
