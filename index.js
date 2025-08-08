#!/usr/bin/env node
require('dotenv').config();
const axios = require("axios");
const readline = require("readline");

// Configuración
const config = {
  orgUrl: process.env.AZURE_ORG_URL,
  project: process.env.AZURE_PROJECT,
  pipelineId: process.env.AZURE_PIPELINE_ID,
  pat: process.env.AZURE_PAT,
  branches: process.env.AZURE_BRANCHES.split(',')
};

// Crear cliente HTTP con autenticación básica
const api = axios.create({
  baseURL: `${config.orgUrl}/${config.project}/_apis/pipelines/`,
  headers: {
    Authorization: `Basic ${Buffer.from(`:${config.pat}`).toString("base64")}`,
    "Content-Type": "application/json",
  },
});

// Función para ejecutar pipeline
async function runPipeline(branch) {
  try {
    const response = await api.post(
      `${config.pipelineId}/runs?api-version=6.0-preview.1`,
      {
        resources: {
          repositories: {
            self: {
              refName: `refs/heads/${branch}`,
            },
          },
        },
      }
    );

    return {
      success: true,
      id: response.data.id,
      status: response.data.state,
      url: response.data._links.web.href,
    };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data || error.message,
    };
  }
}

// Función principal
async function main() {
  console.log("🚀 Iniciando ejecución de pipelines...\n");

  for (const branch of config.branches) {
    console.log(`🔁 Procesando rama: ${branch}`);

    const result = await runPipeline(branch);

    if (result.success) {
      console.log("✅ Pipeline activado:");
      console.log(`   ID: ${result.id}`);
      console.log(`   Estado: ${result.status}`);
      console.log(`   URL: ${result.url}\n`);
    } else {
      console.error("❌ Error al activar pipeline:");
      console.error(JSON.stringify(result.error, null, 2) + "\n");
    }

    // Esperar 2 segundos entre ejecuciones
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }

  console.log("🎉 Proceso completado");
}

// Ejecutar script
main().catch((err) => console.error("Error fatal:", err));
