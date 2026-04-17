const express = require('express');
const cors = require('cors');
const path = require('path');
const Database = require('better-sqlite3');
const fileUpload = require('express-fileupload');

const app = express();
const PORT = process.env.PORT || 3001;

// 中间件
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(fileUpload());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// 初始化数据库
const db = new Database(path.join(__dirname, 'procurement.db'));

// 创建数据表
db.exec(`
  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_number TEXT UNIQUE NOT NULL,
    product_name TEXT NOT NULL,
    purchase_entity TEXT NOT NULL,
    purchase_order_number TEXT,
    order_type TEXT DEFAULT '全包',
    order_status TEXT DEFAULT '已完成',
    product_type TEXT DEFAULT '土产品',
    purchase_status TEXT DEFAULT '已完成采购',
    material_stock INTEGER DEFAULT 0,
    quantity INTEGER NOT NULL,
    unit_price REAL NOT NULL,
    is_combined TEXT DEFAULT '合拍',
    tax_rate REAL DEFAULT 13,
    total_amount REAL NOT NULL,
    invoice_type TEXT DEFAULT '专票',
    assigned_to TEXT,
    supplier TEXT,
    expected_delivery_date TEXT,
    actual_delivery_date TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS production_progress (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL,
    stage_name TEXT NOT NULL,
    stage_order INTEGER NOT NULL,
    progress_percent INTEGER DEFAULT 0,
    status TEXT DEFAULT 'pending',
    start_time DATETIME,
    end_time DATETIME,
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS follow_records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL,
    follow_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    follower TEXT NOT NULL,
    follow_method TEXT,
    content TEXT NOT NULL,
    attachments TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS exceptions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL,
    exception_type TEXT NOT NULL,
    description TEXT NOT NULL,
    discovered_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    status TEXT DEFAULT 'open',
    solution TEXT,
    responsible_person TEXT,
    resolved_time DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS suppliers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE NOT NULL,
    contact_person TEXT,
    phone TEXT,
    email TEXT,
    address TEXT,
    rating REAL DEFAULT 0,
    on_time_rate REAL DEFAULT 0,
    quality_rate REAL DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// 插入示例数据
const initSampleData = () => {
  const orderCount = db.prepare('SELECT COUNT(*) as count FROM orders').get();
  
  if (orderCount.count === 0) {
    const insertOrder = db.prepare(`
      INSERT INTO orders (order_number, product_name, purchase_entity, purchase_order_number, 
        order_type, order_status, product_type, purchase_status, material_stock, quantity, 
        unit_price, is_combined, tax_rate, total_amount, invoice_type, supplier, expected_delivery_date)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    // 插入示例订单
    const sampleOrders = [
      ['PO260106004', '视觉干燥包100g×10-欧洲版-千禧...', '领客供应链', 'PO260106004', '全包', '已完成', '土产品', '已完成采购', 0, 420, 51.50, '合拍', 13, 21630.00, '专票', '千禧工厂', '2026-02-15'],
      ['PO260106005', '缓冲泡泡袋计量00*5', '领客供应链', 'PO260106005', '全包', '已完成', '土产品', '已完成采购', 0, 1200, 11.98, '合拍', 11, 14376.00, '专票', '包装供应商', '2026-02-10'],
      ['PO260106006', '硅胶防滑垫套装', '领客供应链', 'PO260106006', '全包', '生产中', '土产品', '生产中', 50, 800, 28.50, '合拍', 13, 22800.00, '专票', '硅胶制品厂', '2026-03-01'],
      ['PO260106007', '智能温控杯垫', '领客供应链', 'PO260106007', '全包', '待确认', '土产品', '待下单', 0, 500, 85.00, '合拍', 13, 42500.00, '专票', '电子产品厂', '2026-03-15'],
      ['PO260106008', '环保竹纤维毛巾套装', '领客供应链', 'PO260106008', '全包', '质检中', '土产品', '质检中', 120, 1500, 32.80, '合拍', 13, 49200.00, '专票', '纺织品厂', '2026-02-28']
    ];

    sampleOrders.forEach(order => {
      const result = insertOrder.run(...order);
      const orderId = result.lastInsertRowid;

      // 为每个订单创建生产进度
      const stages = [
        { name: '下单确认', order: 1, percent: 100, status: 'completed' },
        { name: '备料中', order: 2, percent: 100, status: 'completed' },
        { name: '生产中', order: 3, percent: order[5] === '生产中' ? 60 : 100, status: order[5] === '生产中' ? 'in_progress' : 'completed' },
        { name: '质检', order: 4, percent: order[5] === '质检中' ? 80 : (order[5] === '已完成' ? 100 : 0), status: order[5] === '质检中' ? 'in_progress' : (order[5] === '已完成' ? 'completed' : 'pending') },
        { name: '入库', order: 5, percent: order[5] === '已完成' ? 100 : 0, status: order[5] === '已完成' ? 'completed' : 'pending' },
        { name: '发货', order: 6, percent: order[5] === '已完成' ? 100 : 0, status: order[5] === '已完成' ? 'completed' : 'pending' }
      ];

      const insertProgress = db.prepare(`
        INSERT INTO production_progress (order_id, stage_name, stage_order, progress_percent, status)
        VALUES (?, ?, ?, ?, ?)
      `);

      stages.forEach(stage => {
        insertProgress.run(orderId, stage.name, stage.order, stage.percent, stage.status);
      });
    });

    console.log('示例数据初始化完成');
  }
};

initSampleData();

// ========== API 路由 ==========

// 获取所有订单
app.get('/api/orders', (req, res) => {
  try {
    const { status, search, supplier, page = 1, limit = 20 } = req.query;
    
    let query = 'SELECT * FROM orders WHERE 1=1';
    const params = [];
    
    if (status && status !== 'all') {
      query += ' AND order_status = ?';
      params.push(status);
    }
    
    if (search) {
      query += ' AND (order_number LIKE ? OR product_name LIKE ? OR supplier LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    
    if (supplier) {
      query += ' AND supplier = ?';
      params.push(supplier);
    }
    
    query += ' ORDER BY created_at DESC';
    
    const offset = (parseInt(page) - 1) * parseInt(limit);
    query += ` LIMIT ? OFFSET ?`;
    params.push(parseInt(limit), offset);
    
    const orders = db.prepare(query).all(...params);
    
    // 获取总数
    let countQuery = 'SELECT COUNT(*) as total FROM orders WHERE 1=1';
    const countParams = [];
    
    if (status && status !== 'all') {
      countQuery += ' AND order_status = ?';
      countParams.push(status);
    }
    
    if (search) {
      countQuery += ' AND (order_number LIKE ? OR product_name LIKE ? OR supplier LIKE ?)';
      countParams.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    
    if (supplier) {
      countQuery += ' AND supplier = ?';
      countParams.push(supplier);
    }
    
    const { total } = db.prepare(countQuery).get(...countParams);
    
    res.json({
      success: true,
      data: orders,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 获取单个订单详情
app.get('/api/orders/:id', (req, res) => {
  try {
    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);
    
    if (!order) {
      return res.status(404).json({ success: false, message: '订单不存在' });
    }
    
    const progress = db.prepare('SELECT * FROM production_progress WHERE order_id = ? ORDER BY stage_order').all(req.params.id);
    const followRecords = db.prepare('SELECT * FROM follow_records WHERE order_id = ? ORDER BY follow_time DESC').all(req.params.id);
    const exceptions = db.prepare('SELECT * FROM exceptions WHERE order_id = ? ORDER BY discovered_time DESC').all(req.params.id);
    
    res.json({
      success: true,
      data: {
        ...order,
        progress,
        followRecords,
        exceptions
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 创建订单
app.post('/api/orders', (req, res) => {
  try {
    const {
      order_number, product_name, purchase_entity, purchase_order_number,
      order_type, order_status, product_type, purchase_status,
      material_stock, quantity, unit_price, is_combined, tax_rate,
      total_amount, invoice_type, supplier, expected_delivery_date
    } = req.body;

    const insert = db.prepare(`
      INSERT INTO orders (
        order_number, product_name, purchase_entity, purchase_order_number,
        order_type, order_status, product_type, purchase_status,
        material_stock, quantity, unit_price, is_combined, tax_rate,
        total_amount, invoice_type, supplier, expected_delivery_date
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const result = insert.run(
      order_number, product_name, purchase_entity, purchase_order_number,
      order_type, order_status, product_type, purchase_status,
      material_stock || 0, quantity, unit_price, is_combined, tax_rate,
      total_amount, invoice_type, supplier, expected_delivery_date
    );

    const orderId = result.lastInsertRowid;

    // 创建默认生产进度
    const stages = [
      { name: '下单确认', order: 1 },
      { name: '备料中', order: 2 },
      { name: '生产中', order: 3 },
      { name: '质检', order: 4 },
      { name: '入库', order: 5 },
      { name: '发货', order: 6 }
    ];

    const insertProgress = db.prepare(`
      INSERT INTO production_progress (order_id, stage_name, stage_order, progress_percent, status)
      VALUES (?, ?, ?, ?, ?)
    `);

    stages.forEach(stage => {
      insertProgress.run(orderId, stage.name, stage.order, 0, 'pending');
    });

    res.json({ success: true, data: { id: orderId }, message: '订单创建成功' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 更新订单
app.put('/api/orders/:id', (req, res) => {
  try {
    const updates = [];
    const values = [];
    
    Object.keys(req.body).forEach(key => {
      if (req.body[key] !== undefined) {
        updates.push(`${key} = ?`);
        values.push(req.body[key]);
      }
    });
    
    updates.push('updated_at = CURRENT_TIMESTAMP');
    values.push(req.params.id);
    
    const query = `UPDATE orders SET ${updates.join(', ')} WHERE id = ?`;
    db.prepare(query).run(...values);
    
    res.json({ success: true, message: '订单更新成功' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 删除订单
app.delete('/api/orders/:id', (req, res) => {
  try {
    db.prepare('DELETE FROM orders WHERE id = ?').run(req.params.id);
    res.json({ success: true, message: '订单删除成功' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 更新生产进度
app.put('/api/progress/:id', (req, res) => {
  try {
    const { progress_percent, status, notes } = req.body;
    
    const updates = ['updated_at = CURRENT_TIMESTAMP'];
    const values = [];
    
    if (progress_percent !== undefined) {
      updates.push('progress_percent = ?');
      values.push(progress_percent);
    }
    
    if (status !== undefined) {
      updates.push('status = ?');
      values.push(status);
      
      if (status === 'in_progress' && !db.prepare('SELECT start_time FROM production_progress WHERE id = ?').get(req.params.id).start_time) {
        updates.push('start_time = CURRENT_TIMESTAMP');
      }
      
      if (status === 'completed') {
        updates.push('end_time = CURRENT_TIMESTAMP');
        updates.push('progress_percent = 100');
      }
    }
    
    if (notes !== undefined) {
      updates.push('notes = ?');
      values.push(notes);
    }
    
    values.push(req.params.id);
    
    const query = `UPDATE production_progress SET ${updates.join(', ')} WHERE id = ?`;
    db.prepare(query).run(...values);
    
    res.json({ success: true, message: '进度更新成功' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 添加跟进记录
app.post('/api/follow-records', (req, res) => {
  try {
    const { order_id, follower, follow_method, content } = req.body;
    
    const insert = db.prepare(`
      INSERT INTO follow_records (order_id, follower, follow_method, content)
      VALUES (?, ?, ?, ?)
    `);
    
    const result = insert.run(order_id, follower, follow_method, content);
    
    res.json({ success: true, data: { id: result.lastInsertRowid }, message: '跟进记录添加成功' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 添加异常
app.post('/api/exceptions', (req, res) => {
  try {
    const { order_id, exception_type, description, responsible_person } = req.body;
    
    const insert = db.prepare(`
      INSERT INTO exceptions (order_id, exception_type, description, responsible_person)
      VALUES (?, ?, ?, ?)
    `);
    
    const result = insert.run(order_id, exception_type, description, responsible_person);
    
    res.json({ success: true, data: { id: result.lastInsertRowid }, message: '异常记录添加成功' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 更新异常状态
app.put('/api/exceptions/:id', (req, res) => {
  try {
    const { status, solution } = req.body;
    
    const updates = ['updated_at = CURRENT_TIMESTAMP'];
    const values = [];
    
    if (status !== undefined) {
      updates.push('status = ?');
      values.push(status);
      
      if (status === 'resolved') {
        updates.push('resolved_time = CURRENT_TIMESTAMP');
      }
    }
    
    if (solution !== undefined) {
      updates.push('solution = ?');
      values.push(solution);
    }
    
    values.push(req.params.id);
    
    const query = `UPDATE exceptions SET ${updates.join(', ')} WHERE id = ?`;
    db.prepare(query).run(...values);
    
    res.json({ success: true, message: '异常更新成功' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 获取统计数据
app.get('/api/statistics', (req, res) => {
  try {
    const totalOrders = db.prepare('SELECT COUNT(*) as count FROM orders').get().count;
    const completedOrders = db.prepare('SELECT COUNT(*) as count FROM orders WHERE order_status = "已完成"').get().count;
    const inProgressOrders = db.prepare('SELECT COUNT(*) as count FROM orders WHERE order_status IN ("生产中", "质检中")').get().count;
    const pendingOrders = db.prepare('SELECT COUNT(*) as count FROM orders WHERE order_status = "待确认"').get().count;
    const openExceptions = db.prepare('SELECT COUNT(*) as count FROM exceptions WHERE status = "open"').get().count;
    
    const totalAmount = db.prepare('SELECT SUM(total_amount) as sum FROM orders').get().sum || 0;
    
    res.json({
      success: true,
      data: {
        totalOrders,
        completedOrders,
        inProgressOrders,
        pendingOrders,
        openExceptions,
        totalAmount
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 获取供应商列表
app.get('/api/suppliers', (req, res) => {
  try {
    const suppliers = db.prepare('SELECT DISTINCT supplier FROM orders WHERE supplier IS NOT NULL').all();
    res.json({ success: true, data: suppliers.map(s => s.supplier) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 批量导入订单
app.post('/api/orders/import', (req, res) => {
  try {
    const orders = req.body.orders;
    
    if (!Array.isArray(orders) || orders.length === 0) {
      return res.status(400).json({ success: false, message: '无效的数据格式' });
    }
    
    const insert = db.prepare(`
      INSERT INTO orders (
        order_number, product_name, purchase_entity, purchase_order_number,
        order_type, order_status, product_type, purchase_status,
        material_stock, quantity, unit_price, is_combined, tax_rate,
        total_amount, invoice_type, supplier, expected_delivery_date
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    let successCount = 0;
    let errorCount = 0;
    
    orders.forEach(order => {
      try {
        const result = insert.run(
          order.order_number, order.product_name, order.purchase_entity,
          order.purchase_order_number, order.order_type || '全包',
          order.order_status || '待确认', order.product_type || '土产品',
          order.purchase_status || '待下单', order.material_stock || 0,
          order.quantity, order.unit_price, order.is_combined || '合拍',
          order.tax_rate || 13, order.total_amount, order.invoice_type || '专票',
          order.supplier, order.expected_delivery_date
        );
        
        // 创建默认进度
        const orderId = result.lastInsertRowid;
        const stages = [
          { name: '下单确认', order: 1 },
          { name: '备料中', order: 2 },
          { name: '生产中', order: 3 },
          { name: '质检', order: 4 },
          { name: '入库', order: 5 },
          { name: '发货', order: 6 }
        ];
        
        const insertProgress = db.prepare(`
          INSERT INTO production_progress (order_id, stage_name, stage_order, progress_percent, status)
          VALUES (?, ?, ?, ?, ?)
        `);
        
        stages.forEach(stage => {
          insertProgress.run(orderId, stage.name, stage.order, 0, 'pending');
        });
        
        successCount++;
      } catch (err) {
        errorCount++;
        console.error('导入订单失败:', err.message);
      }
    });
    
    res.json({
      success: true,
      message: `成功导入 ${successCount} 条订单，失败 ${errorCount} 条`,
      data: { successCount, errorCount }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 静态文件服务（生产环境）
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../client/dist')));
  
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../client/dist/index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`服务器运行在端口 ${PORT}`);
});
