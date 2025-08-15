export interface StaticVariablePattern {
  /**
   * 变量名匹配模式
   */
  name?: RegExp | string

  /**
   * 变量值匹配模式
   */
  value?: RegExp | string

  /**
   * 变量类型匹配（如: 'string', 'number', 'object'等）
   */
  type?: string[]
}

export interface FrameworkConfig {
  /**
   * 是否启用React支持
   */
  react?: boolean

  /**
   * 是否启用Vue支持
   */
  vue?: boolean
}

export interface ScanResult {
  /**
   * 文件路径
   */
  filePath: string

  /**
   * 变量名
   */
  variableName: string

  /**
   * 变量值
   */
  variableValue: any

  /**
   * 变量类型
   */
  variableType: string

  /**
   * 代码位置信息
   */
  location: {
    line: number
    column: number
    startPos: number
    endPos: number
  }

  /**
   * 匹配的模式
   */
  matchedPattern: string
}

export interface Options {
  /**
   * 需要处理的文件匹配规则
   * @default /\.[jt]sx?$/
   */
  include?: RegExp | string | (RegExp | string)[]

  /**
   * 需要排除的文件匹配规则
   * @default /node_modules/
   */
  exclude?: RegExp | string | (RegExp | string)[]

  /**
   * 是否启用调试模式
   * @default false
   */
  debug?: boolean

  /**
   * 静态变量匹配模式配置
   */
  patterns?: StaticVariablePattern[]

  /**
   * 框架支持配置
   */
  frameworks?: FrameworkConfig

  /**
   * 扫描结果输出文件路径
   */
  outputPath?: string

  /**
   * 结果回调函数
   */
  onScanComplete?: (results: ScanResult[]) => void
}
