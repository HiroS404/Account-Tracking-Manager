import axios from 'axios';

// Create an instance of axios
const api = axios.create({
  baseURL: '/api', // This matches your Docker/Nginx setup
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add a request interceptor to attach the token automatically
api.interceptors.request.use(
  (config) => {
    const userString = localStorage.getItem('atm_user');
    if (userString) {
      try {
        const userData = JSON.parse(userString);
        if (userData.token) {
          config.headers.Authorization = `Bearer ${userData.token}`;
        }
      } catch (err) {
        console.error("Auth Interceptor Error:", err);
      }
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Add a response interceptor to handle 401s globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      console.warn("Unauthorized! Redirecting to login...");
      // Optional: localStorage.removeItem('atm_user');
      // window.location.href = '/login'; 
    }
    return Promise.reject(error);
  }
);

export default api; 