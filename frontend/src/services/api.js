import axios from 'axios';

// Create a configured axios instance
// Assumes Vite sets up proxy from /api to localhost:5000
const api = axios.create({
  baseURL: '/api', 
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor to attach the auth token to every request
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Interceptor to handle 401s (token expire/invalid) globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Clear invalid token & redirect to login (if needed)
      localStorage.removeItem('token');
      // window.location.href = '/login'; // Optional: handled gracefully via AuthContext
    }
    return Promise.reject(error);
  }
);

export default api;
