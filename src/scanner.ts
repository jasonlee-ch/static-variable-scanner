import type { FrameworkConfig, ScanResult, StaticVariablePattern } from './types'

export class StaticVariableScanner {
  private patterns: StaticVariablePattern[]
  private frameworks: FrameworkConfig
  private debug: boolean

  constructor(patterns: StaticVariablePattern[] = [], frameworks: FrameworkConfig = {}, debug = false) {
    this.patterns = patterns
    this.frameworks = frameworks
    this.debug = debug
  }

  /**
   * 扫描代码中的静态变量
   */
  scan(code: string, filePath: string): ScanResult[] {
    const results: ScanResult[] = []

    try {
      // 处理不同框架的代码
      if (this.frameworks.vue && this.isVueFile(filePath)) {
        results.push(...this.scanVueFile(code, filePath))
      }
      else if (this.frameworks.react && this.isReactFile(filePath)) {
        results.push(...this.scanReactFile(code, filePath))
      }
      else {
        results.push(...this.scanJavaScript(code, filePath))
      }
    }
    catch (error) {
      if (this.debug) {
        console.error(`扫描文件 ${filePath} 时出错:`, error)
      }
    }

    return results
  }

  /**
   * 扫描普通JavaScript/TypeScript代码
   */
  private scanJavaScript(code: string, filePath: string): ScanResult[] {
    const results: ScanResult[] = []
    const lines = code.split('\n')

    lines.forEach((line, lineIndex) => {
      // 匹配变量声明
      const varMatches = [
        // eslint-disable-next-line regexp/no-super-linear-backtracking
        ...line.matchAll(/(?:const|let|var)\s+(\w+)\s*=\s*(.+?);?$/g),
        // eslint-disable-next-line regexp/no-super-linear-backtracking
        ...line.matchAll(/(\w+)\s*:\s*(.+?)(?:,|\}|$)/g), // 对象属性
      ]

      varMatches.forEach((match) => {
        const variableName = match[1]
        const variableValueStr = match[2]?.trim()

        if (this.shouldIncludeVariable(variableName, variableValueStr)) {
          const result = this.createScanResult(
            filePath,
            variableName,
            variableValueStr,
            lineIndex + 1,
            match.index || 0,
            line,
          )
          if (result) {
            results.push(result)
          }
        }
      })
    })

    return results
  }

  /**
   * 扫描React文件
   */
  private scanReactFile(code: string, filePath: string): ScanResult[] {
    const results = this.scanJavaScript(code, filePath)

    // 额外扫描JSX中的props
    const jsxPropMatches = code.matchAll(/(\w+)=\{([^}]+)\}/g)

    for (const match of jsxPropMatches) {
      const propName = match[1]
      const propValue = match[2]

      if (this.shouldIncludeVariable(propName, propValue)) {
        const lineNumber = this.getLineNumber(code, match.index || 0)
        const result = this.createScanResult(
          filePath,
          propName,
          propValue,
          lineNumber,
          match.index || 0,
          match[0],
        )
        if (result) {
          results.push(result)
        }
      }
    }

    return results
  }

  /**
   * 扫描Vue文件
   */
  private scanVueFile(code: string, filePath: string): ScanResult[] {
    const results: ScanResult[] = []

    // 提取script部分
    const scriptMatch = code.match(/<script[^>]*>([\s\S]*?)<\/script>/i)
    if (scriptMatch) {
      const scriptContent = scriptMatch[1]
      // const scriptOffset = scriptMatch.index || 0
      results.push(...this.scanJavaScript(scriptContent, filePath))
    }

    // 扫描template中的绑定
    const templateMatch = code.match(/<template[^>]*>([\s\S]*?)<\/template>/i)
    if (templateMatch) {
      const templateContent = templateMatch[1]
      const bindingMatches = templateContent.matchAll(/(?:v-bind:|:)(\w+)="([^"]+)"/g)

      for (const match of bindingMatches) {
        const propName = match[1]
        const propValue = match[2]

        if (this.shouldIncludeVariable(propName, propValue)) {
          const lineNumber = this.getLineNumber(code, (templateMatch.index || 0) + (match.index || 0))
          const result = this.createScanResult(
            filePath,
            propName,
            propValue,
            lineNumber,
            match.index || 0,
            match[0],
          )
          if (result) {
            results.push(result)
          }
        }
      }
    }

    return results
  }

  /**
   * 判断是否应该包含此变量
   */
  private shouldIncludeVariable(name: string, value: string): boolean {
    if (this.patterns.length === 0)
      return true

    return this.patterns.some((pattern) => {
      const nameMatches = pattern.name ? this.testPattern(pattern.name, name) : true
      const valueMatches = pattern.value ? this.testPattern(pattern.value, value) : true
      return nameMatches && valueMatches
    })
  }

  /**
   * 测试模式匹配
   */
  private testPattern(pattern: RegExp | string, target: string): boolean {
    if (pattern instanceof RegExp) {
      return pattern.test(target)
    }
    return target.includes(pattern)
  }

  /**
   * 创建扫描结果
   */
  private createScanResult(
    filePath: string,
    variableName: string,
    variableValueStr: string,
    line: number,
    column: number,
    sourceCode: string,
  ): ScanResult | null {
    try {
      const variableValue = this.parseValue(variableValueStr)
      const variableType = this.getValueType(variableValue)

      return {
        filePath,
        variableName,
        variableValue,
        variableType,
        location: {
          line,
          column,
          startPos: column,
          endPos: column + sourceCode.length,
        },
        matchedPattern: sourceCode,
      }
    }
    catch {
      return null
    }
  }

  /**
   * 解析变量值
   */
  private parseValue(valueStr: string): any {
    const trimmed = valueStr.trim()

    // 尝试解析为JSON
    try {
      return JSON.parse(trimmed)
    }
    catch {
      // 如果不是有效JSON，返回原字符串
      return trimmed
    }
  }

  /**
   * 获取值类型
   */
  private getValueType(value: any): string {
    if (value === null)
      return 'null'
    if (Array.isArray(value))
      return 'array'
    return typeof value
  }

  /**
   * 获取指定位置的行号
   */
  private getLineNumber(code: string, position: number): number {
    return code.substring(0, position).split('\n').length
  }

  /**
   * 判断是否为Vue文件
   */
  private isVueFile(filePath: string): boolean {
    return filePath.endsWith('.vue')
  }

  /**
   * 判断是否为React文件
   */
  private isReactFile(filePath: string): boolean {
    // eslint-disable-next-line regexp/no-unused-capturing-group
    return /\.(jsx|tsx)$/.test(filePath) || filePath.includes('react')
  }
}
