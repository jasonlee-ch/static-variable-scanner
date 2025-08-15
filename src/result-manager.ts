import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import type { ScanResult } from './types'

export class ResultManager {
  private results: ScanResult[] = []
  private debug: boolean

  constructor(debug = false) {
    this.debug = debug
  }

  /**
   * 添加扫描结果
   */
  addResults(results: ScanResult[]): void {
    this.results.push(...results)

    if (this.debug && results.length > 0) {
      console.log(`发现 ${results.length} 个静态变量:`)
      results.forEach((result) => {
        console.log(`  - ${result.filePath}:${result.location.line} ${result.variableName} = ${JSON.stringify(result.variableValue)}`)
      })
    }
  }

  /**
   * 获取所有结果
   */
  getAllResults(): ScanResult[] {
    return [...this.results]
  }

  /**
   * 按文件分组获取结果
   */
  getResultsByFile(): Record<string, ScanResult[]> {
    const grouped: Record<string, ScanResult[]> = {}

    this.results.forEach((result) => {
      if (!grouped[result.filePath]) {
        grouped[result.filePath] = []
      }
      grouped[result.filePath].push(result)
    })

    return grouped
  }

  /**
   * 获取统计信息
   */
  getStatistics(): {
    totalFiles: number
    totalVariables: number
    byType: Record<string, number>
    byFile: Record<string, number>
  } {
    const byType: Record<string, number> = {}
    const byFile: Record<string, number> = {}
    const files = new Set<string>()

    this.results.forEach((result) => {
      files.add(result.filePath)

      // 按类型统计
      byType[result.variableType] = (byType[result.variableType] || 0) + 1

      // 按文件统计
      byFile[result.filePath] = (byFile[result.filePath] || 0) + 1
    })

    return {
      totalFiles: files.size,
      totalVariables: this.results.length,
      byType,
      byFile,
    }
  }

  /**
   * 输出结果到文件
   */
  outputToFile(outputPath: string): void {
    try {
      // 确保目录存在
      const dir = dirname(outputPath)
      mkdirSync(dir, { recursive: true })

      const output = {
        scanTime: new Date().toISOString(),
        statistics: this.getStatistics(),
        results: this.results,
        resultsByFile: this.getResultsByFile(),
      }

      console.log(`保存扫描结果到: ${outputPath}`)

      writeFileSync(outputPath, JSON.stringify(output, null, 2))

      if (this.debug) {
        console.log(`扫描结果已保存到: ${outputPath}`)
      }
    }
    catch (error) {
      console.error('保存扫描结果失败:', error)
    }
  }

  /**
   * 输出结果到控制台
   */
  outputToConsole(): void {
    const stats = this.getStatistics()

    console.log('\n=== 静态变量扫描结果 ===')
    console.log(`总计: ${stats.totalVariables} 个变量，${stats.totalFiles} 个文件`)

    console.log('\n按类型统计:')
    Object.entries(stats.byType).forEach(([type, count]) => {
      console.log(`  ${type}: ${count}`)
    })

    console.log('\n按文件统计:')
    Object.entries(stats.byFile).forEach(([file, count]) => {
      console.log(`  ${file}: ${count}`)
    })

    if (this.results.length > 0) {
      console.log('\n详细结果:')
      this.results.forEach((result) => {
        console.log(`  📍 ${result.filePath}:${result.location.line}:${result.location.column}`)
        console.log(`     变量: ${result.variableName} (${result.variableType})`)
        console.log(`     值: ${JSON.stringify(result.variableValue)}`)
        console.log(`     代码: ${result.matchedPattern}`)
        console.log('')
      })
    }
  }

  /**
   * 清空结果
   */
  clear(): void {
    this.results = []
  }

  /**
   * 根据条件过滤结果
   */
  filter(predicate: (result: ScanResult) => boolean): ScanResult[] {
    return this.results.filter(predicate)
  }

  /**
   * 查找特定变量
   */
  findVariable(name: string): ScanResult[] {
    return this.results.filter(result => result.variableName === name)
  }

  /**
   * 查找特定类型的变量
   */
  findByType(type: string): ScanResult[] {
    return this.results.filter(result => result.variableType === type)
  }
}
