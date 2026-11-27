"use strict";

const mongoose = require("mongoose");

/**
 * Établit la connexion sécurisée vers MongoDB Atlas.
 * @param {string} mongoUri
 * @returns {Promise<void>}
 */
async function connectDatabase(mongoUri) {
  if (!mongoUri) {
    console.warn("Avertissement : MONGO_URI non défini, démarrage sans connexion MongoDB.");
    return;
  }

  mongoose.set("strictQuery", true);

  await mongoose.connect(mongoUri, {
    serverSelectionTimeoutMS: 10000,
    socketTimeoutMS: 45000,
  });

  console.info("Connexion MongoDB Atlas établie avec succès.");
}

/**
 * Ferme proprement la connexion MongoDB lors de l'arrêt du processus.
 * @returns {Promise<void>}
 */
async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
    console.info("Connexion MongoDB fermée proprement.");
  }
}

/**
 * Retourne l'état lisible de la connexion MongoDB.
 * @returns {string}
 */
function getDatabaseStatus() {
  const states = {
    0: "disconnected",
    1: "connected",
    2: "connecting",
    3: "disconnecting",
  };
  return states[mongoose.connection.readyState] || "unknown";
}

module.exports = {
  connectDatabase,
  disconnectDatabase,
  getDatabaseStatus,
};
