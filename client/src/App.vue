<template>
  <div class="app">
    <nav class="navbar">
      <div class="nav-content">
        <div class="nav-brand">
          <div class="brand-icon">📦</div>
          <h1>采购跟单系统</h1>
        </div>
        
        <div class="nav-links">
          <router-link to="/" class="nav-link" :class="{ active: $route.path === '/' }">
            <span class="icon">📊</span>
            <span>仪表盘</span>
          </router-link>
          
          <router-link to="/orders" class="nav-link" :class="{ active: $route.path.startsWith('/orders') }">
            <span class="icon">📋</span>
            <span>订单管理</span>
          </router-link>
        </div>
        
        <div class="nav-user">
          <div class="user-avatar">管</div>
          <span class="user-name">管理员</span>
        </div>
      </div>
    </nav>
    
    <main class="main-content">
      <router-view></router-view>
    </main>
  </div>
</template>

<script>
export default {
  name: 'App'
}
</script>

<style scoped>
.app {
  min-height: 100vh;
  background: var(--bg-secondary);
}

.navbar {
  background: white;
  border-bottom: 1px solid var(--border);
  position: sticky;
  top: 0;
  z-index: 100;
  box-shadow: var(--shadow-sm);
}

.nav-content {
  max-width: 1400px;
  margin: 0 auto;
  padding: 0 32px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 70px;
}

.nav-brand {
  display: flex;
  align-items: center;
  gap: 12px;
}

.brand-icon {
  font-size: 32px;
  line-height: 1;
}

.nav-brand h1 {
  font-size: 20px;
  font-weight: 700;
  background: linear-gradient(135deg, var(--primary) 0%, var(--primary-light) 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.nav-links {
  display: flex;
  gap: 8px;
}

.nav-link {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 20px;
  border-radius: var(--radius);
  text-decoration: none;
  color: var(--text-secondary);
  font-weight: 500;
  font-size: 14px;
  transition: all 0.2s ease;
}

.nav-link .icon {
  font-size: 18px;
}

.nav-link:hover {
  background: var(--bg-secondary);
  color: var(--text-primary);
}

.nav-link.active {
  background: var(--primary-bg);
  color: var(--primary);
}

.nav-user {
  display: flex;
  align-items: center;
  gap: 12px;
}

.user-avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--primary) 0%, var(--primary-light) 100%);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 600;
  font-size: 14px;
}

.user-name {
  font-size: 14px;
  font-weight: 500;
  color: var(--text-primary);
}

.main-content {
  max-width: 1400px;
  margin: 0 auto;
  padding: 32px;
}

@media (max-width: 768px) {
  .nav-content {
    padding: 0 16px;
  }
  
  .main-content {
    padding: 16px;
  }
  
  .nav-brand h1 {
    font-size: 16px;
  }
  
  .nav-link span:not(.icon) {
    display: none;
  }
  
  .user-name {
    display: none;
  }
}
</style>
