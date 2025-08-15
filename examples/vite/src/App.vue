<template>
  <div class="vue-app">
    <h1>{{ title }}</h1>
    
    <!-- 这些模板绑定会被扫描 -->
    <div 
      :data-api-url="apiEndpoint"
      v-bind:data-config="configUrl"
    >
      <button 
        @click="callApi"
        :data-endpoint="buttonEndpoint"
      >
        调用Vue API
      </button>
      
      <img 
        :src="imageUrl"
        :data-cdn="cdnUrl"
        alt="Vue示例图片"
      />
    </div>
    
    <div>
      <!-- 静态属性值也会被扫描 -->
      <span data-framework="vue">框架信息</span>
      <span :data-version="version">版本: {{ version }}</span>
    </div>
    
    <div>
      <p>API响应: {{ response }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

// Vue组件中的静态变量会被扫描
const API_ENDPOINT = 'https://vue-api.example.com'
const API_KEY = 'vue-key-123'

const config = {
  apiUrl: 'https://vue-config-api.example.com',
  timeout: 4000,
  retries: 2
}

// 这些变量会被扫描
const title = ref('Vue Static Variable Scanner')
const apiEndpoint = API_ENDPOINT
const configUrl = 'https://vue-config.example.com'
const buttonEndpoint = 'https://vue-button-api.example.com'
const imageUrl = 'https://vue-images.example.com/demo.jpg'
const cdnUrl = 'https://vue-cdn.example.com'
const version = '3.0.0'
const response = ref('')

const callApi = async () => {
  try {
    // 使用静态API端点
    const result = await fetch(API_ENDPOINT, {
      headers: {
        'Authorization': `Bearer ${API_KEY}`,
        'Content-Type': 'application/json'
      }
    })
    response.value = await result.text()
  } catch (error) {
    response.value = '调用失败: ' + error
  }
}
</script>

<style scoped>
.vue-app {
  padding: 20px;
  font-family: Arial, sans-serif;
}

button {
  background: #42b883;
  color: white;
  border: none;
  padding: 10px 20px;
  border-radius: 4px;
  cursor: pointer;
  margin: 10px 0;
}

button:hover {
  background: #369870;
}

img {
  max-width: 200px;
  margin: 10px 0;
}
</style>