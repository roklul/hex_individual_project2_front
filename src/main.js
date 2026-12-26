import 'bootstrap-icons/font/bootstrap-icons.css'
import './assets/styles/main.scss'
// Bootstrap JS（Collapse、Modal、Dropdown 等的 data-bs-* 互動）
import 'bootstrap'

import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'

const app = createApp(App)

app.use(createPinia())
app.use(router)

app.mount('#app')
