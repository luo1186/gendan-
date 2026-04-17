<template>
  <div class="order-detail" v-if="!loading && order">
    <!-- 页面头部 -->
    <div class="page-header">
      <div>
        <button class="back-btn" @click="$router.back()">
          ← 返回
        </button>
        <h2 class="page-title">订单详情</h2>
        <div class="order-meta">
          <span class="badge" :class="getStatusClass(order.order_status)">
            {{ order.order_status }}
          </span>
          <span class="text-secondary">创建于 {{ formatDate(order.created_at) }}</span>
        </div>
      </div>
      <div class="header-actions">
        <button class="btn btn-secondary">编辑订单</button>
        <button class="btn btn-primary" @click="showFollowDialog = true">添加跟进</button>
      </div>
    </div>

    <!-- 订单基本信息 -->
    <div class="info-grid">
      <div class="card info-card">
        <h3 class="card-title">基本信息</h3>
        <div class="info-rows">
          <div class="info-row">
            <span class="label">订单编号</span>
            <span class="value">{{ order.order_number }}</span>
          </div>
          <div class="info-row">
            <span class="label">产品名称</span>
            <span class="value">{{ order.product_name }}</span>
          </div>
          <div class="info-row">
            <span class="label">采购主体</span>
            <span class="value">{{ order.purchase_entity }}</span>
          </div>
          <div class="info-row">
            <span class="label">供应商</span>
            <span class="value">{{ order.supplier || '-' }}</span>
          </div>
        </div>
      </div>

      <div class="card info-card">
        <h3 class="card-title">订单详情</h3>
        <div class="info-rows">
          <div class="info-row">
            <span class="label">订单类型</span>
            <span class="value">{{ order.order_type }}</span>
          </div>
          <div class="info-row">
            <span class="label">产品类型</span>
            <span class="value">{{ order.product_type }}</span>
          </div>
          <div class="info-row">
            <span class="label">下单数量</span>
            <span class="value">{{ order.quantity }}</span>
          </div>
          <div class="info-row">
            <span class="label">辅料库存</span>
            <span class="value">{{ order.material_stock }}</span>
          </div>
        </div>
      </div>

      <div class="card info-card">
        <h3 class="card-title">金额信息</h3>
        <div class="info-rows">
          <div class="info-row">
            <span class="label">单价</span>
            <span class="value">¥{{ formatAmount(order.unit_price) }}</span>
          </div>
          <div class="info-row">
            <span class="label">税率</span>
            <span class="value">{{ order.tax_rate }}%</span>
          </div>
          <div class="info-row">
            <span class="label">发票类型</span>
            <span class="value">{{ order.invoice_type }}</span>
          </div>
          <div class="info-row highlight">
            <span class="label">订单总额</span>
            <span class="value total">¥{{ formatAmount(order.total_amount) }}</span>
          </div>
        </div>
      </div>

      <div class="card info-card">
        <h3 class="card-title">交期信息</h3>
        <div class="info-rows">
          <div class="info-row">
            <span class="label">预计交期</span>
            <span class="value">{{ order.expected_delivery_date || '-' }}</span>
          </div>
          <div class="info-row">
            <span class="label">实际交期</span>
            <span class="value">{{ order.actual_delivery_date || '未完成' }}</span>
          </div>
          <div class="info-row">
            <span class="label">是否合拍</span>
            <span class="value">{{ order.is_combined }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 生产进度 -->
    <div class="card progress-section">
      <h3 class="card-title">生产进度跟踪</h3>
      
      <div class="progress-timeline">
        <div 
          v-for="(stage, index) in progress" 
          :key="stage.id" 
          class="timeline-item"
          :class="{
            completed: stage.status === 'completed',
            active: stage.status === 'in_progress',
            pending: stage.status === 'pending'
          }"
        >
          <div class="timeline-marker">
            <div class="marker-circle">
              <span v-if="stage.status === 'completed'">✓</span>
              <span v-else-if="stage.status === 'in_progress'">●</span>
              <span v-else>○</span>
            </div>
            <div class="marker-line" v-if="index < progress.length - 1"></div>
          </div>
          
          <div class="timeline-content" @click="editProgress(stage)">
            <div class="stage-header">
              <h4 class="stage-name">{{ stage.stage_name }}</h4>
              <span class="stage-percent">{{ stage.progress_percent }}%</span>
            </div>
            
            <div class="stage-progress">
              <div class="progress-bar">
                <div 
                  class="progress-fill" 
                  :style="{ width: stage.progress_percent + '%' }"
                ></div>
              </div>
            </div>
            
            <div class="stage-meta" v-if="stage.start_time || stage.notes">
              <span v-if="stage.start_time" class="text-xs text-secondary">
                开始: {{ formatDate(stage.start_time) }}
              </span>
              <span v-if="stage.end_time" class="text-xs text-secondary">
                完成: {{ formatDate(stage.end_time) }}
              </span>
              <p v-if="stage.notes" class="stage-notes">{{ stage.notes }}</p>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 跟进记录和异常 -->
    <div class="tabs-section">
      <div class="tabs">
        <button 
          class="tab" 
          :class="{ active: activeTab === 'follow' }"
          @click="activeTab = 'follow'"
        >
          跟进记录 ({{ followRecords.length }})
        </button>
        <button 
          class="tab"
          :class="{ active: activeTab === 'exceptions' }"
          @click="activeTab = 'exceptions'"
        >
          异常处理 ({{ exceptions.length }})
        </button>
      </div>

      <!-- 跟进记录 -->
      <div class="card tab-content" v-show="activeTab === 'follow'">
        <div v-if="followRecords.length === 0" class="empty-state">
          <p>暂无跟进记录</p>
          <button class="btn btn-primary btn-sm" @click="showFollowDialog = true">
            添加第一条记录
          </button>
        </div>
        
        <div v-else class="follow-list">
          <div v-for="record in followRecords" :key="record.id" class="follow-item">
            <div class="follow-header">
              <div class="follower-info">
                <div class="follower-avatar">{{ record.follower[0] }}</div>
                <div>
                  <div class="follower-name">{{ record.follower }}</div>
                  <div class="follow-time">{{ formatDateTime(record.follow_time) }}</div>
                </div>
              </div>
              <span class="badge badge-gray">{{ record.follow_method || '其他' }}</span>
            </div>
            <div class="follow-content">{{ record.content }}</div>
          </div>
        </div>
      </div>

      <!-- 异常处理 -->
      <div class="card tab-content" v-show="activeTab === 'exceptions'">
        <div v-if="exceptions.length === 0" class="empty-state">
          <p>暂无异常记录</p>
          <button class="btn btn-primary btn-sm" @click="showExceptionDialog = true">
            添加异常
          </button>
        </div>
        
        <div v-else class="exception-list">
          <div v-for="exception in exceptions" :key="exception.id" class="exception-item">
            <div class="exception-header">
              <span class="badge badge-error">{{ exception.exception_type }}</span>
              <span class="text-sm text-secondary">{{ formatDateTime(exception.discovered_time) }}</span>
            </div>
            <div class="exception-desc">{{ exception.description }}</div>
            <div v-if="exception.solution" class="exception-solution">
              <strong>解决方案：</strong>{{ exception.solution }}
            </div>
            <div class="exception-footer">
              <span class="text-sm text-secondary">负责人：{{ exception.responsible_person || '未指定' }}</span>
              <span class="badge" :class="exception.status === 'resolved' ? 'badge-success' : 'badge-warning'">
                {{ exception.status === 'resolved' ? '已解决' : '处理中' }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 添加跟进对话框 -->
    <div v-if="showFollowDialog" class="modal-overlay" @click="showFollowDialog = false">
      <div class="modal" @click.stop>
        <div class="modal-header">
          <h3>添加跟进记录</h3>
          <button class="close-btn" @click="showFollowDialog = false">✕</button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label>跟进人</label>
            <input v-model="followForm.follower" placeholder="输入跟进人姓名">
          </div>
          <div class="form-group">
            <label>跟进方式</label>
            <select v-model="followForm.method">
              <option value="电话">电话</option>
              <option value="邮件">邮件</option>
              <option value="现场">现场</option>
              <option value="微信">微信</option>
              <option value="其他">其他</option>
            </select>
          </div>
          <div class="form-group">
            <label>跟进内容</label>
            <textarea v-model="followForm.content" placeholder="描述跟进情况..." rows="4"></textarea>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" @click="showFollowDialog = false">取消</button>
          <button class="btn btn-primary" @click="submitFollow">确认添加</button>
        </div>
      </div>
    </div>
  </div>

  <div v-else-if="loading" class="loading-container">
    <div class="loading"></div>
  </div>

  <div v-else class="error-state">
    <p>订单不存在</p>
    <button class="btn btn-primary" @click="$router.push('/orders')">返回订单列表</button>
  </div>
</template>

<script>
import { ref, reactive, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { ordersAPI, followRecordsAPI, progressAPI } from '../utils/api'

export default {
  name: 'OrderDetail',
  setup() {
    const route = useRoute()
    const loading = ref(true)
    const order = ref(null)
    const progress = ref([])
    const followRecords = ref([])
    const exceptions = ref([])
    const activeTab = ref('follow')
    const showFollowDialog = ref(false)
    const showExceptionDialog = ref(false)
    
    const followForm = reactive({
      follower: '管理员',
      method: '电话',
      content: ''
    })

    const fetchOrderDetail = async () => {
      try {
        loading.value = true
        const response = await ordersAPI.getById(route.params.id)
        const data = response.data.data
        
        order.value = data
        progress.value = data.progress || []
        followRecords.value = data.followRecords || []
        exceptions.value = data.exceptions || []
      } catch (error) {
        console.error('获取订单详情失败:', error)
      } finally {
        loading.value = false
      }
    }

    const submitFollow = async () => {
      if (!followForm.content.trim()) {
        alert('请输入跟进内容')
        return
      }

      try {
        await followRecordsAPI.create({
          order_id: route.params.id,
          follower: followForm.follower,
          follow_method: followForm.method,
          content: followForm.content
        })
        
        showFollowDialog.value = false
        followForm.content = ''
        fetchOrderDetail()
      } catch (error) {
        console.error('添加跟进记录失败:', error)
        alert('添加失败，请重试')
      }
    }

    const editProgress = async (stage) => {
      const newPercent = prompt(`更新进度（当前：${stage.progress_percent}%）`, stage.progress_percent)
      if (newPercent === null) return

      const percent = parseInt(newPercent)
      if (isNaN(percent) || percent < 0 || percent > 100) {
        alert('请输入 0-100 之间的数字')
        return
      }

      try {
        await progressAPI.update(stage.id, {
          progress_percent: percent,
          status: percent === 100 ? 'completed' : percent > 0 ? 'in_progress' : 'pending'
        })
        
        fetchOrderDetail()
      } catch (error) {
        console.error('更新进度失败:', error)
        alert('更新失败，请重试')
      }
    }

    const formatAmount = (amount) => {
      return new Intl.NumberFormat('zh-CN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      }).format(amount)
    }

    const formatDate = (dateStr) => {
      if (!dateStr) return '-'
      const date = new Date(dateStr)
      return date.toLocaleDateString('zh-CN')
    }

    const formatDateTime = (dateStr) => {
      if (!dateStr) return '-'
      const date = new Date(dateStr)
      return date.toLocaleString('zh-CN')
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

    onMounted(() => {
      fetchOrderDetail()
    })

    return {
      loading,
      order,
      progress,
      followRecords,
      exceptions,
      activeTab,
      showFollowDialog,
      showExceptionDialog,
      followForm,
      submitFollow,
      editProgress,
      formatAmount,
      formatDate,
      formatDateTime,
      getStatusClass
    }
  }
}
</script>

<style scoped>
.order-detail {
  animation: fadeIn 0.3s ease;
  max-width: 1200px;
  margin: 0 auto;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 32px;
}

.back-btn {
  background: none;
  border: none;
  color: var(--primary);
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  padding: 8px 0;
  margin-bottom: 8px;
  font-family: var(--font-sans);
}

.back-btn:hover {
  text-decoration: underline;
}

.order-meta {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-top: 8px;
}

.header-actions {
  display: flex;
  gap: 12px;
}

.info-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 20px;
  margin-bottom: 32px;
}

.info-card {
  padding: 24px;
}

.card-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 20px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--border);
}

.info-rows {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.info-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 14px;
}

.info-row.highlight {
  padding-top: 12px;
  border-top: 1px solid var(--border);
  margin-top: 4px;
}

.info-row .label {
  color: var(--text-secondary);
  font-weight: 500;
}

.info-row .value {
  color: var(--text-primary);
  font-weight: 500;
  text-align: right;
}

.info-row .total {
  font-size: 18px;
  color: var(--primary);
  font-weight: 700;
}

.progress-section {
  padding: 28px;
  margin-bottom: 32px;
}

.progress-timeline {
  display: flex;
  flex-direction: column;
  gap: 0;
}

.timeline-item {
  display: flex;
  gap: 20px;
  position: relative;
  padding-bottom: 32px;
}

.timeline-item:last-child {
  padding-bottom: 0;
}

.timeline-marker {
  display: flex;
  flex-direction: column;
  align-items: center;
  position: relative;
}

.marker-circle {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  font-weight: 600;
  z-index: 1;
  flex-shrink: 0;
}

.timeline-item.completed .marker-circle {
  background: var(--success-bg);
  color: var(--success);
  border: 2px solid var(--success);
}

.timeline-item.active .marker-circle {
  background: var(--warning-bg);
  color: #B76E00;
  border: 2px solid var(--warning);
  animation: pulse 2s ease-in-out infinite;
}

.timeline-item.pending .marker-circle {
  background: var(--bg-secondary);
  color: var(--text-tertiary);
  border: 2px solid var(--border);
}

@keyframes pulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.05); }
}

.marker-line {
  width: 2px;
  flex: 1;
  background: var(--border);
  margin-top: 4px;
}

.timeline-item.completed .marker-line {
  background: var(--success);
}

.timeline-content {
  flex: 1;
  padding: 12px 20px;
  background: var(--bg-secondary);
  border-radius: var(--radius-lg);
  cursor: pointer;
  transition: all 0.2s ease;
}

.timeline-content:hover {
  background: var(--primary-bg);
  transform: translateX(4px);
}

.stage-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.stage-name {
  font-size: 15px;
  font-weight: 600;
  color: var(--text-primary);
}

.stage-percent {
  font-size: 14px;
  font-weight: 600;
  color: var(--primary);
}

.stage-progress {
  margin-bottom: 8px;
}

.progress-bar {
  height: 8px;
  background: var(--bg-tertiary);
  border-radius: 100px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, var(--primary) 0%, var(--primary-light) 100%);
  border-radius: 100px;
  transition: width 0.6s ease;
}

.stage-meta {
  display: flex;
  gap: 16px;
  flex-wrap: wrap;
  margin-top: 8px;
}

.stage-notes {
  width: 100%;
  font-size: 13px;
  color: var(--text-secondary);
  margin-top: 4px;
}

.tabs-section {
  margin-bottom: 32px;
}

.tabs {
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
  border-bottom: 2px solid var(--border);
}

.tab {
  padding: 12px 24px;
  background: none;
  border: none;
  font-size: 15px;
  font-weight: 500;
  color: var(--text-secondary);
  cursor: pointer;
  transition: all 0.2s ease;
  border-bottom: 2px solid transparent;
  margin-bottom: -2px;
  font-family: var(--font-sans);
}

.tab:hover {
  color: var(--text-primary);
}

.tab.active {
  color: var(--primary);
  border-bottom-color: var(--primary);
}

.tab-content {
  padding: 24px;
}

.follow-list, .exception-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.follow-item {
  padding: 20px;
  background: var(--bg-secondary);
  border-radius: var(--radius-lg);
}

.follow-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.follower-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.follower-avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: var(--primary);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 600;
  font-size: 14px;
}

.follower-name {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
}

.follow-time {
  font-size: 12px;
  color: var(--text-secondary);
}

.follow-content {
  font-size: 14px;
  color: var(--text-primary);
  line-height: 1.6;
}

.exception-item {
  padding: 20px;
  background: var(--error-bg);
  border-radius: var(--radius-lg);
  border-left: 4px solid var(--error);
}

.exception-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.exception-desc {
  font-size: 14px;
  color: var(--text-primary);
  margin-bottom: 12px;
  line-height: 1.6;
}

.exception-solution {
  font-size: 13px;
  color: var(--text-secondary);
  padding: 12px;
  background: white;
  border-radius: var(--radius);
  margin-bottom: 12px;
}

.exception-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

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

.form-group {
  margin-bottom: 20px;
}

.form-group label {
  display: block;
  font-size: 14px;
  font-weight: 500;
  color: var(--text-primary);
  margin-bottom: 8px;
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding: 20px 28px;
  border-top: 1px solid var(--border);
}

.loading-container, .error-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 80px 0;
  text-align: center;
}

.empty-state {
  text-align: center;
  padding: 60px 20px;
  color: var(--text-tertiary);
}

@media (max-width: 768px) {
  .page-header {
    flex-direction: column;
    gap: 16px;
  }

  .header-actions {
    width: 100%;
  }

  .info-grid {
    grid-template-columns: 1fr;
  }

  .timeline-item {
    gap: 12px;
  }

  .timeline-content {
    padding: 12px 16px;
  }
}
</style>
