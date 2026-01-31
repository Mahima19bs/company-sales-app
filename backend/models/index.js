import express from 'express';
import dotenv from 'dotenv';
import connectdb from './config/db.js';
import { createClient } from 'redis';

export const redisClient=createClient({
    url:process.env.REDIS_URL,
})
redisClient.connect().then(()=>{
    console.log("connected to redis");
}).catch(console.error);
