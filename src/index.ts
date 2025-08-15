import { createUnplugin } from 'unplugin'
import type { Options } from './types'
import { ASTScanner } from './ast-scanner'
import { ResultManager } from './result-manager'

/**
 * 静态变量扫描插件上下文
 */
class ScannerContext {
  private astScanner: ASTScanner
  private resultManager: ResultManager
  private options: Required<Options>
  private fileCount = 0
  private outputTimer: NodeJS.Timeout | null = null

  constructor(options: Options) {
    // 默认选项
    this.options = Object.assign({
      include: /\.[jt]sx?$/,
      exclude: /node_modules/,
      debug: false,
      patterns: [],
      frameworks: { react: false, vue: false },
      outputPath: undefined,
      onScanComplete: undefined,
    }, options || {}) as Required<Options>

    // 创建AST扫描器和结果管理器
    this.astScanner = new ASTScanner(
      this.options.patterns,
      this.options.frameworks,
      this.options.debug,
    )
    this.resultManager = new ResultManager(this.options.debug)
  }

  /**
   * 判断文件是否需要处理
   */
  shouldTransform(id: string): boolean {
    if (this.options.exclude && this.testPattern(this.options.exclude, id))
      return false
    return this.testPattern(this.options.include, id)
  }

  /**
   * 测试文件路径是否匹配模式
   */
  private testPattern(pattern: RegExp | string | (RegExp | string)[], target: string): boolean {
    if (!pattern)
      return false

    // 如果是数组，只要有一个匹配就返回true
    if (Array.isArray(pattern)) {
      return pattern.some(p => this.testSinglePattern(p, target))
    }

    return this.testSinglePattern(pattern, target)
  }

  /**
   * 测试单个模式匹配
   */
  private testSinglePattern(pattern: RegExp | string, target: string): boolean {
    if (pattern instanceof RegExp) {
      return pattern.test(target)
    }

    // 字符串模式：检查文件路径是否包含该字符串
    return target.includes(pattern)
  }

  /**
   * 处理文件转换
   */
  handleTransform(code: string, id: string): null {
    if (this.options.debug) {
      console.log(`🔍 扫描文件: ${id}`)
    }

    // 使用AST扫描静态变量
    const scanResults = this.astScanner.scan(code, id)
    this.resultManager.addResults(scanResults)

    // 文件计数
    this.fileCount++

    // 在开发模式下，延迟输出结果以避免频繁输出
    if (process.env.NODE_ENV === 'development' || this.options.debug) {
      this.scheduleOutput()
    }

    // 不修改代码，只进行扫描
    return null
  }

  /**
   * 处理构建开始
   */
  handleBuildStart(): void {
    if (this.options.debug) {
      console.log('🔍 开始静态变量扫描...')
    }

    // 清空之前的结果和计数器
    this.resultManager.clear()
    this.fileCount = 0
    this.clearOutputTimer()
  }

  /**
   * 处理构建结束
   */
  handleBuildEnd(): void {
    if (this.options.debug) {
      console.log('✅ 静态变量扫描完成')
    }

    // 清除定时器并立即输出结果
    this.clearOutputTimer()
    this.outputResults()
  }

  /**
   * 安排延迟输出
   */
  private scheduleOutput(): void {
    this.clearOutputTimer()

    this.outputTimer = setTimeout(() => {
      this.outputResults()
    }, 1000) // 1秒后输出，给足够时间让所有文件都被扫描
  }

  /**
   * 清除输出定时器
   */
  private clearOutputTimer(): void {
    if (this.outputTimer) {
      clearTimeout(this.outputTimer)
      this.outputTimer = null
    }
  }

  /**
   * 输出扫描结果
   */
  private outputResults(): void {
    const results = this.resultManager.getAllResults()

    if (this.options.debug) {
      console.log(`📊 共扫描到 ${results.length} 个静态变量，处理了 ${this.fileCount} 个文件`)
    }

    // 只有在有结果时才输出
    if (results.length === 0) {
      if (this.options.debug) {
        console.log('📝 没有发现匹配的静态变量')
      }
      return
    }

    // 输出结果到文件
    if (this.options.outputPath) {
      this.resultManager.outputToFile(this.options.outputPath)
      if (this.options.debug) {
        console.log(`📄 结果已保存到: ${this.options.outputPath}`)
      }
    }

    // 输出结果到控制台
    if (this.options.debug) {
      this.resultManager.outputToConsole()
    }

    // 执行回调
    if (this.options.onScanComplete) {
      this.options.onScanComplete(results)
    }
  }
}

export default createUnplugin<Options | undefined>((options) => {
  const context = new ScannerContext(options || {})

  return {
    name: 'static-variable-scanner',

    transformInclude(id: string) {
      return context.shouldTransform(id)
    },

    transform(code: string, id: string) {
      return context.handleTransform(code, id)
    },

    buildStart() {
      return context.handleBuildStart()
    },

    buildEnd() {
      return context.handleBuildEnd()
    },
  }
})

// 导出类型和工具类
export * from './types'
export { ASTScanner } from './ast-scanner'
export { ResultManager } from './result-manager'
