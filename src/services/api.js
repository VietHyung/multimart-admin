import axios from 'axios';

const TOKEN_KEY = 'multimart_admin_token';
const REFRESH_KEY = 'multimart_admin_refresh_token';
const USER_KEY = 'multimart_admin_user';

const apiClient = axios.create({
  baseURL: '',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

let isRefreshing = false;
let refreshSubscribers = [];

function subscribeTokenRefresh(cb) {
  refreshSubscribers.push(cb);
}

function onTokenRefreshed(newToken) {
  refreshSubscribers.forEach((cb) => cb(newToken));
  refreshSubscribers = [];
}

export function clearAdminSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(REFRESH_KEY);
  localStorage.removeItem(USER_KEY);
  window.dispatchEvent(new Event('admin-auth-expired'));
}

apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response) => response.data,
  async (error) => {
    const originalRequest = error.config;
    const status = error.response ? error.response.status : null;

    if (
      status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !originalRequest.url?.includes('/api/v1/auth/login') &&
      !originalRequest.url?.includes('/api/v1/auth/refresh')
    ) {
      const refreshToken = localStorage.getItem(REFRESH_KEY);
      if (refreshToken) {
        if (isRefreshing) {
          return new Promise((resolve, reject) => {
            subscribeTokenRefresh((newToken) => {
              if (!newToken) {
                reject(error);
                return;
              }
              originalRequest.headers['Authorization'] = `Bearer ${newToken}`;
              resolve(apiClient(originalRequest));
            });
          });
        }

        originalRequest._retry = true;
        isRefreshing = true;
        try {
          const refreshRes = await axios.post('/api/v1/auth/refresh', { refreshToken });
          const newToken = refreshRes.data?.data?.accessToken;
          const newRefresh = refreshRes.data?.data?.refreshToken;
          const user = refreshRes.data?.data?.user;
          if (newToken) {
            localStorage.setItem(TOKEN_KEY, newToken);
            if (newRefresh) localStorage.setItem(REFRESH_KEY, newRefresh);
            if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
            isRefreshing = false;
            onTokenRefreshed(newToken);
            originalRequest.headers['Authorization'] = `Bearer ${newToken}`;
            return apiClient(originalRequest);
          }
        } catch (refreshErr) {
          isRefreshing = false;
          onTokenRefreshed(null);
          clearAdminSession();
        }
      } else if (localStorage.getItem(TOKEN_KEY)) {
        clearAdminSession();
      }
    }

    const errorData = error.response ? error.response.data : null;
    let message = 'Có lỗi xảy ra, vui lòng thử lại sau';
    let code = 9999;

    if (errorData) {
      message = errorData.message || message;
      code = errorData.code || (status || 9999);
    }
    return Promise.reject({ code, message, original: error });
  }
);

export const authApi = {
  login: (credentials) => apiClient.post('/api/v1/auth/login', credentials),
  getCurrentUser: () => apiClient.get('/api/v1/auth/me'),
};

export const fileApi = {
  uploadImage: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return apiClient.post('/api/v1/files/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};

export const categoryApi = {
  getAll: () => apiClient.get('/api/v1/categories'),
  create: (data) => apiClient.post('/api/v1/categories', data),
  update: (id, data) => apiClient.put(`/api/v1/categories/${id}`, data),
  remove: (id) => apiClient.delete(`/api/v1/categories/${id}`),
};

export const productApi = {
  getProducts: ({ page = 0, size = 100, sortBy = 'createdAt', direction = 'desc' } = {}) => {
    const params = new URLSearchParams({
      page: String(page),
      size: String(size),
      sortBy,
      direction,
    });
    return apiClient.get(`/api/v1/products?${params.toString()}`);
  },
  createProduct: (data) => apiClient.post('/api/v1/products', data),
  updateProduct: (id, data) => apiClient.put(`/api/v1/products/${id}`, data),
  deleteProduct: (id) => apiClient.delete(`/api/v1/products/${id}`),
};

export const adminApi = {
  getAllFlashSales: () => apiClient.get('/api/v1/admin/flash-sales'),
  createEvent: (eventData) => apiClient.post('/api/v1/admin/flash-sales', eventData),
  addProductToEvent: (eventId, productData) => apiClient.post(`/api/v1/admin/flash-sales/${eventId}/products`, productData),
  warmUpEvent: (eventId) => apiClient.post(`/api/v1/admin/flash-sales/${eventId}/warm-up`),
  updateFlashSaleStatus: (eventId, status) => apiClient.patch(`/api/v1/admin/flash-sales/${eventId}/status`, { status }),
  getAllOrders: (page = 0, size = 30) => apiClient.get(`/api/v1/admin/orders?page=${page}&size=${size}`),
  getOrderById: (id) => apiClient.get(`/api/v1/orders/${id}`),
  updateShipmentStatus: (shipmentId, status) => apiClient.patch(`/api/v1/admin/shipments/${shipmentId}/status`, { status }),
  getVouchers: () => apiClient.get('/api/v1/admin/vouchers'),
  createVoucher: (data) => apiClient.post('/api/v1/admin/vouchers', data),
  toggleVoucher: (id) => apiClient.patch(`/api/v1/admin/vouchers/${id}/toggle`),
  getAnalytics: () => apiClient.get('/api/v1/admin/analytics'),
};

export { TOKEN_KEY, REFRESH_KEY, USER_KEY };
export default apiClient;
