<template>
  <div class="create-order">
    <div class="page-header">
      <div>
        <button class="back-btn" @click="$router.back()">
          ← 返回
        </button>
        <h2 class="page-title">创建新订单</h2>
        <p class="page-subtitle">填写订单基本信息</p>
      </div>
    </div>

    <form @submit.prevent="submitForm" class="order-form">
      <div class="form-grid">
        <!-- 基本信息 -->
        <div class="card form-section">
          <h3 class="section-title">基本信息</h3>
          
          <div class="form-group">
            <label>订单编号 <span class="required">*</span></label>
            <input v-model="form.order_number" required placeholder="例如：PO260106009">
          </div>

          <div class="form-group">
            <label>产品名称 <span class="required">*</span></label>
            <input v-model="form.product_name" required placeholder="输入产品名称">
          </div>

          <div class="form-group">
            <label>采购主体 <span class="required">*</span></label>
            <input v-model="form.purchase_entity" required placeholder="例如：领客供应链">
          </div>

          <div class="form-group">
            <label>采购单号</label>
            <input v-model="form.purchase_order_number" placeholder="采购单号（选填）">
          </div>

          <div class="form-row">
            <div class="form-group">
              <label>订单类型</label>
              <select v-model="form.order_type">
                <option value="全包">全包</option>
                <option value="半包">半包</option>
                <option value="代工">代工</option>
              </select>
            </div>

            <div class="form-group">
              <label>产品类型</label>
              <select v-model="form.product_type">
                <option value="土产品">土产品</option>
                <option value="电子产品">电子产品</option>
                <option value="纺织品">纺织品</option>
                <option value="其他">其他</option>
              </select>
            </div>
          </div>
        </div>

        <!-- 供应商信息 -->
        <div class="card form-section">
          <h3 class="section-title">供应商信息</h3>
          
          <div class="form-group">
            <label>供应商 <span class="required">*</span></label>
            <input v-model="form.supplier" required placeholder="输入供应商名称" list="suppliers">
            <datalist id="suppliers">
              <option v-for="supplier in suppliers" :key="supplier" :value="supplier">
            </datalist>
          </div>

          <div class="form-group">
            <label>预计交期 <span class="required">*</span></label>
            <input type="date" v-model="form.expected_delivery_date" required>
          </div>

          <div class="form-group">
            <label>辅料库存</label>
            <input type="number" v-model.number="form.material_stock" min="0" placeholder="0">
          </div>
        </div>

        <!-- 数量与金额 -->
        <div class="card form-section">
          <h3 class="section-title">数量与金额</h3>
          
          <div class="form-group">
            <label>下单数量 <span class="required">*</span></label>
            <input 
              type="number" 
              v-model.number="form.quantity" 
              required 
              min="1" 
              placeholder="输入数量"
              @input="calculateTotal"
            >
          </div>

          <div class="form-group">
            <label>单价 <span class="required">*</span></label>
            <input 
              type="number" 
              v-model.number="form.unit_price" 
              required 
              min="0.01" 
              step="0.01" 
              placeholder="输入单价"
              @input="calculateTotal"
            >
          </div>

          <div class="form-row">
            <div class="form-group">
              <label>税率 (%)</label>
              <select v-model.number="form.tax_rate" @change="calculateTotal">
                <option :value="0">0%</option>
                <option :value="6">6%</option>
                <option :value="9">9%</option>
                <option :value="11">11%</option>
                <option :value="13">13%</option>
              </select>
            </div>

            <div class="form-group">
              <label>发票类型</label>
              <select v-model="form.invoice_type">
                <option value="专票">专票</option>
                <option value="普票">普票</option>
                <option value="无票">无票</option>
              </select>
            </div>
          </div>

          <div class="total-display">
            <span class="total-label">订单总额：</span>
            <span class="total-amount">¥{{ formatAmount(form.total_amount) }}</span>
          </div>
        </div>

        <!-- 其他信息 -->
        <div class="card form-section">
          <h3 class="section-title">其他信息</h3>
          
          <div class="form-row">
            <div class="form-group">
              <label>是否合拍</label>
              <select v-model="form.is_combined">
                <option value="合拍">合拍</option>
                <option value="不合拍">不合拍</option>
              </select>
            </div>

            <div class="form-group">
              <label>订单状态</label>
              <select v-model="form.order_status">
                <option value="待确认">待确认</option>
                <option value="生产中">生产中</option>
                <option value="质检中">质检中</option>
                <option value="已完成">已完成</option>
              </select>
            </div>
          </div>

          <div class="form-group">
            <label>采购状态</label>
            <select v-model="form.purchase_status">
              <option value="待下单">待下单</option>
              <option value="已下单">已下单</option>
              <option value="生产中">生产中</option>
              <option value="质检中">质检中</option>
              <option value="已完成采购">已完成采购</option>
            </select>
          </div>
        </div>
      </div>

      <!-- 提交按钮 -->
      <div class="form-actions">
        <button type="button" class="btn btn-secondary btn-lg" @click="$router.back()">
          取消
        </button>
        <button type="submit" class="btn btn-primary btn-lg" :disabled="submitting">
          <span v-if="submitting" class="loading"></span>
          <span v-else>创建订单</span>
        </button>
      </div>
    </form>
  </div>
</template>

<script>
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ordersAPI, suppliersAPI } from '../utils/api'

export default {
  name: 'CreateOrder',
  setup() {
    const router = useRouter()
    const submitting = ref(false)
    const suppliers = ref([])
    
    const form = reactive({
      order_number: '',
      product_name: '',
      purchase_entity: '领客供应链',
      purchase_order_number: '',
      order_type: '全包',
      order_status: '待确认',
      product_type: '土产品',
      purchase_status: '待下单',
      material_stock: 0,
      quantity: 1,
      unit_price: 0,
      is_combined: '合拍',
      tax_rate: 13,
      total_amount: 0,
      invoice_type: '专票',
      supplier: '',
      expected_delivery_date: ''
    })

    const fetchSuppliers = async () => {
      try {
        const response = await suppliersAPI.getAll()
        suppliers.value = response.data.data
      } catch (error) {
        console.error('获取供应商列表失败:', error)
      }
    }

    const calculateTotal = () => {
      const quantity = form.quantity || 0
      const price = form.unit_price || 0
      form.total_amount = quantity * price
    }

    const formatAmount = (amount) => {
      return new Intl.NumberFormat('zh-CN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      }).format(amount || 0)
    }

    const submitForm = async () => {
      if (submitting.value) return
      
      if (!form.order_number || !form.product_name || !form.purchase_entity || !form.supplier) {
        alert('请填写所有必填项')
        return
      }

      if (form.quantity <= 0 || form.unit_price <= 0) {
        alert('数量和单价必须大于0')
        return
      }

      try {
        submitting.value = true
        await ordersAPI.create(form)
        alert('订单创建成功！')
        router.push('/orders')
      } catch (error) {
        console.error('创建订单失败:', error)
        if (error.response?.data?.message) {
          alert(error.response.data.message)
        } else {
          alert('创建失败，请检查数据后重试')
        }
      } finally {
        submitting.value = false
      }
    }

    onMounted(() => {
      fetchSuppliers()
      
      // 生成默认订单编号
      const now = new Date()
      const year = String(now.getFullYear()).slice(2)
      const month = String(now.getMonth() + 1).padStart(2, '0')
      const day = String(now.getDate()).padStart(2, '0')
      const random = String(Math.floor(Math.random() * 10000)).padStart(4, '0')
      form.order_number = `PO${year}${month}${day}${random}`

      // 设置默认交期为30天后
      const deliveryDate = new Date()
      deliveryDate.setDate(deliveryDate.getDate() + 30)
      form.expected_delivery_date = deliveryDate.toISOString().split('T')[0]
    })

    return {
      form,
      suppliers,
      submitting,
      calculateTotal,
      formatAmount,
      submitForm
    }
  }
}
</script>

<style scoped>
.create-order {
  animation: fadeIn 0.3s ease;
  max-width: 1000px;
  margin: 0 auto;
}

.page-header {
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

.order-form {
  animation: slideUp 0.4s ease;
}

@keyframes slideUp {
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: translateY(0); }
}

.form-grid {
  display: grid;
  gap: 24px;
  margin-bottom: 32px;
}

.form-section {
  padding: 28px;
}

.section-title {
  font-size: 18px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 24px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--border);
}

.form-group {
  margin-bottom: 20px;
}

.form-group:last-child {
  margin-bottom: 0;
}

.form-group label {
  display: block;
  font-size: 14px;
  font-weight: 500;
  color: var(--text-primary);
  margin-bottom: 8px;
}

.required {
  color: var(--error);
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.total-display {
  margin-top: 24px;
  padding: 20px;
  background: var(--primary-bg);
  border-radius: var(--radius-lg);
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.total-label {
  font-size: 16px;
  font-weight: 500;
  color: var(--text-secondary);
}

.total-amount {
  font-size: 28px;
  font-weight: 700;
  color: var(--primary);
}

.form-actions {
  display: flex;
  gap: 16px;
  justify-content: flex-end;
  padding: 24px 0;
}

@media (max-width: 768px) {
  .form-row {
    grid-template-columns: 1fr;
  }

  .form-actions {
    flex-direction: column-reverse;
  }

  .form-actions button {
    width: 100%;
  }
}
</style>
