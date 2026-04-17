import { createApp } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import App from './App.vue'
import Dashboard from './views/Dashboard.vue'
import OrderList from './views/OrderList.vue'
import OrderDetail from './views/OrderDetail.vue'
import CreateOrder from './views/CreateOrder.vue'
import './assets/styles.css'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: Dashboard },
    { path: '/orders', component: OrderList },
    { path: '/orders/create', component: CreateOrder },
    { path: '/orders/:id', component: OrderDetail }
  ]
})

const app = createApp(App)
app.use(router)
app.mount('#app')
