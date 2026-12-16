import api from './api';

export const authApi = {
  signup: (body) => api.post('/auth/signup', body).then((r) => r.data),
  verifyEmail: (body) => api.post('/auth/verify-email', body).then((r) => r.data),
  resendVerification: (email) => api.post('/auth/resend-verification', { email }).then((r) => r.data),
  login: (body) => api.post('/auth/login', body).then((r) => r.data),
  loginMfa: (body) => api.post('/auth/login/mfa', body).then((r) => r.data),
  resendMfa: (mfaToken) => api.post('/auth/login/mfa/resend', { mfaToken }).then((r) => r.data),
  google: (body) => api.post('/auth/google', body).then((r) => r.data),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }).then((r) => r.data),
  resetPassword: (body) => api.post('/auth/reset-password', body).then((r) => r.data),
  me: () => api.get('/auth/me').then((r) => r.data),
};

export const profileApi = {
  get: () => api.get('/profile').then((r) => r.data),
  update: (body) => api.put('/profile', body).then((r) => r.data),
  changePassword: (body) => api.put('/profile/password', body).then((r) => r.data),
  mfaSendCode: () => api.post('/profile/mfa/send-code').then((r) => r.data),
  mfaEnable: (code) => api.post('/profile/mfa/enable', { code }).then((r) => r.data),
  mfaDisable: (code) => api.post('/profile/mfa/disable', { code }).then((r) => r.data),
};

export const vehicleApi = {
  list: () => api.get('/vehicles').then((r) => r.data),
  create: (body) => api.post('/vehicles', body).then((r) => r.data),
  update: (id, body) => api.put(`/vehicles/${id}`, body).then((r) => r.data),
  remove: (id) => api.delete(`/vehicles/${id}`),
};

export const adminApi = {
  users: () => api.get('/admin/users').then((r) => r.data),
  setEnabled: (id, value) => api.patch(`/admin/users/${id}/enabled`, null, { params: { value } }).then((r) => r.data),
};

/** Arrays → comma separated, empty values dropped (backend binds "CCS2,TYPE2" to a list). */
function toQuery(params) {
  const out = {};
  Object.entries(params).forEach(([k, v]) => {
    if (v === null || v === undefined || v === '' || v === false) return;
    if (Array.isArray(v)) {
      if (v.length) out[k] = v.join(',');
    } else {
      out[k] = v;
    }
  });
  return out;
}

export const stationApi = {
  search: (params, signal) => api.get('/stations', { params: toQuery(params), signal }).then((r) => r.data),
  get: (id, lat, lng, vehicleId) => api.get(`/stations/${id}`, { params: toQuery({ lat, lng, vehicleId }) }).then((r) => r.data),
  filters: () => api.get('/stations/filters').then((r) => r.data),
};

/** Module 3 — Compatibility Engine (drivers only). */
export const compatibilityApi = {
  vehicle: (vehicleId) => api.get(`/compatibility/vehicles/${vehicleId}`).then((r) => r.data),
  preBookingCheck: (body) => api.post('/compatibility/pre-booking-check', body).then((r) => r.data),
};

/** Module 4 — Cost Calculator (drivers only). */
export const costApi = {
  estimate: (body, signal) => api.post('/cost/estimate', body, { signal }).then((r) => r.data),
};

/** Module 5 — Booking and Queue. */
export const availabilityApi = {
  station: (stationId) => api.get(`/availability/stations/${stationId}`).then((r) => r.data),
};

export const bookingApi = {
  slots: (params, signal) => api.get('/bookings/slots', { params: toQuery(params), signal }).then((r) => r.data),
  create: (body) => api.post('/bookings', body).then((r) => r.data),
  list: () => api.get('/bookings').then((r) => r.data),
  get: (id) => api.get(`/bookings/${id}`).then((r) => r.data),
  cancel: (id, reason) => api.post(`/bookings/${id}/cancel`, { reason }).then((r) => r.data),
  reschedule: (id, body) => api.put(`/bookings/${id}/reschedule`, body).then((r) => r.data),
  checkIn: (id) => api.post(`/bookings/${id}/check-in`).then((r) => r.data),
  finish: (id) => api.post(`/bookings/${id}/finish`).then((r) => r.data),
};

export const queueApi = {
  join: (body) => api.post('/queue', body).then((r) => r.data),
  mine: () => api.get('/queue/me').then((r) => r.data.entry),
  leave: (id) => api.delete(`/queue/${id}`),
};

export const notificationApi = {
  list: () => api.get('/notifications').then((r) => r.data),
  readAll: () => api.post('/notifications/read-all'),
};

/** Module 6 — Charger Marketplace (station owners). */
export const hostApi = {
  profile: () => api.get('/host/profile').then((r) => r.data),
  saveProfile: (body) => api.put('/host/profile', body).then((r) => r.data),
  listings: () => api.get('/host/listings').then((r) => r.data),
  listing: (id) => api.get(`/host/listings/${id}`).then((r) => r.data),
  create: (body) => api.post('/host/listings', body).then((r) => r.data),
  update: (id, body) => api.put(`/host/listings/${id}`, body).then((r) => r.data),
  setListed: (id, listed) => api.patch(`/host/listings/${id}/listed`, { listed }).then((r) => r.data),
  remove: (id) => api.delete(`/host/listings/${id}`),
  calendar: (id, month) => api.get(`/host/listings/${id}/calendar`, { params: { month } }).then((r) => r.data),
  setHours: (id, windows) => api.put(`/host/listings/${id}/hours`, { windows }).then((r) => r.data),
  block: (id, date, reason) => api.post(`/host/listings/${id}/blocked`, { date, reason }).then((r) => r.data),
  unblock: (id, date) => api.delete(`/host/listings/${id}/blocked/${date}`).then((r) => r.data),
  reviews: () => api.get('/host/reviews').then((r) => r.data),
  reply: (id, reply) => api.post(`/host/reviews/${id}/reply`, { reply }).then((r) => r.data),
};

/** Module 6 — Rating System + admin verification. */
export const reviewApi = {
  forStation: (stationId) => api.get(`/stations/${stationId}/reviews`).then((r) => r.data),
  create: (bookingId, body) => api.post(`/bookings/${bookingId}/review`, body).then((r) => r.data),
};

export const adminHostApi = {
  list: (status) => api.get('/admin/hosts', { params: status ? { status } : {} }).then((r) => r.data),
  verify: (id) => api.post(`/admin/hosts/${id}/verify`).then((r) => r.data),
  reject: (id, note) => api.post(`/admin/hosts/${id}/reject`, { note }).then((r) => r.data),
};
