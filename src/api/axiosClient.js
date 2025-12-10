// src/api/axiosClient.js
import axios from "axios";

const axiosClient = axios.create({
  baseURL: "http://localhost:8000/api",
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
  // timeout: 10000, // opcional
});

// Agregar token automáticamente y mostrar en consola para debug
axiosClient.interceptors.request.use((config) => {
  const token = localStorage.getItem("token"); // asegurarse que guardas 'token'
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  // debug rápido
  // console.log("[AXIOS REQUEST]", config.method, config.url, config.headers);
  return config;
}, (error) => {
  return Promise.reject(error);
});

// Interceptor de respuesta para detectar errores globales
axiosClient.interceptors.response.use(
  (res) => res,
  (error) => {
    // log para debugging
    console.error("[AXIOS ERROR]", error?.response?.status, error?.response?.data);
    return Promise.reject(error);
  }
);

export default axiosClient;
