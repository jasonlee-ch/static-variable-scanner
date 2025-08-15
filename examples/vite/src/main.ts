console.log('Static Variable Scanner Vite Example')

// 这些静态变量会被插件扫描
const API_URL = 'https://api.example.com'
const API_KEY = 'sk-1234567890abcdef'
const API_TIMEOUT = 5000

// 配置对象
const config = {
  endpoint: 'https://service.example.com/v1',
  retries: 3,
  debug: true,
}

// URL 相关变量
const baseUrl = 'https://app.example.com'
const websocketUrl = 'wss://realtime.example.com'

// 不会被匹配的普通变量
const normalVariable = 'this will not be matched'
const counter = 0

function init(): void {
  console.log('API URL:', API_URL)
  console.log('Base URL:', baseUrl)
  console.log('Config:', config)

  // 示例代码，插件会扫描这些静态变量
  const app = document.getElementById('app')
  if (app) {
    const paragraph = document.createElement('p')
    paragraph.textContent = `插件已扫描此文件中的静态变量`
    app.appendChild(paragraph)

    const info = document.createElement('div')
    info.innerHTML = `
      <h3>发现的静态变量示例:</h3>
      <ul>
        <li>API_URL: ${API_URL}</li>
        <li>API_KEY: ${API_KEY}</li>
        <li>baseUrl: ${baseUrl}</li>
        <li>websocketUrl: ${websocketUrl}</li>
      </ul>
    `
    app.appendChild(info)
  }
  console.log(normalVariable)
  console.log(counter)
  console.log(API_TIMEOUT)
}

init()
