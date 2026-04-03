const BASE_URLS = {
  auth: import.meta.env.VITE_AUTH_SERVICE_URL || 'http://localhost:3001',
  accounts: import.meta.env.VITE_ACCOUNT_SERVICE_URL || 'http://localhost:3002',
  transactions: import.meta.env.VITE_TRANSACTION_SERVICE_URL || 'http://localhost:3003',
  portfolio: import.meta.env.VITE_PORTFOLIO_SERVICE_URL || 'http://localhost:3004',
  admin: import.meta.env.VITE_ADMIN_SERVICE_URL || 'http://localhost:3005',
  subscription: import.meta.env.VITE_SUBSCRIPTION_SERVICE_URL || 'http://localhost:3006',
};

const getToken = () => localStorage.getItem('finpilot_token');

const request = async (service: keyof typeof BASE_URLS, path: string, options: RequestInit = {}) => {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${BASE_URLS[service]}${path}`, { ...options, headers });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(err.error || 'Request failed');
  }
  return res.json();
};

export const authApi = {
  login: (data: { email: string; password: string }) =>
    request('auth', '/api/auth/login', { method: 'POST', body: JSON.stringify(data) }),
  register: (data: { email: string; password: string; name: string; role: string }) =>
    request('auth', '/api/auth/register', { method: 'POST', body: JSON.stringify(data) }),
  sendOtp: (email: string) =>
    request('auth', '/api/auth/send-otp', { method: 'POST', body: JSON.stringify({ email }) }),
  verifyOtp: (email: string, otp: string) =>
    request('auth', '/api/auth/verify-otp', { method: 'POST', body: JSON.stringify({ email, otp }) }),
  getMe: () => request('auth', '/api/auth/me'),
  updateProfile: (data: { name: string }) =>
    request('auth', '/api/auth/profile', { method: 'PUT', body: JSON.stringify(data) }),
  updateSettings: (data: object) =>
    request('auth', '/api/auth/settings', { method: 'PUT', body: JSON.stringify(data) }),
  changePassword: (data: { currentPassword: string; newPassword: string }) =>
    request('auth', '/api/auth/change-password', { method: 'PUT', body: JSON.stringify(data) }),
};

export const accountApi = {
  getAccounts: () => request('accounts', '/api/accounts'),
  addAccount: (data: object) =>
    request('accounts', '/api/accounts', { method: 'POST', body: JSON.stringify(data) }),
  syncAccount: (id: string) =>
    request('accounts', `/api/accounts/${id}/sync`, { method: 'POST' }),
  getSummary: () => request('accounts', '/api/accounts/summary'),
  getConsents: () => request('accounts', '/api/accounts/consents'),
  revokeConsent: (id: string) =>
    request('accounts', `/api/accounts/consents/${id}/revoke`, { method: 'PUT' }),
  seedConsents: () =>
    request('accounts', '/api/accounts/consents/seed', { method: 'POST' }),
};

export const transactionApi = {
  getTransactions: (params: Record<string, string>) => {
    const qs = new URLSearchParams(params).toString();
    return request('transactions', `/api/transactions?${qs}`);
  },
  getSummary: () => request('transactions', '/api/transactions/summary'),
  getMonthlyTrends: () => request('transactions', '/api/transactions/monthly-trends'),
  getCategoryBreakdown: () => request('transactions', '/api/transactions/category-breakdown'),
  getAnalytics: (year?: number, month?: number) =>
    request('transactions', `/api/transactions/analytics?year=${year || ''}&month=${month || ''}`),
  seed: () => request('transactions', '/api/transactions/seed', { method: 'POST' }),
};

export const portfolioApi = {
  getPortfolio: () => request('portfolio', '/api/portfolio'),
  getDebts: () => request('portfolio', '/api/portfolio/debts'),
  getSavingsGoals: () => request('portfolio', '/api/portfolio/goals'),
  getNetWorthHistory: () => request('portfolio', '/api/portfolio/net-worth'),
  updateAllocation: (id: string, data: object) =>
    request('portfolio', `/api/portfolio/allocations/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  seed: (role: string) =>
    request('portfolio', `/api/portfolio/seed?role=${role}`, { method: 'POST' }),
};

export const adminApi = {
  getStats: () => request('admin', '/api/admin/stats'),
  getUsers: (params?: Record<string, string>) => {
    const qs = params ? new URLSearchParams(params).toString() : '';
    return request('admin', `/api/admin/users?${qs}`);
  },
  updateUserStatus: (id: string, is_active: boolean) =>
    request('admin', `/api/admin/users/${id}/status`, { method: 'PUT', body: JSON.stringify({ is_active }) }),
  getLogs: () => request('admin', '/api/admin/logs'),
};

export const subscriptionApi = {
  getPlans: () => request('subscription', '/api/subscriptions/plans'),
  getMySubscription: () => request('subscription', '/api/subscriptions/me'),
  createCheckout: (data: { plan_id: string; billing_cycle: 'monthly' | 'yearly' }) =>
    request('subscription', '/api/subscriptions/checkout', { method: 'POST', body: JSON.stringify(data) }),
  verifyPayment: (data: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
    plan_id: string;
    billing_cycle: string;
  }) => request('subscription', '/api/subscriptions/verify', { method: 'POST', body: JSON.stringify(data) }),
  cancelSubscription: () =>
    request('subscription', '/api/subscriptions/cancel', { method: 'POST' }),
  resumeSubscription: () =>
    request('subscription', '/api/subscriptions/resume', { method: 'POST' }),
};
