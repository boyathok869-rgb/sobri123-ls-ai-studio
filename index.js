import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const port = process.env.API_PORT || 8787;
const server = http.createServer(async (req,res)=>{
  res.setHeader('Content-Type','application/json; charset=utf-8');
  res.setHeader('Access-Control-Allow-Origin','http://localhost:5173');
  res.setHeader('Access-Control-Allow-Headers','Content-Type');
  res.setHeader('Access-Control-Allow-Methods','POST, OPTIONS');
  if(req.method==='OPTIONS'){res.writeHead(204);return res.end();}
  if(req.method==='GET' && req.url==='/api/health'){res.writeHead(200);return res.end(JSON.stringify({name:'LS AI STUDIO',status:'Server berjalan'}));}
  if(req.method==='POST' && req.url==='/api/generate'){
    let raw='';req.on('data',chunk=>raw+=chunk);req.on('end',()=>{
      try{
        const body=JSON.parse(raw||'{}');
        if(!['image','video'].includes(body.type)||!body.prompt?.trim()){res.writeHead(400);return res.end(JSON.stringify({message:'Jenis karya atau prompt tidak valid.'}));}
        const configured=body.type==='image'?process.env.IMAGE_PROVIDER_URL:process.env.VIDEO_PROVIDER_URL;
        if(!configured){res.writeHead(503);return res.end(JSON.stringify({message:`Generator ${body.type==='image'?'gambar':'video'} belum aktif. Tambahkan URL penyedia AI dan API key di file .env server terlebih dahulu. Aplikasi dan tampilan sudah siap, tetapi layanan AI sungguhan belum terhubung.`}));}
        res.writeHead(501);res.end(JSON.stringify({message:'Endpoint penyedia AI sudah diisi, tetapi adaptor khusus penyedia perlu disesuaikan sebelum dipanggil.'}));
      }catch{res.writeHead(400);res.end(JSON.stringify({message:'Format permintaan tidak valid.'}));}
    });return;
  }
  res.writeHead(404);res.end(JSON.stringify({message:'Endpoint tidak ditemukan.'}));
});
server.listen(port,'0.0.0.0',()=>console.log(`LS AI STUDIO API listening on ${port}`));
