'use strict';
require('dotenv').config();
const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { SNSClient, PublishCommand } = require('@aws-sdk/client-sns');
const app = express();
const PORT = Number(process.env.PORT || 3000);
const REGION = process.env.AWS_REGION || 'ap-south-1';
const TOPIC_ARN = process.env.SNS_TOPIC_ARN || '';
const ROOT = __dirname, PUBLIC = path.join(ROOT,'public'), DATA = path.join(ROOT,'data');
const MOVIES_FILE = path.join(DATA,'movies.json'), BOOKINGS_FILE = path.join(DATA,'bookings.json');
fs.mkdirSync(DATA,{recursive:true});
const sns = new SNSClient({region:REGION, maxAttempts:1});
function readJson(file,fallback){try{return JSON.parse(fs.readFileSync(file,'utf8'));}catch{return fallback;}}
function writeJson(file,value){fs.mkdirSync(path.dirname(file),{recursive:true});const tmp=file+'.tmp';fs.writeFileSync(tmp,JSON.stringify(value,null,2),{encoding:'utf8',mode:0o664});try{fs.renameSync(tmp,file);}catch(error){fs.unlinkSync(file);fs.renameSync(tmp,file);}}
const seed=readJson(path.join(DATA,'seed-movies.json'),[]);
function getMovies(){const saved=readJson(MOVIES_FILE,[]);const map=new Map(seed.map(m=>[m.id,m]));if(Array.isArray(saved))for(const m of saved){if(m&&m.id){const base=map.get(m.id);map.set(m.id,base?{...m,posterKey:base.posterKey,posterUrl:base.posterUrl}:m);}}const list=[...map.values()];writeJson(MOVIES_FILE,list);return list;}
let movies=getMovies(); if(!fs.existsSync(BOOKINGS_FILE))writeJson(BOOKINGS_FILE,[]);
app.disable('x-powered-by'); app.use(express.json({limit:'1mb'})); app.use(express.urlencoded({extended:false,limit:'1mb'}));
app.use((_req,res,next)=>{res.setHeader('Cache-Control','no-store, no-cache, must-revalidate');next();});
app.get('/api/health',(_req,res)=>{let writable=true;try{fs.accessSync(DATA,fs.constants.W_OK);}catch{writable=false;}res.json({status:'ok',movies:getMovies().length,bookings:readJson(BOOKINGS_FILE,[]).length,dataFolderWritable:writable,snsConfigured:!!TOPIC_ARN});});
app.get('/api/movies',(_req,res)=>res.json(getMovies()));
function validate(body){const movieId=String(body.movieId||'').trim(),customerName=String(body.customerName||'').trim(),email=String(body.email||'').trim().toLowerCase(),phone=String(body.phone||'').trim(),quantity=Number(body.quantity||1);const validPhone=/^[0-9+() -]{8,16}$/.test(phone)&&/\d/.test(phone);if(!movieId||customerName.length<2||customerName.length>80||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||!validPhone||!Number.isInteger(quantity)||quantity<1||quantity>6)throw new Error('Please enter a movie, valid full name, email, mobile number and 1–6 tickets.');const movie=getMovies().find(m=>m.id===movieId);if(!movie)throw new Error('Selected movie not found. Refresh the page and select again.');const unitPrice=Number(movie.price);if(!Number.isFinite(unitPrice)||unitPrice<0)throw new Error('Selected movie has an invalid price. Please refresh and try again.');return {bookingId:'MT-'+crypto.randomBytes(4).toString('hex').toUpperCase(),movieId,movieTitle:movie.title,customerName,email,phone,quantity,unitPrice,total:unitPrice*quantity,showTime:movie.showTime,bookedAt:new Date().toISOString()};}
async function publishSNS(b){if(!TOPIC_ARN)return {sent:false,message:'SNS is not configured. Set SNS_TOPIC_ARN in .env.'};try{await sns.send(new PublishCommand({TopicArn:TOPIC_ARN,Subject:'MovieTime booking confirmation',Message:`Booking confirmed\nBooking ID: ${b.bookingId}\nName: ${b.customerName}\nEmail: ${b.email}\nMobile: ${b.phone}\nMovie: ${b.movieTitle}\nTickets: ${b.quantity}\nTotal: Rs. ${b.total}\nShow: ${b.showTime}`}));console.log(`SNS notification published for ${b.bookingId}`);return {sent:true,message:'SNS notification published. Subscribers receive it after subscription confirmation.'};}catch(e){console.error('SNS publish error:',e.name,e.message);return {sent:false,message:`Booking saved, but SNS publish failed: ${e.message}`};}}
function saveBooking(b){const saved=readJson(BOOKINGS_FILE,[]);const list=Array.isArray(saved)?saved:[];list.unshift(b);writeJson(BOOKINGS_FILE,list);return b;}
app.post('/api/bookings',async(req,res)=>{try{const b=saveBooking(validate(req.body||{}));const snsResult=await publishSNS(b);res.status(201).json({success:true,message:'Booking confirmed successfully.',booking:b,notification:snsResult.message,snsSent:snsResult.sent});}catch(e){console.error('Booking API error:',e);res.status(400).json({success:false,error:e.message||'Booking could not be saved. Check EC2 data folder permissions.'});}});
function esc(v){return String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
app.post('/book',async(req,res)=>{try{const b=saveBooking(validate(req.body||{}));const n=await publishSNS(b);res.status(201).send(`<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>Booking Confirmed</title><style>body{font-family:Arial;background:#080d1d;color:white;padding:24px}.card{max-width:560px;margin:8vh auto;background:#151c3d;border:1px solid #7544dc;border-radius:18px;padding:24px}b{color:#ffbd18}a{color:#ffbd18}</style></head><body><main class="card"><h1>🎉 Booking Confirmed!</h1><p>Booking ID: <b>${b.bookingId}</b></p><p>Name: ${esc(b.customerName)}</p><p>Movie: <b>${esc(b.movieTitle)}</b></p><p>Tickets: ${b.quantity}</p><p>Total: <b>₹${b.total}</b></p><p>Your booking has been saved on the EC2 server.</p><p style="color:${n.sent?'#9af0c5':'#ffd166'}">${esc(n.message)}</p><p><a href="/">Book another movie</a></p></main></body></html>`);}catch(e){console.error('HTML booking error:',e);res.status(400).send(`<h2>Booking not completed</h2><p>${esc(e.message)}</p><p><a href="/">Back to MovieTime</a></p>`);}});
app.use(express.static(PUBLIC,{etag:false,maxAge:0,index:'home.html'}));
app.use((err,_req,res,_next)=>{console.error(err);res.status(400).json({success:false,error:'Invalid request.'});});
app.listen(PORT,'0.0.0.0',()=>console.log(`MovieTime running on port ${PORT}; ${movies.length} movies loaded; poster folder: ${path.join(PUBLIC,'posters')}`));
