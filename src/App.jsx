import React, { useState, useEffect, useCallback } from 'react';
import {
  ShieldCheck, BarChart3, Package, Tag, Truck, Ticket, Flame,
  PlusCircle, Sparkles, Upload, Edit3, Trash2, CalendarPlus,
  AlertTriangle, LogOut, RefreshCw, ExternalLink, CheckCircle, AlertCircle, Search,
  Eye, ArrowLeft, MapPin, Receipt
} from 'lucide-react';
import { useAdminAuth } from './context/AdminAuthContext';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { adminApi, productApi, categoryApi, fileApi } from './services/api';
import { OrderTimelineStepper } from './components/OrderTimelineStepper';
import { RevenueLineChartCard, CategoryDonutChartCard } from './components/AnalyticsCharts';

const NAV_ITEMS = [
  { id: 'analytics', label: 'Thống kê tổng quan', icon: BarChart3 },
  { id: 'products', label: 'Sản phẩm & Ảnh', icon: Package },
  { id: 'categories', label: 'Danh mục', icon: Tag },
  { id: 'orders', label: 'Đơn & Shipments', icon: Truck },
  { id: 'vouchers', label: 'Mã giảm giá', icon: Ticket },
  { id: 'flashsale', label: 'Flash Sale', icon: Flame },
];

const formatVND = (price) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price || 0);

const formatShortRev = (val) => {
  if (val >= 1000000) return `${(val / 1000000).toFixed(1)}tr`;
  if (val >= 1000) return `${Math.round(val / 1000)}k`;
  return `${val}đ`;
};

const toLocalIso = (d) => {
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
};

export default function App() {
  const { adminUser, isAdminLoggedIn, loading: authLoading, logout } = useAdminAuth();
  const [activeTab, setActiveTab] = useState('analytics');
  const [submitting, setSubmitting] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [toasts, setToasts] = useState([]);

  // Shared Catalog & Admin Data
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [productSearch, setProductSearch] = useState('');
  const [analytics, setAnalytics] = useState(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [adminOrders, setAdminOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [orderDetailLoading, setOrderDetailLoading] = useState(false);
  const [vouchers, setVouchers] = useState([]);
  const [flashEvents, setFlashEvents] = useState([]);

  // Forms
  const [editingProductId, setEditingProductId] = useState(null);
  const [productForm, setProductForm] = useState({
    name: '',
    originalPrice: '',
    totalStock: '',
    imageUrl: '',
    description: '',
    categoryId: '',
  });
  const [categoryForm, setCategoryForm] = useState({ name: '', shelfCode: '', description: '' });
  const [eventForm, setEventForm] = useState({ name: '', hoursDuration: 12 });
  const [addFsProductForm, setAddFsProductForm] = useState({
    eventId: '',
    productId: '',
    flashPrice: '',
    totalAllocated: 20,
    purchaseLimitPerUser: 1,
  });
  const [voucherForm, setVoucherForm] = useState({
    code: '',
    description: '',
    discountType: 'PERCENTAGE',
    discountValue: 10,
    maxDiscountAmount: 200000,
    minOrderAmount: 100000,
    usageLimit: 100,
    daysValid: 30,
  });

  const addToast = useCallback((message, type = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3500);
  }, []);

  const loadCatalog = useCallback(async () => {
    try {
      const [catRes, prodRes] = await Promise.all([
        categoryApi.getAll(),
        productApi.getProducts({ page: 0, size: 100 }),
      ]);
      if (catRes.data) setCategories(catRes.data);
      if (prodRes.data?.content) setProducts(prodRes.data.content);
    } catch (err) {
      addToast(err.message || 'Không thể tải danh mục & sản phẩm', 'error');
    }
  }, [addToast]);

  const loadAnalytics = useCallback(async () => {
    setAnalyticsLoading(true);
    try {
      const res = await adminApi.getAnalytics();
      setAnalytics(res.data || null);
    } catch (err) {
      addToast(err.message || 'Không thể tải báo cáo thống kê', 'error');
    } finally {
      setAnalyticsLoading(false);
    }
  }, [addToast]);

  const loadOrders = useCallback(async () => {
    setOrdersLoading(true);
    try {
      const res = await adminApi.getAllOrders(0, 30);
      setAdminOrders(res.data?.content || []);
    } catch (err) {
      addToast(err.message || 'Không thể tải danh sách đơn hàng', 'error');
    } finally {
      setOrdersLoading(false);
    }
  }, [addToast]);

  const loadVouchers = useCallback(async () => {
    try {
      const res = await adminApi.getVouchers();
      setVouchers(res.data || []);
    } catch (err) {
      addToast(err.message || 'Không thể tải danh sách voucher', 'error');
    }
  }, [addToast]);

  const loadFlashSales = useCallback(async () => {
    try {
      const res = await adminApi.getAllFlashSales();
      const list = res.data || [];
      setFlashEvents(list);
      if (list.length > 0 && !addFsProductForm.eventId) {
        setAddFsProductForm((prev) => ({ ...prev, eventId: list[0].id }));
      }
    } catch (err) {
      addToast(err.message || 'Không thể tải sự kiện Flash Sale', 'error');
    }
  }, [addFsProductForm.eventId, addToast]);

  useEffect(() => {
    if (!isAdminLoggedIn) return;
    loadCatalog();
  }, [isAdminLoggedIn, loadCatalog]);

  useEffect(() => {
    if (!isAdminLoggedIn) return;
    if (activeTab === 'analytics') loadAnalytics();
    if (activeTab === 'orders') loadOrders();
    if (activeTab === 'vouchers') loadVouchers();
    if (activeTab === 'flashsale') loadFlashSales();
  }, [isAdminLoggedIn, activeTab, loadAnalytics, loadOrders, loadVouchers, loadFlashSales]);

  const handleRefreshCurrentTab = () => {
    loadCatalog();
    if (activeTab === 'analytics') loadAnalytics();
    if (activeTab === 'orders') loadOrders();
    if (activeTab === 'vouchers') loadVouchers();
    if (activeTab === 'flashsale') loadFlashSales();
  };

  // --- Handlers: Products ---
  const resetProductForm = () => {
    setEditingProductId(null);
    setProductForm({
      name: '',
      originalPrice: '',
      totalStock: '',
      imageUrl: '',
      description: '',
      categoryId: '',
    });
  };

  const handleQuickFillProduct = (type) => {
    setEditingProductId(null);
    if (type === 'macbook') {
      setProductForm({
        name: 'MacBook Pro 14 M3 Pro 18GB 512GB Space Black',
        originalPrice: 49990000,
        totalStock: 50,
        imageUrl: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=500&q=80',
        description: 'Laptop đồ họa chuyên nghiệp màn hình Liquid Retina XDR, thời lượng pin 18 giờ.',
        categoryId: '',
      });
    } else if (type === 'mouse') {
      setProductForm({
        name: 'Chuột không dây Logitech MX Master 3S',
        originalPrice: 2490000,
        totalStock: 120,
        imageUrl: 'https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?w=500&q=80',
        description: 'Chuột công thái học cao cấp, con lăn MagSpeed siêu tốc, cảm biến 8000 DPI.',
        categoryId: '',
      });
    } else {
      setProductForm({
        name: 'Màn hình Dell UltraSharp U2723QE 27 inch 4K IPS Black',
        originalPrice: 14290000,
        totalStock: 35,
        imageUrl: 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=500&q=80',
        description: 'Màn hình đồ họa chuyên sâu 4K tấm nền IPS Black tương phản 2000:1.',
        categoryId: '',
      });
    }
  };

  const handleUploadFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    try {
      const res = await fileApi.uploadImage(file);
      if (res.data?.url) {
        setProductForm((prev) => ({ ...prev, imageUrl: res.data.url }));
        addToast('Upload ảnh thành công!', 'success');
      }
    } catch (err) {
      addToast(err.message || 'Upload ảnh thất bại', 'error');
    } finally {
      setUploadingImg(false);
    }
  };

  const handleProductSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        name: productForm.name.trim(),
        originalPrice: Number(productForm.originalPrice),
        totalStock: Number(productForm.totalStock),
        imageUrl: productForm.imageUrl.trim() || 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=500&q=80',
        description: productForm.description.trim() || 'Sản phẩm chính hãng MultiMart',
        categoryId: productForm.categoryId ? Number(productForm.categoryId) : null,
      };
      if (editingProductId) {
        await productApi.updateProduct(editingProductId, payload);
        addToast(`Đã cập nhật sản phẩm "${payload.name}"`, 'success');
      } else {
        await productApi.createProduct(payload);
        addToast(`Tạo sản phẩm "${payload.name}" thành công!`, 'success');
      }
      resetProductForm();
      loadCatalog();
    } catch (err) {
      addToast(err.message || 'Lưu sản phẩm thất bại', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteProduct = async (p) => {
    try {
      await productApi.deleteProduct(p.id);
      addToast(`Đã xóa mềm sản phẩm "${p.name}"`, 'success');
      loadCatalog();
    } catch (err) {
      addToast(err.message || 'Xóa sản phẩm thất bại', 'error');
    }
  };

  // --- Handlers: Categories ---
  const handleCreateCategory = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await categoryApi.create(categoryForm);
      addToast(`Tạo danh mục "${categoryForm.name}" thành công!`, 'success');
      setCategoryForm({ name: '', shelfCode: '', description: '' });
      loadCatalog();
    } catch (err) {
      addToast(err.message || 'Tạo danh mục thất bại', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteCategory = async (id) => {
    try {
      await categoryApi.remove(id);
      addToast('Đã xóa mềm danh mục', 'success');
      loadCatalog();
    } catch (err) {
      addToast(err.message || 'Xóa danh mục thất bại', 'error');
    }
  };

  // --- Handlers: Orders & Shipments ---
  const nextShipmentStep = (status) => {
    if (status === 'PENDING_PACKING') return { status: 'READY_TO_SHIP', label: 'Chốt đóng gói' };
    if (status === 'READY_TO_SHIP') return { status: 'IN_TRANSIT', label: 'Xuất kho giao' };
    if (status === 'IN_TRANSIT') return { status: 'DELIVERED', label: 'Xác nhận đã giao' };
    return null;
  };

  const handleOpenOrderDetail = async (orderId) => {
    setOrderDetailLoading(true);
    try {
      const res = await adminApi.getOrderById(orderId);
      setSelectedOrder(res.data || null);
    } catch (err) {
      addToast(err.message || 'Không thể tải chi tiết đơn hàng', 'error');
    } finally {
      setOrderDetailLoading(false);
    }
  };

  const handleAdvanceShipment = async (shipmentId, nextStatus) => {
    try {
      await adminApi.updateShipmentStatus(shipmentId, nextStatus);
      addToast(`Đã cập nhật kiện #${shipmentId} sang ${nextStatus}`, 'success');
      loadOrders();
      if (selectedOrder?.id) {
        const res = await adminApi.getOrderById(selectedOrder.id);
        setSelectedOrder(res.data || null);
      }
    } catch (err) {
      addToast(err.message || 'Cập nhật trạng thái kiện hàng thất bại', 'error');
    }
  };

  // --- Handlers: Vouchers ---
  const handleCreateVoucher = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const now = new Date();
      const end = new Date(now.getTime() + Number(voucherForm.daysValid || 30) * 86400000);
      await adminApi.createVoucher({
        code: voucherForm.code.trim().toUpperCase(),
        description: voucherForm.description.trim() || undefined,
        discountType: voucherForm.discountType,
        discountValue: Number(voucherForm.discountValue),
        maxDiscountAmount: voucherForm.discountType === 'PERCENTAGE' && voucherForm.maxDiscountAmount
          ? Number(voucherForm.maxDiscountAmount)
          : undefined,
        minOrderAmount: Number(voucherForm.minOrderAmount || 0),
        usageLimit: Number(voucherForm.usageLimit || 100),
        startTime: toLocalIso(now),
        endTime: toLocalIso(end),
      });
      addToast(`Đã tạo mã giảm giá ${voucherForm.code.trim().toUpperCase()}!`, 'success');
      setVoucherForm((prev) => ({ ...prev, code: '', description: '' }));
      loadVouchers();
    } catch (err) {
      addToast(err.message || 'Không thể tạo voucher', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleVoucher = async (v) => {
    const active = v.isActive ?? v.active;
    try {
      await adminApi.toggleVoucher(v.id);
      addToast(`Đã ${active ? 'tạm tắt' : 'kích hoạt'} mã ${v.code}`, 'success');
      loadVouchers();
    } catch (err) {
      addToast(err.message || 'Không thể đổi trạng thái voucher', 'error');
    }
  };

  // --- Handlers: Flash Sale ---
  const handleCreateFlashEvent = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const start = toLocalIso(new Date(Date.now() + 2000));
      const end = toLocalIso(new Date(Date.now() + Number(eventForm.hoursDuration || 12) * 3600000));
      const res = await adminApi.createEvent({
        name: eventForm.name.trim(),
        startTime: start,
        endTime: end,
      });
      await adminApi.updateFlashSaleStatus(res.data.id, 'ACTIVE');
      addToast('Tạo & kích hoạt sự kiện Flash Sale thành công!', 'success');
      setEventForm({ name: '', hoursDuration: 12 });
      loadFlashSales();
    } catch (err) {
      addToast(err.message || 'Tạo sự kiện Flash Sale thất bại', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddProductToFs = async (e) => {
    e.preventDefault();
    if (!addFsProductForm.eventId || !addFsProductForm.productId) return;
    setSubmitting(true);
    try {
      await adminApi.addProductToEvent(addFsProductForm.eventId, {
        productId: Number(addFsProductForm.productId),
        flashPrice: Number(addFsProductForm.flashPrice),
        totalAllocated: Number(addFsProductForm.totalAllocated),
        purchaseLimitPerUser: Number(addFsProductForm.purchaseLimitPerUser),
      });
      addToast('Đã thêm sản phẩm vào sự kiện Flash Sale!', 'success');
      loadFlashSales();
      loadCatalog();
    } catch (err) {
      addToast(err.message || 'Thêm sản phẩm vào Flash Sale thất bại', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleWarmUp = async (evId) => {
    try {
      const res = await adminApi.warmUpEvent(evId);
      addToast(res.data?.message || 'Đã làm nóng Redis Cache!', 'success');
    } catch (err) {
      addToast(err.message || 'Warm-up thất bại', 'error');
    }
  };

  const handleToggleEventStatus = async (ev) => {
    const next = ev.status === 'ACTIVE' ? 'ENDED' : 'ACTIVE';
    try {
      await adminApi.updateFlashSaleStatus(ev.id, next);
      addToast(`Sự kiện #${ev.id} đã chuyển sang ${next}`, 'success');
      loadFlashSales();
    } catch (err) {
      addToast(err.message || 'Không thể đổi trạng thái sự kiện', 'error');
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-300 text-sm">
        Đang khởi tạo MultiMart Admin Portal...
      </div>
    );
  }

  if (!isAdminLoggedIn) {
    return <AdminLoginPage />;
  }

  const filteredProducts = products.filter((p) =>
    !productSearch.trim() || p.name.toLowerCase().includes(productSearch.trim().toLowerCase())
  );
  const activeNav = NAV_ITEMS.find((n) => n.id === activeTab) || NAV_ITEMS[0];

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-slate-100">
      {/* Sidebar Desktop */}
      <aside className="lg:w-64 bg-slate-950 text-slate-200 flex flex-col shrink-0">
        <div className="p-5 border-b border-slate-800 flex items-center justify-between lg:justify-start lg:space-x-3">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-lg shadow-indigo-600/30">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <span className="text-lg font-black text-white tracking-tight block leading-none">
                MultiMart
              </span>
              <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-400">
                Admin Portal
              </span>
            </div>
          </div>
          <button
            onClick={logout}
            title="Đăng xuất"
            className="lg:hidden p-2 rounded-lg text-slate-400 hover:text-red-400 hover:bg-slate-800">
            <LogOut className="w-4 h-4" />
          </button>
        </div>

        <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto lg:flex-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  if (item.id !== 'orders') setSelectedOrder(null);
                }}
                className={`flex items-center space-x-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  active
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                    : 'text-slate-400 hover:text-white hover:bg-slate-900'
                }`}>
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="hidden lg:block p-4 border-t border-slate-800 space-y-3">
          <a
            href="http://localhost:5173"
            target="_blank"
            rel="noreferrer"
            className="w-full px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-slate-300 flex items-center justify-between">
            <span>Mở Storefront (:5173)</span>
            <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
          </a>

          <div className="flex items-center justify-between bg-slate-900/70 p-2.5 rounded-xl border border-slate-800">
            <div className="min-w-0">
              <p className="text-xs font-bold text-white truncate">{adminUser?.fullName || 'Admin'}</p>
              <p className="text-[10px] text-indigo-400 truncate">{adminUser?.email}</p>
            </div>
            <button
              type="button"
              onClick={logout}
              title="Đăng xuất"
              className="p-2 rounded-lg text-slate-400 hover:text-red-400 hover:bg-slate-800 shrink-0">
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between sticky top-0 z-20">
          <div className="flex items-center space-x-2.5">
            <activeNav.icon className="w-5 h-5 text-indigo-600" />
            <h1 className="text-lg font-extrabold text-slate-900">{activeNav.label}</h1>
          </div>
          <div className="flex items-center space-x-2.5">
            <a
              href="http://localhost:5173"
              target="_blank"
              rel="noreferrer"
              className="lg:hidden px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 flex items-center space-x-1">
              <span>Storefront</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <button
              type="button"
              onClick={handleRefreshCurrentTab}
              className="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center space-x-1.5">
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Làm mới</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto space-y-6 text-xs">
          {/* TAB 1: ANALYTICS */}
          {activeTab === 'analytics' && (
            <div className="space-y-5">
              {analyticsLoading ? (
                <div className="bg-white rounded-2xl p-12 text-center text-slate-500 border border-slate-200">
                  Đang tổng hợp số liệu kinh doanh...
                </div>
              ) : !analytics ? (
                <div className="bg-white rounded-2xl p-12 text-center text-slate-500 border border-slate-200">
                  Chưa có dữ liệu thống kê.
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="p-5 rounded-2xl bg-white border border-indigo-200 shadow-xs">
                      <p className="text-xs font-bold text-indigo-600">Tổng doanh thu</p>
                      <p className="text-2xl font-black text-slate-900 mt-1">{formatVND(analytics.totalRevenue)}</p>
                      <p className="text-[11px] text-slate-500 mt-1">Đơn thường: {formatVND(analytics.regularRevenue)}</p>
                    </div>
                    <div className="p-5 rounded-2xl bg-white border border-red-200 shadow-xs">
                      <p className="text-xs font-bold text-red-600">Doanh thu Flash Sale</p>
                      <p className="text-2xl font-black text-slate-900 mt-1">{formatVND(analytics.flashSaleRevenue)}</p>
                      <p className="text-[11px] text-slate-500 mt-1">{analytics.totalFlashSaleOrders} đơn chớp nhoáng</p>
                    </div>
                    <div className="p-5 rounded-2xl bg-white border border-emerald-200 shadow-xs">
                      <p className="text-xs font-bold text-emerald-700">Đơn hàng thường</p>
                      <p className="text-2xl font-black text-slate-900 mt-1">{analytics.totalOrders} đơn</p>
                      <p className="text-[11px] text-slate-500 mt-1">
                        Hoàn tất: {analytics.completedOrders} • Xử lý: {analytics.processingOrders} • Hủy: {analytics.cancelledOrders}
                      </p>
                    </div>
                    <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs">
                      <p className="text-xs font-bold text-slate-600">Hệ sinh thái</p>
                      <p className="text-2xl font-black text-slate-900 mt-1">{analytics.totalUsers} tài khoản</p>
                      <p className="text-[11px] text-slate-500 mt-1">{analytics.totalActiveProducts} sản phẩm đang bán</p>
                    </div>
                  </div>

                  <RevenueLineChartCard analytics={analytics} />

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <CategoryDonutChartCard categorySales={analytics.categorySales || []} />

                    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
                      <h2 className="text-sm font-bold text-slate-900">Top sản phẩm bán chạy</h2>
                      {(analytics.topSellingProducts || []).length === 0 ? (
                        <p className="text-slate-500">Chưa có dữ liệu bán hàng.</p>
                      ) : (
                        <div className="space-y-2">
                          {analytics.topSellingProducts.map((item, idx) => (
                            <div key={item.productId} className="flex items-center justify-between bg-slate-50 px-3.5 py-2.5 rounded-xl border border-slate-200">
                              <span className="truncate font-semibold text-slate-800">
                                #{idx + 1} {item.productName}
                              </span>
                              <span className="shrink-0 font-bold text-indigo-700 ml-3">
                                {item.totalSold} sp • {formatVND(item.totalRevenue)}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="bg-white p-5 rounded-2xl border border-amber-200 shadow-xs space-y-3">
                    <h2 className="text-sm font-bold text-amber-900 flex items-center space-x-1.5">
                      <AlertTriangle className="w-4 h-4 text-amber-600" />
                      <span>Cảnh báo sắp hết hàng (≤ 10 sp)</span>
                    </h2>
                    {(analytics.lowStockProducts || []).length === 0 ? (
                      <p className="text-emerald-700 font-semibold">Tất cả sản phẩm đều còn tồn kho an toàn.</p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {analytics.lowStockProducts.map((p) => (
                          <div key={p.productId} className="flex items-center justify-between bg-amber-50/70 px-3.5 py-2.5 rounded-xl border border-amber-200">
                            <span className="truncate font-semibold text-slate-800">{p.name}</span>
                            <span className="shrink-0 font-black text-red-600 ml-3">Còn {p.totalStock}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          {/* TAB 2: PRODUCTS */}
          {activeTab === 'products' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-5 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3 h-fit">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <span className="font-bold text-sm text-slate-900 flex items-center space-x-1.5">
                    <PlusCircle className="w-4 h-4 text-indigo-600" />
                    <span>{editingProductId ? `Sửa sản phẩm #${editingProductId}` : 'Tạo sản phẩm mới'}</span>
                  </span>
                  {editingProductId && (
                    <button type="button" onClick={resetProductForm} className="text-xs font-bold text-red-600 hover:underline">
                      Hủy sửa
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                  <span className="text-[11px] font-bold text-slate-600 flex items-center space-x-1 mr-1">
                    <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Mẫu nhanh:</span>
                  </span>
                  <button type="button" onClick={() => handleQuickFillProduct('macbook')} className="px-2 py-1 rounded bg-white border border-slate-200 text-[11px]">💻 MacBook</button>
                  <button type="button" onClick={() => handleQuickFillProduct('mouse')} className="px-2 py-1 rounded bg-white border border-slate-200 text-[11px]">🖱️ Chuột</button>
                  <button type="button" onClick={() => handleQuickFillProduct('monitor')} className="px-2 py-1 rounded bg-white border border-slate-200 text-[11px]">🖥️ Màn hình</button>
                </div>

                <form onSubmit={handleProductSubmit} className="space-y-3">
                  <input
                    type="text"
                    required
                    value={productForm.name}
                    onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                    placeholder="Tên sản phẩm *"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300"
                  />
                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      type="number"
                      required
                      min="1000"
                      value={productForm.originalPrice}
                      onChange={(e) => setProductForm({ ...productForm, originalPrice: e.target.value })}
                      placeholder="Giá bán (VNĐ) *"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300"
                    />
                    <input
                      type="number"
                      required
                      min="0"
                      value={productForm.totalStock}
                      onChange={(e) => setProductForm({ ...productForm, totalStock: e.target.value })}
                      placeholder="Tồn kho *"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300"
                    />
                  </div>
                  <select
                    value={productForm.categoryId}
                    onChange={(e) => setProductForm({ ...productForm, categoryId: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white">
                    <option value="">-- Chọn danh mục (tùy chọn) --</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>{cat.name}</option>
                    ))}
                  </select>

                  <div className="flex gap-2 items-center">
                    <input
                      type="text"
                      value={productForm.imageUrl}
                      onChange={(e) => setProductForm({ ...productForm, imageUrl: e.target.value })}
                      placeholder="URL ảnh hoặc upload từ máy →"
                      className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300"
                    />
                    <label className="px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold cursor-pointer flex items-center space-x-1 shrink-0">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{uploadingImg ? 'Đang tải...' : 'Upload'}</span>
                      <input type="file" accept="image/*" onChange={handleUploadFile} className="hidden" />
                    </label>
                  </div>

                  {productForm.imageUrl && (
                    <img src={productForm.imageUrl} alt="Preview" className="h-24 w-24 object-cover rounded-xl border border-slate-200" />
                  )}

                  <textarea
                    rows="3"
                    value={productForm.description}
                    onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                    placeholder="Mô tả chi tiết sản phẩm..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300"
                  />

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold">
                    {submitting ? 'ĐANG LƯU...' : editingProductId ? 'CẬP NHẬT SẢN PHẨM' : 'TẠO SẢN PHẨM MỚI'}
                  </button>
                </form>
              </div>

              <div className="lg:col-span-7 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-100">
                  <h2 className="font-bold text-sm text-slate-900">Kho sản phẩm ({filteredProducts.length})</h2>
                  <div className="relative w-full sm:w-64">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={productSearch}
                      onChange={(e) => setProductSearch(e.target.value)}
                      placeholder="Lọc nhanh theo tên..."
                      className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                    />
                  </div>
                </div>

                <div className="space-y-2 max-h-[560px] overflow-y-auto pr-1">
                  {filteredProducts.map((p) => (
                    <div key={p.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
                      <div className="flex items-center space-x-3 min-w-0">
                        <img
                          src={p.imageUrl || 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=200&q=60'}
                          alt={p.name}
                          className="w-12 h-12 rounded-lg object-cover border border-slate-200 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="font-bold text-slate-900 truncate">{p.name}</p>
                          <p className="text-[11px] text-slate-500">
                            {p.categoryName || 'Chưa phân loại'} • <strong className="text-red-600">{formatVND(p.originalPrice)}</strong> • Kho: <strong>{p.totalStock}</strong>
                          </p>
                        </div>
                      </div>
                      <div className="flex space-x-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingProductId(p.id);
                            setProductForm({
                              name: p.name || '',
                              originalPrice: p.originalPrice || '',
                              totalStock: p.totalStock ?? '',
                              imageUrl: p.imageUrl || '',
                              description: p.description || '',
                              categoryId: p.categoryId || '',
                            });
                          }}
                          title="Sửa"
                          className="p-2 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100">
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(p)}
                          title="Xóa mềm"
                          className="p-2 rounded-lg bg-red-50 text-red-600 hover:bg-red-100">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: CATEGORIES */}
          {activeTab === 'categories' && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
              <form onSubmit={handleCreateCategory} className="md:col-span-5 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3 h-fit">
                <h2 className="font-bold text-sm text-slate-900">Tạo Danh Mục Mới</h2>
                <input
                  type="text"
                  required
                  value={categoryForm.name}
                  onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                  placeholder="Tên danh mục (VD: Laptop Gaming) *"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300"
                />
                <input
                  type="text"
                  value={categoryForm.shelfCode}
                  onChange={(e) => setCategoryForm({ ...categoryForm, shelfCode: e.target.value })}
                  placeholder="Mã kệ 3D gợi ý (VD: SHELF_E)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300"
                />
                <textarea
                  rows="3"
                  value={categoryForm.description}
                  onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })}
                  placeholder="Mô tả danh mục..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300"
                />
                <button type="submit" disabled={submitting} className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold">
                  TẠO DANH MỤC
                </button>
              </form>

              <div className="md:col-span-7 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-2.5">
                <h2 className="font-bold text-sm text-slate-900">Danh mục đang hoạt động ({categories.length})</h2>
                {categories.map((c) => (
                  <div key={c.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                    <div>
                      <p className="font-bold text-slate-900">{c.name}</p>
                      <p className="text-[11px] text-slate-500">Slug: {c.slug} {c.shelfCode ? `• ${c.shelfCode}` : ''}</p>
                    </div>
                    <button type="button" onClick={() => handleDeleteCategory(c.id)} className="p-2 rounded-lg bg-red-50 text-red-600 hover:bg-red-100">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: ORDERS & SHIPMENTS + ADMIN ORDER DETAIL */}
          {activeTab === 'orders' && (
            selectedOrder || orderDetailLoading ? (
              <div className="space-y-4">
                {orderDetailLoading ? (
                  <div className="bg-white rounded-2xl p-12 text-center text-slate-500 border border-slate-200">
                    Đang tải chi tiết đơn hàng...
                  </div>
                ) : selectedOrder && (
                  <>
                    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center space-x-3">
                        <button
                          type="button"
                          onClick={() => setSelectedOrder(null)}
                          className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center">
                          <ArrowLeft className="w-4 h-4" />
                        </button>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="text-base font-black text-slate-900">Chi tiết đơn {selectedOrder.orderCode}</h2>
                            <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 font-bold text-[10px]">
                              {selectedOrder.status}
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-bold text-[10px]">
                              {selectedOrder.paymentMethod} • {selectedOrder.paymentStatus}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            Khách hàng User ID #{selectedOrder.userId} • Tạo lúc: {selectedOrder.createdAt}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleOpenOrderDetail(selectedOrder.id)}
                        className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 font-bold text-xs flex items-center space-x-1">
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Làm mới đơn</span>
                      </button>
                    </div>

                    {/* Line Status Stepper theo phong cách Shopee */}
                    <OrderTimelineStepper order={selectedOrder} />

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                      <div className="lg:col-span-8 space-y-4">
                        {/* Kiện giao vận */}
                        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
                          <h3 className="font-bold text-sm text-slate-900 flex items-center space-x-1.5">
                            <Truck className="w-4 h-4 text-indigo-600" />
                            <span>Kiện giao hàng ({(selectedOrder.shipments || []).length})</span>
                          </h3>
                          {(selectedOrder.shipments || []).map((shp, sIdx) => {
                            const nextStep = nextShipmentStep(shp.status);
                            return (
                              <div key={shp.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex items-center space-x-2">
                                    <MapPin className="w-4 h-4 text-indigo-600" />
                                    <span className="font-bold text-indigo-800">Kiện #{sIdx + 1} • {shp.shipmentCode}</span>
                                    <span className="px-2 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-bold">
                                      {shp.carrier} • {shp.trackingNumber}
                                    </span>
                                  </div>
                                  <div className="flex items-center space-x-2">
                                    <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 text-[10px] font-bold">
                                      {shp.status}
                                    </span>
                                    {nextStep && (
                                      <button
                                        type="button"
                                        onClick={() => handleAdvanceShipment(shp.id, nextStep.status)}
                                        className="px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[11px] whitespace-nowrap">
                                        {nextStep.label}
                                      </button>
                                    )}
                                  </div>
                                </div>
                                <p className="text-[11px] text-slate-700">
                                  Người nhận: <strong>{shp.receiverName}</strong> ({shp.receiverPhone}) — {shp.shippingAddress}
                                </p>
                                <div className="bg-white p-2.5 rounded-lg border border-slate-200 space-y-1">
                                  {(shp.items || []).map((si) => (
                                    <div key={si.productId} className="flex justify-between text-[11px]">
                                      <span>• {si.productName}</span>
                                      <span className="font-bold">x{si.allocatedQuantity}</span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {/* Danh sách sản phẩm */}
                        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-2.5">
                          <h3 className="font-bold text-sm text-slate-900">Sản phẩm trong đơn ({(selectedOrder.items || []).length})</h3>
                          {(selectedOrder.items || []).map((it) => (
                            <div key={it.productId} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                              <div>
                                <p className="font-bold text-slate-900">{it.productName}</p>
                                <p className="text-[11px] text-slate-500">{formatVND(it.unitPrice)} × {it.quantity}</p>
                              </div>
                              <span className="font-black text-slate-900">{formatVND(it.subtotal)}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Tài chính */}
                      <div className="lg:col-span-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
                        <h3 className="font-bold text-sm text-slate-900 flex items-center space-x-1.5 pb-2 border-b border-slate-100">
                          <Receipt className="w-4 h-4 text-emerald-600" />
                          <span>Chi tiết tài chính</span>
                        </h3>
                        <div className="space-y-2">
                          <div className="flex justify-between text-slate-600">
                            <span>Tạm tính:</span>
                            <span className="font-bold text-slate-900">{formatVND(selectedOrder.itemsSubtotal)}</span>
                          </div>
                          <div className="flex justify-between text-slate-600">
                            <span>Phí vận chuyển:</span>
                            <span className="font-bold text-slate-900">{formatVND(selectedOrder.totalShippingFee)}</span>
                          </div>
                          {selectedOrder.voucherCode && Number(selectedOrder.voucherDiscount) > 0 && (
                            <div className="flex justify-between text-emerald-700">
                              <span>Voucher ({selectedOrder.voucherCode}):</span>
                              <span className="font-bold">-{formatVND(selectedOrder.voucherDiscount)}</span>
                            </div>
                          )}
                          {Number(selectedOrder.pointsUsed) > 0 && (
                            <div className="flex justify-between text-amber-700">
                              <span>Điểm dùng ({selectedOrder.pointsUsed}đ):</span>
                              <span className="font-bold">-{formatVND(selectedOrder.pointsDiscount)}</span>
                            </div>
                          )}
                          <div className="flex justify-between pt-2 border-t border-slate-200 text-sm font-black">
                            <span>Tổng thu:</span>
                            <span className="text-red-600">{formatVND(selectedOrder.totalAmount)}</span>
                          </div>
                        </div>
                        {selectedOrder.note && (
                          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px]">
                            <p className="font-bold text-slate-500">Ghi chú khách hàng:</p>
                            <p className="text-slate-700 mt-0.5">{selectedOrder.note}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {ordersLoading ? (
                  <div className="bg-white rounded-2xl p-12 text-center text-slate-500 border border-slate-200">
                    Đang tải danh sách đơn hàng...
                  </div>
                ) : adminOrders.length === 0 ? (
                  <div className="bg-white rounded-2xl p-12 text-center text-slate-500 border border-slate-200">
                    Chưa có đơn hàng thông thường nào trên sàn.
                  </div>
                ) : (
                  adminOrders.map((order) => (
                    <div key={order.id} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-sm text-slate-900">{order.orderCode}</span>
                          <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-bold text-[10px]">
                            {order.status}
                          </span>
                          {order.voucherCode && (
                            <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-bold text-[10px]">
                              🎟 {order.voucherCode} (-{formatVND(order.voucherDiscount)})
                            </span>
                          )}
                          {Number(order.pointsUsed) > 0 && (
                            <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 font-bold text-[10px]">
                              ⭐ -{order.pointsUsed}đ (-{formatVND(order.pointsDiscount)})
                            </span>
                          )}
                        </div>
                        <div className="flex items-center space-x-3">
                          <span className="font-black text-red-600 text-sm">
                            {formatVND(order.totalAmount)} ({order.paymentMethod}/{order.paymentStatus})
                          </span>
                          <button
                            type="button"
                            onClick={() => handleOpenOrderDetail(order.id)}
                            className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold text-[11px] flex items-center space-x-1">
                            <Eye className="w-3.5 h-3.5" />
                            <span>Xem chi tiết</span>
                          </button>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                        {(order.shipments || []).map((shp) => {
                          const nextStep = nextShipmentStep(shp.status);
                          return (
                            <div key={shp.id} className="bg-slate-50 p-3 rounded-xl border border-slate-200 flex items-center justify-between gap-3">
                              <div className="min-w-0">
                                <p className="font-bold text-indigo-700 truncate">{shp.shipmentCode} ({shp.status})</p>
                                <p className="text-[11px] text-slate-600 truncate">{shp.receiverName} ({shp.receiverPhone}) — {shp.shippingAddress}</p>
                              </div>
                              {nextStep && (
                                <button
                                  type="button"
                                  onClick={() => handleAdvanceShipment(shp.id, nextStep.status)}
                                  className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[11px] shrink-0 whitespace-nowrap">
                                  {nextStep.label}
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )
          )}

          {/* TAB 5: VOUCHERS */}
          {activeTab === 'vouchers' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <form onSubmit={handleCreateVoucher} className="lg:col-span-5 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3 h-fit">
                <p className="font-bold text-sm text-slate-900 flex items-center space-x-1.5">
                  <Ticket className="w-4 h-4 text-indigo-600" />
                  <span>Tạo mã giảm giá mới</span>
                </p>
                <input
                  type="text"
                  required
                  value={voucherForm.code}
                  onChange={(e) => setVoucherForm({ ...voucherForm, code: e.target.value.toUpperCase() })}
                  placeholder="Mã voucher (VD: SALE50K) *"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 uppercase font-bold"
                />
                <input
                  type="text"
                  value={voucherForm.description}
                  onChange={(e) => setVoucherForm({ ...voucherForm, description: e.target.value })}
                  placeholder="Mô tả ngắn (VD: Giảm 50K cho đơn từ 300K)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300"
                />
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-[11px] font-bold text-slate-500">Loại giảm</label>
                    <select
                      value={voucherForm.discountType}
                      onChange={(e) => setVoucherForm({ ...voucherForm, discountType: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white mt-0.5">
                      <option value="PERCENTAGE">Phần trăm (%)</option>
                      <option value="FIXED_AMOUNT">Số tiền cố định (đ)</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-500">
                      Giá trị {voucherForm.discountType === 'PERCENTAGE' ? '(%)' : '(VNĐ)'}
                    </label>
                    <input
                      type="number"
                      required
                      min="1"
                      value={voucherForm.discountValue}
                      onChange={(e) => setVoucherForm({ ...voucherForm, discountValue: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 mt-0.5"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  {voucherForm.discountType === 'PERCENTAGE' && (
                    <div>
                      <label className="text-[11px] font-bold text-slate-500">Giảm tối đa (VNĐ)</label>
                      <input
                        type="number"
                        min="0"
                        value={voucherForm.maxDiscountAmount}
                        onChange={(e) => setVoucherForm({ ...voucherForm, maxDiscountAmount: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 mt-0.5"
                      />
                    </div>
                  )}
                  <div>
                    <label className="text-[11px] font-bold text-slate-500">Đơn tối thiểu (VNĐ)</label>
                    <input
                      type="number"
                      min="0"
                      value={voucherForm.minOrderAmount}
                      onChange={(e) => setVoucherForm({ ...voucherForm, minOrderAmount: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 mt-0.5"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-500">Lượt dùng tối đa</label>
                    <input
                      type="number"
                      min="1"
                      value={voucherForm.usageLimit}
                      onChange={(e) => setVoucherForm({ ...voucherForm, usageLimit: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 mt-0.5"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-500">Hiệu lực (ngày)</label>
                    <input
                      type="number"
                      min="1"
                      value={voucherForm.daysValid}
                      onChange={(e) => setVoucherForm({ ...voucherForm, daysValid: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 mt-0.5"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold">
                  + Phát hành Voucher
                </button>
              </form>

              <div className="lg:col-span-7 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-2.5">
                <h2 className="font-bold text-sm text-slate-900">Danh sách Voucher ({vouchers.length})</h2>
                {vouchers.length === 0 ? (
                  <p className="text-center py-8 text-slate-500">Chưa có voucher nào.</p>
                ) : (
                  vouchers.map((v) => {
                    const active = v.isActive ?? v.active;
                    return (
                      <div key={v.id} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center space-x-2">
                            <span className="font-mono font-black text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                              {v.code}
                            </span>
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>
                              {active ? 'ĐANG BẬT' : 'TẠM TẮT'}
                            </span>
                          </div>
                          <p className="font-semibold text-slate-800 mt-1 truncate">
                            {v.discountType === 'PERCENTAGE'
                              ? `Giảm ${v.discountValue}%${v.maxDiscountAmount ? ` (tối đa ${formatVND(v.maxDiscountAmount)})` : ''}`
                              : `Giảm ${formatVND(v.discountValue)}`}
                            {' • '}Đơn tối thiểu {formatVND(v.minOrderAmount)}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            Đã dùng: {v.usedCount}/{v.usageLimit} {v.description ? `• ${v.description}` : ''}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleToggleVoucher(v)}
                          className={`px-3 py-1.5 rounded-lg font-bold text-[11px] shrink-0 whitespace-nowrap ${
                            active ? 'bg-amber-100 text-amber-800 hover:bg-amber-200' : 'bg-emerald-600 text-white hover:bg-emerald-700'
                          }`}>
                          {active ? 'Tạm tắt' : 'Bật lại'}
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* TAB 6: FLASH SALE */}
          {activeTab === 'flashsale' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <form onSubmit={handleCreateFlashEvent} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
                  <h2 className="font-bold text-sm text-slate-900 flex items-center space-x-1.5">
                    <CalendarPlus className="w-4 h-4 text-orange-600" />
                    <span>Tạo Sự Kiện Flash Sale Mới</span>
                  </h2>
                  <input
                    type="text"
                    required
                    value={eventForm.name}
                    onChange={(e) => setEventForm({ ...eventForm, name: e.target.value })}
                    placeholder="Tên sự kiện (VD: Siêu Sale Cuối Tuần) *"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300"
                  />
                  <div className="flex items-center space-x-2">
                    <span className="text-slate-600 font-medium">Thời lượng (giờ):</span>
                    <input
                      type="number"
                      min="1"
                      max="168"
                      value={eventForm.hoursDuration}
                      onChange={(e) => setEventForm({ ...eventForm, hoursDuration: e.target.value })}
                      className="w-24 px-3 py-2 rounded-xl border border-slate-300"
                    />
                    <button type="submit" disabled={submitting} className="flex-1 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold">
                      Tạo & Kích Hoạt
                    </button>
                  </div>
                </form>

                <form onSubmit={handleAddProductToFs} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
                  <h2 className="font-bold text-sm text-slate-900">Đưa Sản Phẩm Vào Flash Sale</h2>
                  <div className="grid grid-cols-2 gap-2.5">
                    <select
                      required
                      value={addFsProductForm.eventId}
                      onChange={(e) => setAddFsProductForm({ ...addFsProductForm, eventId: e.target.value })}
                      className="px-3 py-2 rounded-xl border border-slate-300 bg-white">
                      <option value="">-- Chọn Event --</option>
                      {flashEvents.map((ev) => (
                        <option key={ev.id} value={ev.id}>#{ev.id} {ev.name}</option>
                      ))}
                    </select>
                    <select
                      required
                      value={addFsProductForm.productId}
                      onChange={(e) => setAddFsProductForm({ ...addFsProductForm, productId: e.target.value })}
                      className="px-3 py-2 rounded-xl border border-slate-300 bg-white">
                      <option value="">-- Chọn SP --</option>
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>{p.name} (Kho {p.totalStock})</option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="number"
                      required
                      min="1000"
                      placeholder="Giá sale *"
                      value={addFsProductForm.flashPrice}
                      onChange={(e) => setAddFsProductForm({ ...addFsProductForm, flashPrice: e.target.value })}
                      className="px-3 py-2 rounded-xl border border-slate-300"
                    />
                    <input
                      type="number"
                      required
                      min="1"
                      placeholder="Suất bán *"
                      value={addFsProductForm.totalAllocated}
                      onChange={(e) => setAddFsProductForm({ ...addFsProductForm, totalAllocated: e.target.value })}
                      className="px-3 py-2 rounded-xl border border-slate-300"
                    />
                    <input
                      type="number"
                      required
                      min="1"
                      placeholder="Giới hạn/user"
                      value={addFsProductForm.purchaseLimitPerUser}
                      onChange={(e) => setAddFsProductForm({ ...addFsProductForm, purchaseLimitPerUser: e.target.value })}
                      className="px-3 py-2 rounded-xl border border-slate-300"
                    />
                  </div>
                  <button type="submit" disabled={submitting} className="w-full py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold">
                    Giam Kho & Thêm Vào Sale
                  </button>
                </form>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-2.5">
                <h2 className="font-bold text-sm text-slate-900">Danh Sách Sự Kiện ({flashEvents.length})</h2>
                {flashEvents.map((ev) => (
                  <div key={ev.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-bold text-slate-900">#{ev.id} • {ev.name}</p>
                      <p className="text-[11px] text-slate-500">
                        Trạng thái: <strong>{ev.status}</strong> • {(ev.products || []).length} sản phẩm
                      </p>
                    </div>
                    <div className="flex space-x-2">
                      <button type="button" onClick={() => handleWarmUp(ev.id)} className="px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white font-bold text-[11px]">
                        🔥 Warm-Up
                      </button>
                      <button type="button" onClick={() => handleToggleEventStatus(ev)} className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-700 font-bold text-[11px]">
                        {ev.status === 'ACTIVE' ? 'Kết thúc' : 'Kích hoạt'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Toast Notifications */}
      <div className="fixed bottom-5 right-5 z-50 space-y-2 max-w-sm pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`px-4 py-3 rounded-2xl shadow-xl flex items-center space-x-2 text-xs font-semibold pointer-events-auto ${
              toast.type === 'success'
                ? 'bg-emerald-600 text-white'
                : toast.type === 'error'
                ? 'bg-red-600 text-white'
                : 'bg-slate-900 text-white'
            }`}>
            {toast.type === 'success' ? (
              <CheckCircle className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{toast.message}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
