import {createContext,useContext,useEffect,useState} from 'react';import api from '../api';
const AuthContext=createContext(null);export const useAuth=()=>useContext(AuthContext);
export function AuthProvider({children}){const [user,setUser]=useState(()=>{try{return JSON.parse(localStorage.getItem('cs_user'))}catch{return null}});const [pending,setPending]=useState(null);
const finish=(data)=>{localStorage.setItem('cs_token',data.token);if(data.adminToken)localStorage.setItem('cs_admin_token',data.adminToken);localStorage.setItem('cs_user',JSON.stringify(data.user));setUser(data.user);setPending(null);};
const login=async(email,password)=>{const {data}=await api.post('/auth/login',{email,password});if(data.requires2FA){setPending({email:data.email});return {requires2FA:true};}finish(data);return data;};
const verify=async(otp)=>{const {data}=await api.post('/auth/verify-2fa',{email:pending.email,otp});finish(data);return data;};
const signup=async(payload)=>api.post('/auth/signup',payload);const verifySignup=async(email,otp)=>{const {data}=await api.post('/auth/verify-signup',{email,otp});finish(data);return data;};
const logout=async()=>{try{await api.post('/auth/logout')}catch{}localStorage.removeItem('cs_token');localStorage.removeItem('cs_admin_token');localStorage.removeItem('cs_user');setUser(null);};
return <AuthContext.Provider value={{user,pending,login,verify,signup,verifySignup,logout}}>{children}</AuthContext.Provider>;}
