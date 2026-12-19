# MultiMart Admin Portal (`multimart-admin`)

Cổng quản trị độc lập (**Admin Portal**) cho hệ sinh thái thương mại điện tử **MultiMart**, được tách riêng hoàn toàn khỏi màn hình mua sắm khách hàng (`multimart-fe`) nhằm bảo đảm phân quyền `ROLE_ADMIN`, kiểm soát vận hành kho, điều phối đơn hàng và phân tích doanh thu tập trung.

---

## 1. Tính Năng Quản Trị Chính

- **Đăng Nhập Riêng Cho Quản Trị Viên (`AdminLoginPage`)**:
  - Xác thực JWT riêng biệt (`AdminAuthContext`), kiểm tra bắt buộc vai trò `ROLE_ADMIN`.
- **Dashboard Thống Kê Tổng Quan (`Thống kê tổng quan`)**:
  - Các thẻ KPI: Tổng doanh thu, Doanh thu Flash Sale, Số lượng đơn hàng theo trạng thái (`Hoàn tất`, `Đang xử lý`, `Hủy`), Hệ sinh thái tài khoản & sản phẩm.
  - **Biểu đồ Đường Doanh Thu (`RevenueLineChartCard`)**: Hỗ trợ chuyển đổi trực tiếp giữa 3 chế độ **`Theo Ngày`**, **`Theo Tháng`**, **`Theo Năm`** với điểm dữ liệu tương tác & vùng tô gradient.
  - **Biểu đồ Tròn Danh Mục (`CategoryDonutChartCard`)**: SVG Donut Chart thể hiện tỷ trọng doanh số & số lượng sản phẩm bán ra theo từng danh mục hàng hóa.
  - Bảng **Top sản phẩm bán chạy**.
- **Quản Lý Sản Phẩm & Upload Ảnh**:
  - Tạo, chỉnh sửa, ẩn/xóa mềm sản phẩm, gán danh mục, cập nhật tồn kho & upload ảnh trực tiếp từ máy tính qua `/api/v1/files/upload`.
- **Quản Lý Danh Mục & Mã Giảm Giá**:
  - CRUD danh mục sản phẩm (`slug`, mô tả, mã kệ `shelfCode`).
  - CRUD Voucher (`PERCENTAGE` / `FIXED_AMOUNT`, giá trị tối thiểu, mức giảm tối đa, giới hạn lượt dùng, trạng thái bật/tắt).
- **Điều Phối Đơn Hàng & Multi-Shipment (`Đơn & Shipments`)**:
  - Danh sách toàn bộ đơn hàng kèm màn hình **Chi tiết đơn hàng** cho Admin.
  - Tích hợp **`OrderTimelineStepper`** 5 bước kiểu Shopee đồng bộ tiến trình thực tế với Storefront.
  - Cập nhật từng bước cho từng kiện hàng: `Chốt đóng gói` (`READY_TO_SHIP`) → `Xuất kho giao` (`IN_TRANSIT`) → `Xác nhận đã giao` (`DELIVERED`) hoặc hủy kiện (`CANCELLED`).
- **Quản Lý Đợt Flash Sale**:
  - Tạo mới, gán sản phẩm giảm giá & giới hạn số lượng Flash Sale, bật/tắt trạng thái sự kiện và kích hoạt Redis Cache Warm-up.

---

## 2. Cấu Trúc Thư Mục

```text
multimart-admin/
├── vite.config.js                   # Chạy tại cổng 5174, proxy /api & /uploads -> 8080
├── tailwind.config.js
└── src/
    ├── main.jsx
    ├── App.jsx                      # Shell Sidebar + 6 phân hệ quản trị + Admin Order Detail
    ├── context/
    │   └── AdminAuthContext.jsx     # Quản lý phiên đăng nhập riêng cho ROLE_ADMIN
    ├── services/
    │   └── api.js                   # Axios Client cho Admin APIs
    ├── pages/
    │   └── AdminLoginPage.jsx       # Màn hình đăng nhập Quản trị viên
    └── components/
        ├── AnalyticsCharts.jsx      # Biểu đồ đường Ngày/Tháng/Năm & Donut Danh mục
        └── OrderTimelineStepper.jsx # Thanh trạng thái đơn hàng 5 bước kiểu Shopee
```

---

## 3. Hướng Dẫn Khởi Chạy Nhanh

### Yêu cầu
- **Node.js 18+**
- **MultiMart Backend** đang chạy tại `http://localhost:8080`

### Cài đặt & Khởi chạy
```powershell
cd multimart-admin
npm install
npm run dev
```

Truy cập Admin Portal tại: **`http://localhost:5174`**

### Build Production
```powershell
npm run build
```

### Tài khoản Quản trị mẫu
- **Email**: `admin@multimart.com`
- **Mật khẩu**: `Admin@123456`
