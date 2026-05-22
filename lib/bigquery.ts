import { BigQuery } from "@google-cloud/bigquery";

// Credenciais via variáveis de ambiente individuais (evita dependência de arquivo .json em prod)
const bigquery = new BigQuery({
  projectId: process.env.BQ_PROJECT_ID,
  credentials: {
    client_email: process.env.GCP_CLIENT_EMAIL,
    private_key: process.env.GCP_PRIVATE_KEY?.replace(/\\n/g, "\n"),
  },
});

export default bigquery;
