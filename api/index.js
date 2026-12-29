import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import {createClient} from '@supabase/supabase-js';
const app=express();app.set('trust proxy',1);
app.use(helmet({crossOriginResourcePolicy:{policy:'cross-origin'},contentSecurityPolicy:false}));
app.use(cors({origin:true,credentials:false,methods:['GET','POST','PATCH','OPTIONS'],allowedHeaders:['Content-Type','Authorization','apikey']}));
app.use(express.json({limit:'2mb'}));app.use('/api',rateLimit({windowMs:60_000,limit:90,standardHeaders:true,legacyHeaders:false}));
const url=()=>process.env.SUPABASE_URL||process.env.VITE_SUPABASE_URL;
const anon=()=>process.env.SUPABASE_ANON_KEY||process.env.VITE_SUPABASE_ANON_KEY;
const service=()=>process.env.SUPABASE_SERVICE_ROLE_KEY;
const bearer=req=>(req.headers.authorization||'').replace(/^Bearer\\s+/i,'');
async function masterContext(req,res){
 const token=bearer(req);if(!token){res.status(401).json({ok:false,error:'Authentication required'});return null;}
 if(!url()||!anon()||!service()){res.status(503).json({ok:false,error:'Secure admin API is not configured. Add SUPABASE_SERVICE_ROLE_KEY in Vercel.'});return null;}
 const userClient=createClient(url(),anon(),{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:{user},error:userError}=await userClient.auth.getUser(token);
 if(userError||!user){res.status(401).json({ok:false,error:'Session expired. Please sign in again.'});return null;}
 const admin=createClient(url(),service(),{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:profile}=await admin.from('profiles').select('id,role,disabled').eq('id',user.id).maybeSingle();
 if(!profile||profile.role!=='master'||profile.disabled){res.status(403).json({ok:false,error:'Master administrator access required.'});return null;}
 return {admin,user};
}
app.get('/api/health',(_req,res)=>res.status(200).json({ok:true,service:'unboxed-branding-api',timestamp:new Date().toISOString()}));
app.get('/api/session-check',async(req,res)=>{const token=bearer(req);if(!token)return res.status(401).json({ok:false,error:'Authentication required'});if(!url()||!anon())return res.status(503).json({ok:false,error:'Supabase server configuration missing'});try{const r=await fetch(url()+'/auth/v1/user',{headers:{apikey:anon(),Authorization:'Bearer '+token}});const data=await r.json();return res.status(r.status).json(r.ok?{ok:true,user:{id:data.id,email:data.email}}:{ok:false,error:data.message||'Invalid session'});}catch{return res.status(502).json({ok:false,error:'Identity provider unavailable'});}});
app.post('/api/admin/invite',async(req,res)=>{const ctx=await masterContext(req,res);if(!ctx)return;const {email,name,role,client_id=null,vendor_id=null}=req.body||{};const roles=['coord','exec','accounts','designer','client','vendor'];if(!email||!/^\\S+@\\S+\\.\\S+$/.test(email)||!name?.trim()||!roles.includes(role))return res.status(400).json({ok:false,error:'Provide a valid email, full name and supported role.'});if(role==='client'&&!client_id)return res.status(400).json({ok:false,error:'Select a client record for this account.'});if(role==='vendor'&&!vendor_id)return res.status(400).json({ok:false,error:'Select a vendor record for this account.'});if(client_id){const {data}=await ctx.admin.from('clients').select('id').eq('id',client_id).maybeSingle();if(!data)return res.status(400).json({ok:false,error:'Selected client was not found.'});}if(vendor_id){const {data}=await ctx.admin.from('vendors').select('id').eq('id',vendor_id).maybeSingle();if(!data)return res.status(400).json({ok:false,error:'Selected vendor was not found.'});}const {data,error}=await ctx.admin.auth.admin.inviteUserByEmail(email.trim(),{data:{name:name.trim(),role}});if(error)return res.status(400).json({ok:false,error:error.message});const {error:profileError}=await ctx.admin.from('profiles').insert({id:data.user.id,name:name.trim(),email:email.trim().toLowerCase(),role,client_id:role==='client'?client_id:null,vendor_id:role==='vendor'?vendor_id:null,disabled:false});if(profileError){await ctx.admin.auth.admin.deleteUser(data.user.id);return res.status(500).json({ok:false,error:'Invite could not be completed: '+profileError.message});}return res.status(201).json({ok:true,message:'Invitation sent.',user:{id:data.user.id,email:email.trim(),role}});});
app.patch('/api/admin/profile',async(req,res)=>{const ctx=await masterContext(req,res);if(!ctx)return;const {id,role,disabled}=req.body||{};const roles=['master','coord','exec','accounts','designer','client','vendor'];if(!id||(role!==undefined&&!roles.includes(role))||(disabled!==undefined&&typeof disabled!=='boolean')||(role===undefined&&disabled===undefined))return res.status(400).json({ok:false,error:'A member ID and valid update are required.'});if(id===ctx.user.id&&(disabled===true||(role&&role!=='master')))return res.status(400).json({ok:false,error:'You cannot disable or demote your own master account.'});const patch={};if(role)patch.role=role;if(typeof disabled==='boolean')patch.disabled=disabled;const {data,error}=await ctx.admin.from('profiles').update(patch).eq('id',id).select('id,name,email,role,disabled').maybeSingle();if(error)return res.status(400).json({ok:false,error:error.message});if(!data)return res.status(404).json({ok:false,error:'Member not found.'});return res.json({ok:true,profile:data});});
app.use('/api',(req,res)=>res.status(404).json({ok:false,error:'API route not found'}));export default app;