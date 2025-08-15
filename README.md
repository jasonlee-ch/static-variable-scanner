# static-variable-scanner

一个基于 [unplugin](https://github.com/unjs/unplugin) 的静态变量扫描插件，支持 Vite、Webpack、Rollup 和 esbuild。

## 特性

- � **静态变量扫描** - 扫描代码中的静态变量并输出位置信息
- ⚛️ **React 支持** - 扫描 JSX 组件中的 props 和静态值
- 🎨 **Vue 支持** - 扫描 Vue 单文件组件中的模板绑定和脚本变量
- 🎯 **模式匹配** - 支持变量名和变量值的正则表达式匹配
- 📍 **精确定位** - 提供变量在代码中的行号、列号和位置信息
- 📊 **结果统计** - 按文件、类型统计扫描结果
- 🚀 **多构建工具支持** - Vite、Webpack、Rollup、esbuild
- 📦 **TypeScript 支持**
- 🔥 **热重载开发**
- ✅ **单元测试**
- 📝 **ESLint 代码规范**
- 🏗️ **基于 pnpm 的现代化开发环境**

## 安装

```bash
pnpm install
```

## 开发

```bash
# 开发模式（监听文件变化）
pnpm dev

# 构建
pnpm build

# 运行测试
pnpm test

# 代码检查
pnpm lint

# 代码检查并修复
pnpm lint:fix

# 类型检查
pnpm typecheck
```

## 使用方法

### Vite

```typescript
// vite.config.ts
import { defineConfig } from 'vite'
import StaticVariableScanner from 'static-variable-scanner/vite'

export default defineConfig({
  plugins: [
    StaticVariableScanner({
      patterns: [
        { name: /API_/, type: ['string'] }, // 匹配以 API_ 开头的字符串变量
        { value: /^https?:\/\// }, // 匹配 URL 值
      ],
      frameworks: { react: true, vue: true }, // 启用框架支持
      outputPath: './scan-results.json', // 输出文件路径
      debug: true
    }),
  ],
})
```

### Rollup

```typescript
// rollup.config.js
import StaticVariableScanner from 'static-variable-scanner/rollup'

export default {
  plugins: [
    StaticVariableScanner({
      patterns: [
        { name: /CONFIG_/ }, // 匹配配置变量
        { value: /".*"/, type: ['string'] } // 匹配字符串字面量
      ],
      outputPath: './variables.json'
    }),
  ],
}
```

### Webpack

```typescript
// webpack.config.js
const StaticVariableScanner = require('static-variable-scanner/webpack')

module.exports = {
  plugins: [
    StaticVariableScanner({
      patterns: [
        { name: /ENDPOINT/ },
        { value: /localhost/ }
      ],
      frameworks: { react: true }
    }),
  ],
}
```

### esbuild

```typescript
// esbuild.config.js
import { build } from 'esbuild'
import StaticVariableScanner from 'static-variable-scanner/esbuild'

build({
  plugins: [
    StaticVariableScanner({
      patterns: [{ name: /API_KEY/ }],
      onScanComplete: (results) => {
        console.log(`发现 ${results.length} 个静态变量`)
      }
    }),
  ],
})
```

## 配置选项

```typescript
interface StaticVariablePattern {
  // 变量名匹配模式
  name?: RegExp | string
  // 变量值匹配模式
  value?: RegExp | string
  // 变量类型匹配（如: 'string', 'number', 'object'等）
  type?: string[]
}

interface FrameworkConfig {
  // 是否启用React支持
  react?: boolean
  // 是否启用Vue支持
  vue?: boolean
}

interface Options {
  // 需要处理的文件匹配规则
  include?: RegExp | string | (RegExp | string)[]
  // 需要排除的文件匹配规则
  exclude?: RegExp | string | (RegExp | string)[]
  // 是否启用调试模式
  debug?: boolean
  // 静态变量匹配模式配置
  patterns?: StaticVariablePattern[]
  // 框架支持配置
  frameworks?: FrameworkConfig
  // 扫描结果输出文件路径
  outputPath?: string
  // 结果回调函数
  onScanComplete?: (results: ScanResult[]) => void
}
```

## 使用示例

### 基础用法

```typescript
StaticVariableScanner({
  // 扫描所有以 API_ 开头的变量
  patterns: [
    { name: /^API_/ }
  ]
})
```

### 高级模式匹配

```typescript
StaticVariableScanner({
  patterns: [
    // 匹配 API 相关的字符串变量
    { name: /API_/, type: ['string'] },
    // 匹配所有 URL 值
    { value: /^https?:\/\// },
    // 匹配配置对象
    { name: /config/i, type: ['object'] },
    // 匹配端口号
    { name: /port/i, type: ['number'] }
  ]
})
```

### React 项目扫描

```typescript
StaticVariableScanner({
  frameworks: { react: true },
  patterns: [
    { name: /endpoint|url|api/i }, // 匹配 API 相关属性
    { value: /\.(env|config|json)$/ } // 匹配配置文件路径
  ],
  include: /\.(jsx|tsx)$/
})
```

### Vue 项目扫描

```typescript
StaticVariableScanner({
  frameworks: { vue: true },
  patterns: [
    { name: /api|endpoint/i },
    { value: /^\/api\// } // 匹配 API 路径
  ],
  include: /\.vue$/
})
```

## 扫描结果

扫描结果包含以下信息：

```typescript
interface ScanResult {
  filePath: string // 文件路径
  variableName: string // 变量名
  variableValue: any // 变量值
  variableType: string // 变量类型
  location: { // 位置信息
    line: number // 行号
    column: number // 列号
    startPos: number // 开始位置
    endPos: number // 结束位置
  }
  matchedPattern: string // 匹配的代码片段
}
```

### 输出示例

```json
{
  "scanTime": "2025-01-06T10:00:00.000Z",
  "statistics": {
    "totalFiles": 5,
    "totalVariables": 12,
    "byType": {
      "string": 8,
      "number": 2,
      "object": 2
    },
    "byFile": {
      "src/config.ts": 3,
      "src/api.ts": 4,
      "src/components/App.tsx": 5
    }
  },
  "results": [
    {
      "filePath": "src/config.ts",
      "variableName": "API_URL",
      "variableValue": "https://api.example.com",
      "variableType": "string",
      "location": {
        "line": 2,
        "column": 6,
        "startPos": 15,
        "endPos": 45
      },
      "matchedPattern": "const API_URL = \"https://api.example.com\""
    }
  ]
}
```

## 许可证

MIT
