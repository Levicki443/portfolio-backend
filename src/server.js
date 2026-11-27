"use strict";

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");

const env = require("./config/env");
const {
  connectDatabase,
  disconnectDatabase,
  getDatabaseStatus,
} = require("./config/database");

const JSON_BODY_LIMIT = "10kb";
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 100;

const app = express();

// Indispensable derrière le reverse proxy de Render pour les IP et le rate-limiting
app.set("trust proxy", 1);

// Sécurité des en-têtes HTTP
app.use(helmet());

// Configuration CORS stricte basée sur la variable ALLOW_ORIGINS
const corsOptions = {
  origin(origin, callback) {
    // Autoriser les requêtes sans en-tête Origin (Health Check Render, outils serveur)
    if (!origin) {
      return callback(null, true);
    }

    const normalizedOrigin = origin.replace(/\/+$/, "");
    if (env.allowOrigins.includes(normalizedOrigin)) {
      return callback(null, true);
    }

    return callback(new Error("Origine non autorisée par la politique CORS."));
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
};

app.use(cors(corsOptions));

// Limitation du trafic pour prévenir les abus et attaques par déni de service
const apiLimiter = rateLimit({
  windowMs: RATE_LIMIT_WINDOW_MS,
  max: RATE_LIMIT_MAX_REQUESTS,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    status: "error",
    message: "Trop de requêtes effectuées, veuillez réessayer ultérieurement.",
  },
});

app.use(apiLimiter);

// Limitation stricte de la taille des payloads JSON
app.use(express.json({ limit: JSON_BODY_LIMIT }));
app.use(express.urlencoded({ extended: false, limit: JSON_BODY_LIMIT }));

// Route de santé utilisée par Render (Health Check)
app.get("/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    environment: env.nodeEnv,
    database: getDatabaseStatus(),
    timestamp: new Date().toISOString(),
  });
});

// Route racine d'information
app.get("/", (req, res) => {
  res.status(200).json({
    service: "Portfolio API - OUATTARA ALI",
    status: "running",
  });
});

// Gestionnaire 404 pour les routes inexistantes
app.use((req, res) => {
  res.status(404).json({
    status: "error",
    message: "Ressource introuvable.",
  });
});

// Gestionnaire d'erreurs global (aucune stack trace exposée en production)
app.use((err, req, res, _next) => {
  const isCorsError = err.message && err.message.includes("CORS");
  const statusCode = isCorsError ? 403 : err.statusCode || 500;

  if (!env.isProduction) {
    console.error(err);
  }

  res.status(statusCode).json({
    status: "error",
    message:
      statusCode === 500 && env.isProduction
        ? "Une erreur interne est survenue."
        : err.message || "Erreur serveur.",
  });
});

let server;

async function startServer() {
  try {
    await connectDatabase(env.mongoUri);
    server = app.listen(env.port, () => {
      console.info(
        `Serveur backend démarré sur le port ${env.port} (${env.nodeEnv}).`
      );
    });
  } catch (error) {
    console.error("Échec critique au démarrage du serveur :", error.message);
    process.exit(1);
  }
}

async function shutdown(signal) {
  console.info(`Signal ${signal} reçu, arrêt gracieux en cours...`);
  if (server) {
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  } else {
    await disconnectDatabase();
    process.exit(0);
  }
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

startServer();
