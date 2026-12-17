import { MongoClient } from "mongodb";
import { env } from "./env.js";

const client = new MongoClient(env.mongodbUri, {
  serverSelectionTimeoutMS: 10000,
});

export const authMongoClient = client;
export const authDb = client.db(env.mongodbDbName);

export const connectAuthDatabase = async () => {
  await client.connect();
  return client;
};

export const disconnectAuthDatabase = async () => {
  await client.close();
};

export const isAuthDatabaseConnected = () => {
  const topology = client.topology;
  return typeof topology?.isConnected === "function" ? topology.isConnected() : false;
};
