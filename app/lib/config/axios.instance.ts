import axios from "axios";
import { getLocale } from "next-intl/server";


export const axiosInstance = axios.create({
    baseURL: process.env.NEXT_PUBLIC_API_URL,
    headers: { 'Content-Type': 'application/json' },
});


axiosInstance.interceptors.request.use(async (config) => {
    config.headers.set("Accept-Language", await getLocale());
    return config;
  });
  

export default axiosInstance;