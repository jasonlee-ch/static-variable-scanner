import React from 'react'

// React组件中的静态变量
const API_ENDPOINT = 'https://react-api.example.com'
const config = {
  apiUrl: 'https://config-api.example.com',
  timeout: 3000,
}

interface AppProps {
  title?: string
}

export default function App({ title = 'React App' }: AppProps) {
  // 这些JSX props会被扫描
  return (
    <div className="app">
      <h1>{title}</h1>
      <div
        data-api-url={API_ENDPOINT}
        data-config={JSON.stringify(config)}
      >
        <button
          onClick={() => fetch(API_ENDPOINT)}
          data-endpoint="https://button-api.example.com"
        >
          调用API
        </button>

        <img
          src="https://example.com/image.jpg"
          alt="示例图片"
          data-cdn="https://cdn.example.com"
        />
      </div>

      <div>
        {/* 这些内联值也会被扫描 */}
        <span data-version="1.0.0">版本信息</span>
        <span data-build-url="https://build.example.com">构建信息</span>
      </div>
    </div>
  )
}
