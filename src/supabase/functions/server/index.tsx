import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import * as kv from "./kv_store.tsx";
import authRoutes from './auth-routes.tsx';
import quizRoutes from './quiz-routes.tsx';
import gameRoutes from './game-routes.tsx';
import websocketRoutes from './websocket-routes.tsx';
import analyticsRoutes from './analytics-routes.tsx';
import notificationsRoutes from './notifications-routes.tsx';

const app = new Hono();

// Enable logger
app.use('*', logger(console.log));

// Enable CORS for all routes and methods
app.use(
  "/*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  }),
);

// Health check endpoint
app.get("/make-server-cada28c1/health", (c) => {
  return c.json({ status: "ok" });
});

// Main API endpoint
app.get('/make-server-cada28c1/', (c) => {
  return c.json({ message: 'DaraGame API Server Running!' });
});

// Mount route groups
app.route('/make-server-cada28c1/auth', authRoutes);
app.route('/make-server-cada28c1/quiz', quizRoutes);
app.route('/make-server-cada28c1/game', gameRoutes);
app.route('/make-server-cada28c1/ws', websocketRoutes);
app.route('/make-server-cada28c1/analytics', analyticsRoutes);
app.route('/make-server-cada28c1/notifications', notificationsRoutes);

Deno.serve(app.fetch);