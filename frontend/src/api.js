import axios from 'axios';
const api=axios.create({baseURL:import.meta.env.VITE_API_URL||'/api'});
api.interceptors.request.use(config=>{const token=localStorage.getItem('cs_token');if(token)config.headers.Authorization=`Bearer ${token}`;const admin=localStorage.getItem('cs_admin_token');if(admin)config.headers['x-admin-token']=admin;return config;});
export default api;
