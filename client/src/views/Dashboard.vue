<template>
  <div class="dashboard">
    <div class="page-header">
      <h2 class="page-title">数据概览</h2>
      <p class="page-subtitle">实时监控采购订单状态与关键指标</p>
    </div>

    <div v-if="loading" class="loading-container">
      <div class="loading"></div>
    </div>

    <div v-else>
      <!-- 统计卡片 -->
      <div class="stats-grid">
        <div class="stat-card card">
          <div class="stat-icon" style="background: var(--primary-bg); color: var(--primary);">📦</div>
          <div class="stat-content">
            <div class="stat-label">总订单数</div>
            <div class="stat-value">{{ stats.totalOrders }}</div>
            <div class="stat-trend positive">+12% 本月</div>
          </div>
        </div>

        <div class="stat-card card">
          <div class="stat-icon" style="background: var(--success-bg); color: var(--success);">✅</div>
          <div class="stat-content">
            <div class="stat-label">已完成</div>
            <div class="stat-value">{{ stats.completedOrders }}</div>
            <div class="stat-progress">
              <div class="progress-bar">
                <div class="progress-fill" :style="{ width: completionRate + '%', background: 'var(--success)' }"></div>
              </div>
              <span class="progress-text">{{ completionRate }}%</span>
            </div>
          </div>
        </div>

        <div class="stat-card card">
          <div class="stat-icon" style="background: var(--warning-bg); color: #B76E00;">⚙️</div>
          <div class="stat-content">
            <div class="stat-label">进行中</div>
            <div class="stat-value">{{ stats.inProgressOrders }}</div>
            <div class="stat-trend">生产/质检中</div>
          </div>
        </div>

        <div class="stat-card card">
          <div class="stat-icon" style="background: var(--error-bg); color: var(--error);">⚠️</div>
          <div class="stat-content">
            <div class="stat-label">待处理异常</div>
            <div class="stat-value">{{ stats.openExceptions }}</div>
            <div class="stat-trend negative" v-if="stats.openExceptions > 0">需要关注</div>
            <div class="stat-trend" v-else>暂无异常</div>
          </div>
        </div>

        <div class="stat-card card large">
          <div class="stat-icon" style="background: var(--info-bg); color: var(--info);">💰</div>
          <div class="stat-content">
            <div class="stat-label">总采购金额</div>
            <div class="stat-value">¥{{ formatAmount(stats.totalAmount) }}</div>
            <div class="stat-trend positive">+18% 环比上月</div>
          </div>
        </div>
      </div>

      <!-- 快捷操作 -->
      <div class="quick-actions card">
        <h3 class="section-title">快捷操作</h3>
        <div class="actions-grid">
          <router-link to="/orders/create" class="action-item">
            <div class="action-icon">➕</div>
            <div class="action-text">
              <div class="action-title">创建订单</div>
              <div class="action-desc">录入新的采购订单</div>
            </div>
          </router-link>

          <div class="action-item" @click="showImportDialog = true">
            <div class="action-icon">📤</div>
            <div class="action-text">
              <div class="action-title">批量导入</div>
              <div class="action-desc">从 Excel 导入订单</div>
            </div>
          </div>

          <router-link to="/orders?status=生产中" class="action-item">
            <div class="action-icon">🔍</div>
            <div class="action-text">
              <div class="action-title">跟进生产</div>
              <div class="action-desc">查看生产中的订单</div>
            </div>
          </router-link>

          <router-link to="/orders" class="action-item">
            <div class="action-icon">📊</div>
            <div class="action-text">
              <div class="action-title">查看报表</div>
              <div class="action-desc">订单统计与分析</div>
            </div>
          </router-link>
        </div>
      </div>

      <!-- 最近订单 -->
      <div class="recent-orders card">
        <div class="section-header">
          <h3 class="section-title">最近订单</h3>
          <router-link to="/orders" class="view-all">查看全部 →</router-link>
        </div>

        <div class="orders-list" v-if="recentOrders.length > 0">
          <div v-for="order in recentOrders" :key="order.id" class="order-item" @click="goToOrder(order.id)">
            <div class="order-info">
              <div class="order-number">{{ order.order_number }}</div>
              <div class="order-product">{{ order.product_name }}</div>
            </div>
            <div class="order-meta">
              <span class="badge" :class="getStatusClass(order.order_status)">
                {{ order.order_status }}
              </span>
              <span class="order-amount">¥{{ formatAmount(order.total_amount) }}</span>
            </div>
          </div>
        </div>
        <div v-else class="empty-state">
          <div class="empty-icon">📭</div>
          <p>暂无订单数据</p>
        </div>
      </div>
    </div>

    <!-- 导入对话框 -->
    <div v-if="showImportDialog" class="modal-overlay" @click="showImportDialog = false">
      <div class="modal" @click.stop>
        <div class="modal-header">
          <h3>批量导入订单</h3>
          <button class="close-btn" @click="showImportDialog = false">✕</button>
        </div>
        <div class="modal-body">
          <p class="import-tip">请上传包含订单信息的 Excel 或 CSV 文件</p>
          <p class="text-sm text-secondary mb-4">文件应包含：订单编号、产品名称、数量、单价等字段</p>
          <input type="file" accept=".xlsx,.xls,.csv" @change="handleFileUpload" class="mb-4">
          <div v-if="importPreview.length > 0" class="preview-section">
            <p class="font-medium mb-4">预览数据（前3条）：</p>
            <div class="preview-table">
              <div v-for="(item, index) in importPreview.slice(0, 3)" :key="index" class="preview-item">
                {{ item.order_number }} - {{ item.product_name }}
              </div>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" @click="showImportDialog = false">取消</button>
          <button class="btn btn-primary" @click="confirmImport" :disabled="importPreview.length === 0">
            确认导入 ({{ importPreview.length }} 条)
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { statisticsAPI, ordersAPI } from '../utils/api'

export default {
  name: 'Dashboard',
  setup() {
    const router = useRouter()
    const loading = ref(true)
    const stats = ref({
      totalOrders: 0,
      completedOrders: 0,
      inProgressOrders: 0,
      pendingOrders: 0,
      openExceptions: 0,
      totalAmount: 0
    })
    const recentOrders = ref([])
    const showImportDialog = ref(false)
    const importPreview = ref([])

    const completionRate = computed(() => {
      if (stats.value.totalOrders === 0) return 0
      return Math.round((stats.value.completedOrders / stats.value.totalOrders) * 100)
    })

    const fetchData = async () => {
      try {
        loading.value = true
        
        const [statsRes, ordersRes] = await Promise.all([
          statisticsAPI.get(),
          ordersAPI.getAll({ limit: 5 })
        ])
        
        stats.value = statsRes.data.data
        recentOrders.value = ordersRes.data.data
      } catch (error) {
        console.error('获取数据失败:', error)
      } finally {
        loading.value = false
      }
    }

    const formatAmount = (amount) => {
      return new Intl.NumberFormat('zh-CN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      }).format(amount)
    }

    const getStatusClass = (status) => {
      const statusMap = {
        '已完成': 'badge-success',
        '生产中': 'badge-warning',
        '质检中': 'badge-info',
        '待确认': 'badge-gray',
        '延期': 'badge-error'
      }
      return statusMap[status] || 'badge-gray'
    }

    const goToOrder = (id) => {
      router.push(`/orders/${id}`)
    }

    const handleFileUpload = (event) => {
      const file = event.target.files[0]
      if (!file) return

      // 这里简化处理，实际应该解析 Excel/CSV 文件
      // 示例数据
      importPreview.value = [
        { order_number: 'PO260106009', product_name: '示例产品1', quantity: 100, unit_price: 50, total_amount: 5000 },
        { order_number: 'PO260106010', product_name: '示例产品2', quantity: 200, unit_price: 30, total_amount: 6000 }
      ]
    }

    const confirmImport = async () => {
      try {
        await ordersAPI.import(importPreview.value)
        showImportDialog.value = false
        importPreview.value = []
        fetchData()
        alert('导入成功！')
      } catch (error) {
        console.error('导入失败:', error)
        alert('导入失败，请检查数据格式')
      }
    }

    onMounted(() => {
      fetchData()
    })

    return {
      loading,
      stats,
      recentOrders,
      completionRate,
      showImportDialog,
      importPreview,
      formatAmount,
      getStatusClass,
      goToOrder,
      handleFileUpload,
      confirmImport
    }
  }
}
</script>

<style scoped>
.dashboard {
  animation: fadeIn 0.3s ease;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

.page-header {
  margin-bottom: 32px;
}

.page-title {
  font-size: 28px;
  font-weight: 700;
  color: var(--text-primary);
  margin-bottom: 8px;
}

.page-subtitle {
  font-size: 15px;
  color: var(--text-secondary);
}

.loading-container {
  display: flex;
  justify-content: center;
  padding: 80px 0;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 20px;
  margin-bottom: 32px;
}

.stat-card {
  padding: 24px;
  display: flex;
  gap: 20px;
  transition: all 0.2s ease;
  cursor: pointer;
}

.stat-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow);
}

.stat-card.large {
  grid-column: span 2;
}

.stat-icon {
  width: 56px;
  height: 56px;
  border-radius: var(--radius-lg);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28px;
  flex-shrink: 0;
}

.stat-content {
  flex: 1;
}

.stat-label {
  font-size: 13px;
  color: var(--text-secondary);
  margin-bottom: 6px;
  font-weight: 500;
}

.stat-value {
  font-size: 32px;
  font-weight: 700;
  color: var(--text-primary);
  margin-bottom: 8px;
  line-height: 1;
}

.stat-trend {
  font-size: 13px;
  color: var(--text-tertiary);
}

.stat-trend.positive {
  color: var(--success);
}

.stat-trend.negative {
  color: var(--error);
}

.stat-progress {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 8px;
}

.progress-bar {
  flex: 1;
  height: 6px;
  background: var(--bg-tertiary);
  border-radius: 100px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  border-radius: 100px;
  transition: width 0.6s ease;
}

.progress-text {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-secondary);
  min-width: 40px;
}

.quick-actions {
  padding: 28px;
  margin-bottom: 32px;
}

.section-title {
  font-size: 18px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 20px;
}

.actions-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 16px;
}

.action-item {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 20px;
  background: var(--bg-secondary);
  border-radius: var(--radius-lg);
  cursor: pointer;
  transition: all 0.2s ease;
  text-decoration: none;
  color: inherit;
  border: 1.5px solid transparent;
}

.action-item:hover {
  background: var(--bg-primary);
  border-color: var(--primary);
  transform: translateY(-2px);
}

.action-icon {
  width: 48px;
  height: 48px;
  background: var(--primary-bg);
  border-radius: var(--radius);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
}

.action-text {
  flex: 1;
}

.action-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 4px;
}

.action-desc {
  font-size: 13px;
  color: var(--text-secondary);
}

.recent-orders {
  padding: 28px;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.view-all {
  font-size: 14px;
  color: var(--primary);
  text-decoration: none;
  font-weight: 500;
  transition: color 0.2s ease;
}

.view-all:hover {
  color: var(--primary-dark);
}

.orders-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.order-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  background: var(--bg-secondary);
  border-radius: var(--radius);
  cursor: pointer;
  transition: all 0.2s ease;
}

.order-item:hover {
  background: var(--primary-bg);
  transform: translateX(4px);
}

.order-info {
  flex: 1;
}

.order-number {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 4px;
}

.order-product {
  font-size: 13px;
  color: var(--text-secondary);
}

.order-meta {
  display: flex;
  align-items: center;
  gap: 16px;
}

.order-amount {
  font-size: 15px;
  font-weight: 600;
  color: var(--text-primary);
  min-width: 100px;
  text-align: right;
}

.empty-state {
  text-align: center;
  padding: 60px 20px;
  color: var(--text-tertiary);
}

.empty-icon {
  font-size: 64px;
  margin-bottom: 16px;
}

/* 模态框样式 */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  animation: fadeIn 0.2s ease;
}

.modal {
  background: white;
  border-radius: var(--radius-xl);
  max-width: 600px;
  width: 90%;
  max-height: 90vh;
  overflow: auto;
  box-shadow: var(--shadow-xl);
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 24px 28px;
  border-bottom: 1px solid var(--border);
}

.modal-header h3 {
  font-size: 18px;
  font-weight: 600;
}

.close-btn {
  width: 32px;
  height: 32px;
  border: none;
  background: var(--bg-secondary);
  border-radius: 50%;
  cursor: pointer;
  font-size: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
}

.close-btn:hover {
  background: var(--border);
}

.modal-body {
  padding: 28px;
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding: 20px 28px;
  border-top: 1px solid var(--border);
}

.import-tip {
  font-size: 15px;
  color: var(--text-primary);
  margin-bottom: 8px;
  font-weight: 500;
}

.preview-section {
  margin-top: 20px;
  padding: 16px;
  background: var(--bg-secondary);
  border-radius: var(--radius);
}

.preview-item {
  padding: 10px;
  background: white;
  border-radius: var(--radius-sm);
  margin-bottom: 8px;
  font-size: 13px;
}

.preview-item:last-child {
  margin-bottom: 0;
}

@media (max-width: 768px) {
  .stat-card.large {
    grid-column: span 1;
  }
  
  .actions-grid {
    grid-template-columns: 1fr;
  }
}
</style>
