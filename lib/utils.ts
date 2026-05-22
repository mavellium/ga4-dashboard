// Contratos de dados definidos no SDD Fase 3
export type AcquisitionRow = {
  source_medium: string;
  sessions: number;
  new_users: number;
};

export type EngagementRow = {
  date: string;
  pageviews: number;
  unique_visitors: number;
};

export type ConversionRow = {
  event_name: string;
  total_conversions: number;
};

/**
 * Converte respostas brutas do BigQuery (BigQueryDate, BigQueryTimestamp, BigInt, etc.)
 * em objetos JSON serializáveis para passagem segura Server → Client.
 */
export function serializeRows<T>(rows: Record<string, unknown>[]): T[] {
  return JSON.parse(JSON.stringify(rows)) as T[];
}

export function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
  });
}

export function formatNumber(n: number): string {
  return n.toLocaleString("pt-BR");
}

export type ChannelConversionRow = {
  source_medium: string;
  sessions: number;
  conversions: number;
  conversion_rate: number;
};

export type TopPageRow = {
  page_path: string;
  pageviews: number;
  unique_visitors: number;
};

export type FunnelRow = {
  stage: string;
  count: number;
};

// Editar conforme os eventos marcados como conversão no painel GA4 da propriedade.
export const CONVERSION_EVENTS = [
  "generate_lead",
  "whatsapp_click",
  "purchase",
  "contact",
  "sign_up",
] as const;
