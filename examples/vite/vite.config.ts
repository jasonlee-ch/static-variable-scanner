import { defineConfig } from 'vite'
import StaticVariableScanner from '../../src/vite'

export default defineConfig({
  plugins: [
    StaticVariableScanner({
      patterns: [
        { name: /API_/, type: ['string'] }, // 匹配以 API_ 开头的字符串变量
        { value: /^https?:\/\// }, // 匹配 URL 值
        { name: /config/i, type: ['object'] }, // 匹配配置对象
        { name: /endpoint|url/i }, // 匹配端点或URL相关变量
      ],
      frameworks: { react: true, vue: true }, // 启用 React 和 Vue 支持
      outputPath: './static-variables.json', // 输出文件路径
      debug: true,
      onScanComplete: (results) => {
        console.log(`\n🔍 静态变量扫描完成！发现 ${results.length} 个匹配的变量`)
        if (results.length > 0) {
          console.log('前5个结果:')
          results.slice(0, 5).forEach((result, index) => {
            console.log(`  ${index + 1}. ${result.variableName} (${result.variableType}) 在 ${result.filePath}:${result.location.line}`)
          })
        }
      },
    }),
  ],
})
