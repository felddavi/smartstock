import axios, { type AxiosInstance } from 'axios';

export const API_BASE_URL = '';

const api: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
});

export default api;
