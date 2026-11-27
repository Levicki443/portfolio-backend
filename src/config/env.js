"use strict";

require("dotenv").config();

const DEFAULT_PORT = 10000;

/**
 * Découpe et normalise la variable ALLOW_ORIGINS en liste d'origines valides.
 * @param {string|undefined} rawOrigins
 * @returns {string[]}
 */
function parseAllowedOrigins(rawOrigins) {
  if (!rawOrigins || typeof rawOrigins !== "string") {
    return [];
  }

  return rawOrigins
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean);
}

const nodeEnv = process.env.NODE_ENV || "development";
const isProduction = nodeEnv === "production";

const port = Number.parseInt(process.env.PORT || String(DEFAULT_PORT), 10);
if (Number.isNaN(port) || port <= 0) {
  throw new Error("Configuration invalide : PORT doit être un entier positif.");
}

const mongoUri = process.env.MONGO_URI || "";
if (isProduction && !mongoUri) {
  throw new Error("Configuration manquante : MONGO_URI est obligatoire en production.");
}

const allowOrigins = parseAllowedOrigins(process.env.ALLOW_ORIGINS);

const envConfig = Object.freeze({
  nodeEnv,
  isProduction,
  port,
  mongoUri,
  allowOrigins,
  jwt: Object.freeze({
    secret: process.env.JWT_SECRET || "",
    refreshSecret: process.env.JWT_REFRESH_SECRET || "",
    expiresIn: process.env.JWT_EXPIRES_IN || "15m",
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || "7d",
  }),
});

module.exports = envConfig;
