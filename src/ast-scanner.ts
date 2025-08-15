import { parseSync } from '@swc/core'
import { parse as parseVue } from '@vue/compiler-sfc'
import type {
  Expression,
  JSXAttribute,
  ObjectExpression,
  VariableDeclaration,
} from '@swc/core'
import type { FrameworkConfig, ScanResult, StaticVariablePattern } from './types'

export class ASTScanner {
  private patterns: StaticVariablePattern[]
  private frameworks: FrameworkConfig
  private debug: boolean

  constructor(patterns: StaticVariablePattern[] = [], frameworks: FrameworkConfig = {}, debug = false) {
    this.patterns = patterns
    this.frameworks = frameworks
    this.debug = debug
  }

  /**
   * 使用AST扫描代码中的静态变量
   */
  scan(code: string, filePath: string): ScanResult[] {
    const results: ScanResult[] = []

    try {
      if (this.frameworks.vue && this.isVueFile(filePath)) {
        results.push(...this.scanVueFile(code, filePath))
      }
      else {
        results.push(...this.scanJavaScriptAST(code, filePath))
      }
    }
    catch (error) {
      if (this.debug) {
        console.error(`AST扫描文件 ${filePath} 时出错:`, error)
      }
    }

    return results
  }

  /**
   * 使用SWC解析JavaScript/TypeScript AST
   */
  private scanJavaScriptAST(code: string, filePath: string): ScanResult[] {
    const results: ScanResult[] = []

    try {
      const ast = parseSync(code, {
        syntax: this.getSyntax(filePath),
        tsx: this.isReactFile(filePath),
        jsx: this.isReactFile(filePath),
        decorators: true,
        dynamicImport: true,
      })

      this.visitNode(ast, results, filePath, code)
    }
    catch (error) {
      if (this.debug) {
        console.error(`解析AST失败 ${filePath}:`, error)
      }
    }

    return results
  }

  /**
   * 递归遍历AST节点
   */
  private visitNode(node: any, results: ScanResult[], filePath: string, sourceCode: string): void {
    if (!node || typeof node !== 'object')
      return

    // 处理变量声明
    if (node.type === 'VariableDeclaration') {
      this.handleVariableDeclaration(node as VariableDeclaration, results, filePath, sourceCode)
    }

    // 处理对象属性
    else if (node.type === 'ObjectExpression') {
      this.handleObjectExpression(node as ObjectExpression, results, filePath, sourceCode)
    }

    // 处理JSX属性 (React)
    else if (this.frameworks.react && node.type === 'JSXAttribute') {
      this.handleJSXAttribute(node as JSXAttribute, results, filePath, sourceCode)
    }

    // 递归处理子节点
    for (const key in node) {
      const child = node[key]
      if (Array.isArray(child)) {
        child.forEach(item => this.visitNode(item, results, filePath, sourceCode))
      }
      else if (child && typeof child === 'object') {
        this.visitNode(child, results, filePath, sourceCode)
      }
    }
  }

  /**
   * 处理变量声明
   */
  private handleVariableDeclaration(
    node: VariableDeclaration,
    results: ScanResult[],
    filePath: string,
    sourceCode: string,
  ): void {
    node.declarations.forEach((declarator) => {
      if (declarator.type === 'VariableDeclarator' && declarator.id.type === 'Identifier') {
        const variableName = declarator.id.value

        if (declarator.init) {
          const variableValue = this.extractValue(declarator.init)
          const variableType = this.getValueType(variableValue)

          if (this.shouldIncludeVariable(variableName, variableValue)) {
            // 使用id的span作为备选，如果declarator.span不存在
            const span = declarator.span || declarator.id.span || { start: 0, end: 0 }
            const location = this.getLocationFromSpan(span, sourceCode)
            const matchedPattern = this.getCodeFromSpan(span, sourceCode) || `${variableName} = ${JSON.stringify(variableValue)}`

            results.push({
              filePath,
              variableName,
              variableValue,
              variableType,
              location,
              matchedPattern,
            })
          }
        }
      }
    })
  }

  /**
   * 处理对象表达式
   */
  private handleObjectExpression(
    node: ObjectExpression,
    results: ScanResult[],
    filePath: string,
    sourceCode: string,
  ): void {
    node.properties.forEach((prop) => {
      if (prop.type === 'KeyValueProperty') {
        let propertyName = ''

        // 获取属性名
        if (prop.key.type === 'Identifier') {
          propertyName = prop.key.value
        }
        else if (prop.key.type === 'StringLiteral') {
          propertyName = prop.key.value
        }

        const propertyValue = this.extractValue(prop.value)
        const propertyType = this.getValueType(propertyValue)

        if (this.shouldIncludeVariable(propertyName, propertyValue)) {
          // 使用key的span作为备选，如果prop.span不存在
          const span = (prop as any).span || prop.key.span || { start: 0, end: 0 }
          const location = this.getLocationFromSpan(span, sourceCode)
          const matchedPattern = this.getCodeFromSpan(span, sourceCode) || `${propertyName}: ${JSON.stringify(propertyValue)}`

          results.push({
            filePath,
            variableName: propertyName,
            variableValue: propertyValue,
            variableType: propertyType,
            location,
            matchedPattern,
          })
        }
      }
    })
  }

  /**
   * 处理JSX属性 (React)
   */
  private handleJSXAttribute(
    node: JSXAttribute,
    results: ScanResult[],
    filePath: string,
    sourceCode: string,
  ): void {
    if (node.name.type === 'Identifier') {
      const attrName = node.name.value
      let attrValue: any = null

      if (node.value) {
        if (node.value.type === 'StringLiteral') {
          attrValue = node.value.value
        }
        else if (node.value.type === 'JSXExpressionContainer') {
          attrValue = this.extractValue(node.value.expression)
        }
      }

      if (attrValue !== null && this.shouldIncludeVariable(attrName, attrValue)) {
        // 使用name的span作为备选，如果node.span不存在
        const span = node.span || node.name.span || { start: 0, end: 0 }
        const location = this.getLocationFromSpan(span, sourceCode)
        const matchedPattern = this.getCodeFromSpan(span, sourceCode) || `${attrName}=${JSON.stringify(attrValue)}`

        results.push({
          filePath,
          variableName: attrName,
          variableValue: attrValue,
          variableType: this.getValueType(attrValue),
          location,
          matchedPattern,
        })
      }
    }
  }

  /**
   * 扫描Vue单文件组件
   */
  private scanVueFile(code: string, filePath: string): ScanResult[] {
    const results: ScanResult[] = []

    try {
      const { descriptor } = parseVue(code, { filename: filePath })

      // 扫描script部分
      if (descriptor.script?.content) {
        const scriptResults = this.scanJavaScriptAST(descriptor.script.content, filePath)
        results.push(...scriptResults)
      }

      if (descriptor.scriptSetup?.content) {
        const setupResults = this.scanJavaScriptAST(descriptor.scriptSetup.content, filePath)
        results.push(...setupResults)
      }

      // 扫描template部分的绑定
      if (descriptor.template?.content) {
        const templateResults = this.scanVueTemplate(descriptor.template.content, filePath)
        results.push(...templateResults)
      }
    }
    catch (error) {
      if (this.debug) {
        console.error(`解析Vue文件失败 ${filePath}:`, error)
      }
    }

    return results
  }

  /**
   * 扫描Vue模板绑定
   */
  private scanVueTemplate(templateContent: string, filePath: string): ScanResult[] {
    const results: ScanResult[] = []

    // 匹配Vue指令绑定
    const bindingRegex = /(?:v-bind:|:)([a-zA-Z-]+)=["']([^"']+)["']/g
    let match = bindingRegex.exec(templateContent)

    while (match !== null) {
      const [fullMatch, attrName, attrValue] = match

      if (this.shouldIncludeVariable(attrName, attrValue)) {
        const lines = templateContent.substring(0, match.index).split('\n')
        const line = lines.length
        const column = lines[lines.length - 1].length

        results.push({
          filePath,
          variableName: attrName,
          variableValue: attrValue,
          variableType: 'string',
          location: {
            line,
            column,
            startPos: match.index,
            endPos: match.index + fullMatch.length,
          },
          matchedPattern: fullMatch,
        })
      }
      match = bindingRegex.exec(templateContent)
    }

    return results
  }

  /**
   * 从AST节点提取值
   */
  private extractValue(node: Expression): any {
    switch (node.type) {
      case 'StringLiteral':
        return node.value
      case 'NumericLiteral':
        return node.value
      case 'BooleanLiteral':
        return node.value
      case 'NullLiteral':
        return null
      case 'ArrayExpression':
        return node.elements.map(elem => elem ? this.extractValue(elem.expression) : null)
      case 'ObjectExpression':
      {
        const obj: any = {}
        node.properties.forEach((prop) => {
          if (prop.type === 'KeyValueProperty') {
            const key = prop.key.type === 'Identifier'
              ? prop.key.value
              : prop.key.type === 'StringLiteral' ? prop.key.value : 'unknown'
            obj[key] = this.extractValue(prop.value)
          }
        })
        return obj
      }
      case 'Identifier':
        return `{{${node.value}}}` // 标记为变量引用
      default:
        return `{{${node.type}}}` // 复杂表达式的类型标记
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
   * 从span获取位置信息
   * interface Span {
   * start: number  // 起始位置（字符索引）
   * end: number    // 结束位置（字符索引）
   * }
   */
  private getLocationFromSpan(span: any, sourceCode: string): {
    line: number
    column: number
    startPos: number
    endPos: number
  } {
    if (!span) {
      return {
        line: 1,
        column: 0,
        startPos: 0,
        endPos: 0,
      }
    }

    const startPos = span.start || 0
    const endPos = span.end || startPos
    const beforeStart = sourceCode.substring(0, startPos)
    const lines = beforeStart.split('\n')

    return {
      line: lines.length,
      column: lines[lines.length - 1].length,
      startPos,
      endPos,
    }
  }

  /**
   * 从span获取代码片段
   */
  private getCodeFromSpan(span: any, sourceCode: string): string {
    if (!span) {
      return ''
    }

    const start = span.start || 0
    const end = span.end || start

    if (start >= sourceCode.length || end > sourceCode.length || start > end) {
      return ''
    }

    return sourceCode.substring(start, end)
  }

  /**
   * 判断是否应该包含此变量
   */
  private shouldIncludeVariable(name: string, value: any): boolean {
    if (this.patterns.length === 0)
      return true

    const valueStr = typeof value === 'string' ? value : JSON.stringify(value)

    return this.patterns.some((pattern) => {
      const nameMatches = pattern.name ? this.testPattern(pattern.name, name) : true
      const valueMatches = pattern.value ? this.testPattern(pattern.value, valueStr) : true
      const typeMatches = pattern.type ? pattern.type.includes(this.getValueType(value)) : true

      return nameMatches && valueMatches && typeMatches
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
   * 获取SWC语法配置
   */
  private getSyntax(filePath: string): 'typescript' | 'ecmascript' {
    return /\.tsx?$/.test(filePath) ? 'typescript' : 'ecmascript'
  }

  /**
   * 判断是否为React文件
   */
  private isReactFile(filePath: string): boolean {
    return /\.(jsx|tsx)$/.test(filePath) || filePath.includes('react')
  }

  /**
   * 判断是否为Vue文件
   */
  private isVueFile(filePath: string): boolean {
    return filePath.endsWith('.vue')
  }
}
