import axios from 'axios';

// In production (Firebase Hosting), use the Render backend URL from env
// In development, use the Vite proxy (empty string = relative URL)
const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

const api = axios.create({
  baseURL: API_BASE,
  timeout: 120000 // 2 min timeout for OCR + AI processing
});

export default api;
