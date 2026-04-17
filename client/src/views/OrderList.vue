<template>
  <div class="order-list">
    <div class="page-header">
      <div>
        <h2 class="page-title">订单管理</h2>
        <p class="page-subtitle">查看和管理所有采购订单</p>
      </div>
      <router-link to="/orders/create" class="btn btn-primary">
        <span>➕</span>
        创建订单
      </router-link>
    </div>

    <!-- 筛选栏 -->
    <div class="filters card">
      <div class="filter-group">
        <input 
          type="text" 
          v-model="filters.search" 
          placeholder="搜索订单号、产品名称、供应商..." 
          class="search-input"
          @input="handleSearch"
        >
        
        <select v-model="filters.status" @change="fetchOrders">
          <option value="all">全部状态</option>
          <option value="待确认">待确认</option>
          <option value="生产中">生产中</option>
          <option value="质检中">质检中</option>
          <option value="已完成">已完成</option>
        </select>
        
        <select v-model="filters.supplier" @change="fetchOrders">
          <option value="">全部供应商</option>
          <option v-for="supplier in suppliers" :key="supplier" :value="supplier">
            {{ supplier }}
          </option>
        </select>

        <button class="btn btn-secondary btn-sm" @click="resetFilters">
          重置筛选
        </button>
      </div>
    </div>

    <!-- 订单表格 -->
    <div class="orders-table card">
      <div v-if="loading" class="loading-container">
        <div class="loading"></div>
      </div>

      <div v-else-if="orders.length === 0" class="empty-state">
        <div class="empty-icon">📭</div>
        <p>没有找到符合条件的订单</p>
        <router-link to="/orders/create" class="btn btn-primary" style="margin-top: 16px;">
          创建第一个订单
        </router-link>
      </div>

      <table v-else>
        <thead>
          <tr>
            <th>订单编号</th>
            <th>产品名称</th>
            <th>供应商</th>
            <th>数量</th>
            <th>金额</th>
            <th>状态</th>
            <th>预计交期</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="order in orders" :key="order.id" @click="goToDetail(order.id)" class="table-row">
            <td>
              <div class="order-number">{{ order.order_number }}</div>
              <div class="text-xs text-secondary">{{ formatDate(order.created_at) }}</div>
            </td>
            <td>
              <div class="product-name">{{ order.product_name }}</div>
            </td>
            <td>{{ order.supplier || '-' }}</td>
            <td>{{ order.quantity }}</td>
            <td class="font-semibold">¥{{ formatAmount(order.total_amount) }}</td>
            <td>
              <span class="badge" :class="getStatusClass(order.order_status)">
                {{ order.order_status }}
              </span>
            </td>
            <td>{{ order.expected_delivery_date || '-' }}</td>
            <td>
              <div class="actions" @click.stop>
                <button class="btn-icon" @click="goToDetail(order.id)" title="查看详情">
                  👁️
                </button>
                <button class="btn-icon" @click="deleteOrder(order.id)" title="删除">
                  🗑️
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>

      <!-- 分页 -->
      <div class="pagination" v-if="pagination.totalPages > 1">
        <button 
          class="btn btn-secondary btn-sm" 
          @click="changePage(pagination.page - 1)"
          :disabled="pagination.page === 1"
        >
          上一页
        </button>
        
        <div class="page-info">
          第 {{ pagination.page }} / {{ pagination.totalPages }} 页
          <span class="text-secondary">（共 {{ pagination.total }} 条）</span>
        </div>
        
        <button 
          class="btn btn-secondary btn-sm"
          @click="changePage(pagination.page + 1)"
          :disabled="pagination.page === pagination.totalPages"
        >
          下一页
        </button>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, reactive, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ordersAPI, suppliersAPI } from '../utils/api'

export default {
  name: 'OrderList',
  setup() {
    const router = useRouter()
    const route = useRoute()
    const loading = ref(false)
    const orders = ref([])
    const suppliers = ref([])
    const filters = reactive({
      search: '',
      status: route.query.status || 'all',
      supplier: ''
    })
    const pagination = reactive({
      page: 1,
      limit: 20,
      total: 0,
      totalPages: 0
    })

    let searchTimeout = null

    const fetchOrders = async () => {
      try {
        loading.value = true
        const params = {
          page: pagination.page,
          limit: pagination.limit
        }
        
        if (filters.search) params.search = filters.search
        if (filters.status !== 'all') params.status = filters.status
        if (filters.supplier) params.supplier = filters.supplier

        const response = await ordersAPI.getAll(params)
        orders.value = response.data.data
        Object.assign(pagination, response.data.pagination)
      } catch (error) {
        console.error('获取订单列表失败:', error)
      } finally {
        loading.value = false
      }
    }

    const fetchSuppliers = async () => {
      try {
        const response = await suppliersAPI.getAll()
        suppliers.value = response.data.data
      } catch (error) {
        console.error('获取供应商列表失败:', error)
      }
    }

    const handleSearch = () => {
      clearTimeout(searchTimeout)
      searchTimeout = setTimeout(() => {
        pagination.page = 1
        fetchOrders()
      }, 500)
    }

    const resetFilters = () => {
      filters.search = ''
      filters.status = 'all'
      filters.supplier = ''
      pagination.page = 1
      fetchOrders()
    }

    const changePage = (page) => {
      pagination.page = page
      fetchOrders()
    }

    const goToDetail = (id) => {
      router.push(`/orders/${id}`)
    }

    const deleteOrder = async (id) => {
      if (!confirm('确定要删除这个订单吗？')) return
      
      try {
        await ordersAPI.delete(id)
        fetchOrders()
      } catch (error) {
        console.error('删除订单失败:', error)
        alert('删除失败，请重试')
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
      fetchOrders()
      fetchSuppliers()
    })

    return {
      loading,
      orders,
      suppliers,
      filters,
      pagination,
      fetchOrders,
      handleSearch,
      resetFilters,
      changePage,
      goToDetail,
      deleteOrder,
      formatAmount,
      formatDate,
      getStatusClass
    }
  }
}
</script>

<style scoped>
.order-list {
  animation: fadeIn 0.3s ease;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 24px;
}

.filters {
  padding: 20px 24px;
  margin-bottom: 20px;
}

.filter-group {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

.search-input {
  flex: 1;
  min-width: 280px;
}

.orders-table {
  overflow: hidden;
}

.loading-container {
  display: flex;
  justify-content: center;
  padding: 60px 0;
}

table {
  width: 100%;
}

.table-row {
  cursor: pointer;
  transition: background-color 0.2s ease;
}

.table-row:hover {
  background: var(--bg-secondary);
}

.order-number {
  font-weight: 600;
  color: var(--primary);
  margin-bottom: 2px;
}

.product-name {
  max-width: 300px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.actions {
  display: flex;
  gap: 8px;
}

.btn-icon {
  width: 32px;
  height: 32px;
  border: none;
  background: var(--bg-secondary);
  border-radius: var(--radius-sm);
  cursor: pointer;
  font-size: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
}

.btn-icon:hover {
  background: var(--primary-bg);
  transform: scale(1.1);
}

.pagination {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px 24px;
  border-top: 1px solid var(--border);
}

.page-info {
  font-size: 14px;
  color: var(--text-primary);
  font-weight: 500;
}

.empty-state {
  text-align: center;
  padding: 80px 20px;
}

.empty-icon {
  font-size: 72px;
  margin-bottom: 16px;
}

@media (max-width: 768px) {
  .page-header {
    flex-direction: column;
    gap: 16px;
  }

  .search-input {
    min-width: 100%;
  }

  table {
    font-size: 13px;
  }

  th, td {
    padding: 12px 8px;
  }

  .product-name {
    max-width: 150px;
  }
}
</style>
