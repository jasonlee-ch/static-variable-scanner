import { describe, expect, it } from 'vitest'
import unplugin, { ASTScanner, ResultManager } from '../src/index'

describe('static-variable-scanner', () => {
  it('should create plugin instance', () => {
    const plugin = unplugin({
      include: /\.ts$/,
      debug: true,
      frameworks: { react: true, vue: true },
    })

    expect(plugin).toBeDefined()
    expect(plugin.name).toBe('static-variable-scanner')
  })

  it('should handle transformInclude correctly', () => {
    const plugin = unplugin({
      include: /\.ts$/,
      exclude: /node_modules/,
    })

    // 测试include匹配
    expect(plugin.transformInclude?.('test.ts')).toBe(true)
    expect(plugin.transformInclude?.('test.js')).toBe(false)

    // 测试exclude匹配
    expect(plugin.transformInclude?.('node_modules/test.ts')).toBe(false)
  })

  it('should scan static variables correctly', () => {
    const results: any[] = []
    const plugin = unplugin({
      patterns: [
        { name: /API_/, type: ['string'] },
        { value: /^https?:\/\// },
      ],
      onScanComplete: (scanResults) => {
        results.push(...scanResults)
      },
    })

    const testCode = `
      const API_URL = "https://api.example.com"
      const API_KEY = "secret-key"
      const VERSION = 1.0
      let normalVar = "not-matched"
    `

    // 测试transform函数
    const result = plugin.transform?.(testCode, 'test.ts')
    expect(result).toBe(null) // 不修改代码
  })

  it('should use default options when none provided', () => {
    const plugin = unplugin()
    
    expect(plugin).toBeDefined()
    expect(plugin.name).toBe('static-variable-scanner')
  })

  it('should handle different include/exclude pattern types', () => {
    // 测试字符串模式
    const plugin1 = unplugin({
      include: '.ts',
      exclude: 'node_modules'
    })
    
    expect(plugin1.transformInclude?.('test.ts')).toBe(true)
    expect(plugin1.transformInclude?.('test.js')).toBe(false)
    expect(plugin1.transformInclude?.('node_modules/test.ts')).toBe(false)
    
    // 测试正则表达式模式
    const plugin2 = unplugin({
      include: /\.(ts|js)$/,
      exclude: /node_modules/
    })
    
    expect(plugin2.transformInclude?.('test.ts')).toBe(true)
    expect(plugin2.transformInclude?.('test.js')).toBe(true)
    expect(plugin2.transformInclude?.('test.vue')).toBe(false)
    expect(plugin2.transformInclude?.('node_modules/test.ts')).toBe(false)
    
    // 测试数组模式
    const plugin3 = unplugin({
      include: [/\.ts$/, '.vue'],
      exclude: ['node_modules', /dist/]
    })
    
    expect(plugin3.transformInclude?.('test.ts')).toBe(true)
    expect(plugin3.transformInclude?.('test.vue')).toBe(true)
    expect(plugin3.transformInclude?.('test.js')).toBe(false)
    expect(plugin3.transformInclude?.('node_modules/test.ts')).toBe(false)
    expect(plugin3.transformInclude?.('dist/test.ts')).toBe(false)
  })
})

describe('aSTScanner', () => {
  it('should scan JavaScript variables using AST', () => {
    const scanner = new ASTScanner([
      { name: /API_/ },
    ])

    const code = `
      const API_URL = "https://api.example.com";
      const USER_NAME = "test";
      let API_KEY = "secret";
    `

    const results = scanner.scan(code, 'test.js')

    expect(results.length).toBeGreaterThan(0)
    const apiVars = results.filter(r => r.variableName.startsWith('API_'))
    expect(apiVars.length).toBeGreaterThan(0)

    const apiUrl = results.find(r => r.variableName === 'API_URL')
    expect(apiUrl).toBeDefined()
    expect(apiUrl?.variableValue).toBe('https://api.example.com')
    expect(apiUrl?.variableType).toBe('string')
  })

  it('should scan object properties using AST', () => {
    const scanner = new ASTScanner([
      { name: /config|api/ },
    ])

    const code = `
      const config = {
        apiUrl: "https://api.test.com",
        timeout: 5000,
        debug: true
      };
    `

    const results = scanner.scan(code, 'config.js')

    expect(results.length).toBeGreaterThan(0)

    const configVar = results.find(r => r.variableName === 'config')
    expect(configVar).toBeDefined()
    expect(configVar?.variableType).toBe('object')

    const apiUrlProp = results.find(r => r.variableName === 'apiUrl')
    expect(apiUrlProp).toBeDefined()
    expect(apiUrlProp?.variableValue).toBe('https://api.test.com')
  })

  it('should scan React JSX props using AST', () => {
    const scanner = new ASTScanner(
      [{ name: /url|endpoint/ }],
      { react: true },
    )

    const code = `
      const Component = () => {
        const apiUrl = "https://api.test.com";
        return <div data-url={apiUrl} endpoint="https://endpoint.com" />;
      };
    `

    const results = scanner.scan(code, 'Component.jsx')

    expect(results.length).toBeGreaterThan(0)

    const apiUrlVar = results.find(r => r.variableName === 'apiUrl')
    expect(apiUrlVar).toBeDefined()
    expect(apiUrlVar?.variableValue).toBe('https://api.test.com')
  })

  it('should scan TypeScript with types', () => {
    const scanner = new ASTScanner([
      { name: /API_/, type: ['string'] },
    ])

    const code = `
      const API_URL: string = "https://api.example.com";
      const API_PORT: number = 3000;
      const API_CONFIG: object = { url: "test" };
    `

    const results = scanner.scan(code, 'test.ts')

    expect(results.length).toBeGreaterThan(0)

    // 应该只匹配字符串类型的API_变量
    const stringVars = results.filter(r => r.variableType === 'string' && r.variableName.startsWith('API_'))
    expect(stringVars.length).toBeGreaterThan(0)

    const apiUrl = results.find(r => r.variableName === 'API_URL')
    expect(apiUrl?.variableType).toBe('string')
  })

  it('should scan Vue SFC using AST', () => {
    const scanner = new ASTScanner(
      [{ name: /api|endpoint/ }],
      { vue: true },
    )

    const code = `
      <template>
        <div :api-url="apiEndpoint" v-bind:data-endpoint="dataEndpoint"></div>
      </template>
      <script setup>
        const apiEndpoint = "https://vue-api.com";
        const dataEndpoint = "https://vue-data.com";
      </script>
    `

    const results = scanner.scan(code, 'Component.vue')

    expect(results.length).toBeGreaterThan(0)

    // 应该扫描到script中的变量
    const scriptVars = results.filter(r => r.variableName.includes('api') || r.variableName.includes('endpoint'))
    expect(scriptVars.length).toBeGreaterThan(0)
  })
})

describe('resultManager', () => {
  it('should manage scan results correctly', () => {
    const manager = new ResultManager()

    const mockResults = [
      {
        filePath: 'test.js',
        variableName: 'API_URL',
        variableValue: 'https://api.test.com',
        variableType: 'string',
        location: { line: 1, column: 0, startPos: 0, endPos: 10 },
        matchedPattern: 'const API_URL = "https://api.test.com"',
      },
    ]

    manager.addResults(mockResults)

    expect(manager.getAllResults()).toHaveLength(1)
    expect(manager.findVariable('API_URL')).toHaveLength(1)
    expect(manager.findByType('string')).toHaveLength(1)

    const stats = manager.getStatistics()
    expect(stats.totalFiles).toBe(1)
    expect(stats.totalVariables).toBe(1)
    expect(stats.byType.string).toBe(1)
  })
})