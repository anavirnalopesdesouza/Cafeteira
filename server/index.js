import { openStore } from './store.js';
import { createApp } from './app.js';
import express from 'express';
import { existsSync } from 'node:fs';

const app=createApp(openStore(process.env.DATABASE_PATH));
if(existsSync('dist/index.html')) {
  app.use(express.static('dist'));
  app.get('/{*path}',(req,res)=>res.sendFile('index.html',{root:'dist'}));
}
app.listen(Number(process.env.PORT||3001),'127.0.0.1',()=>console.log('API de demonstração: http://127.0.0.1:3001'));
