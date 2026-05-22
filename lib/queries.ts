import { unstable_cache } from "next/cache";
import bigquery from "./bigquery";
import { serializeRows, CONVERSION_EVENTS } from "./utils";
import type { AcquisitionRow, EngagementRow, ConversionRow, ChannelConversionRow, TopPageRow, FunnelRow } from "./utils";

const DATASET = process.env.BQ_DATASET_ID ?? "";
const PROJECT = process.env.BQ_PROJECT_ID ?? "";
const REVALIDATE_24H = 86400;

const TABLE = process.env.USE_PUBLIC_DATASET === "true"
  ? "`bigquery-public-data.ga4_obfuscated_sample_ecommerce.events_*`"
  : `\`${PROJECT}.${DATASET}.events_*\``;

// startDays: quantos dias atrás começa o período  (ex: 30 = últimos 30 dias)
// endDays:   quantos dias atrás termina o período (ex: 0 = hoje, 31 = período anterior de 30d)
const dr = (startDays: number, endDays = 0) =>
  `_TABLE_SUFFIX BETWEEN FORMAT_DATE('%Y%m%d', DATE_SUB(CURRENT_DATE(), INTERVAL ${startDays} DAY))
                     AND FORMAT_DATE('%Y%m%d', DATE_SUB(CURRENT_DATE(), INTERVAL ${endDays} DAY))`;

export const getAcquisitionData = unstable_cache(
  async (startDays: number, endDays = 0): Promise<AcquisitionRow[]> => {
    const query = `
      WITH flat_sessions AS (
        SELECT
          IFNULL(traffic_source.source, '(direct)')  AS source,
          IFNULL(traffic_source.medium, '(none)')    AS medium,
          user_pseudo_id,
          (SELECT value.int_value FROM UNNEST(event_params) WHERE key = 'ga_session_number') AS session_number
        FROM ${TABLE}
        WHERE event_name = 'session_start'
          AND ${dr(startDays, endDays)}
      )
      SELECT
        CONCAT(source, ' / ', medium) AS source_medium,
        COUNT(*)                       AS sessions,
        COUNTIF(session_number = 1)    AS new_users
      FROM flat_sessions
      GROUP BY source_medium
      ORDER BY sessions DESC
      LIMIT 20
    `;
    const [rows] = await bigquery.query({ query });
    return serializeRows<AcquisitionRow>(rows);
  },
  ["acquisition-data"],
  { revalidate: REVALIDATE_24H }
);

export const getEngagementData = unstable_cache(
  async (startDays: number, endDays = 0): Promise<EngagementRow[]> => {
    const query = `
      WITH flat_events AS (
        SELECT
          event_date,
          user_pseudo_id,
          (SELECT value.string_value FROM UNNEST(event_params) WHERE key = 'page_location') AS page_url
        FROM ${TABLE}
        WHERE event_name = 'page_view'
          AND ${dr(startDays, endDays)}
      )
      SELECT
        FORMAT_DATE('%Y-%m-%d', PARSE_DATE('%Y%m%d', event_date)) AS date,
        COUNT(*)                       AS pageviews,
        COUNT(DISTINCT user_pseudo_id) AS unique_visitors
      FROM flat_events
      GROUP BY date
      ORDER BY date ASC
    `;
    const [rows] = await bigquery.query({ query });
    return serializeRows<EngagementRow>(rows);
  },
  ["engagement-data"],
  { revalidate: REVALIDATE_24H }
);

export const getConversionData = unstable_cache(
  async (startDays: number, endDays = 0): Promise<ConversionRow[]> => {
    const eventList = CONVERSION_EVENTS.map((e) => `'${e}'`).join(", ");
    const query = `
      WITH conversion_events AS (
        SELECT
          event_name,
          (SELECT value.double_value FROM UNNEST(event_params) WHERE key = 'value') AS event_value
        FROM ${TABLE}
        WHERE event_name IN (${eventList})
          AND ${dr(startDays, endDays)}
      )
      SELECT
        event_name,
        COUNT(*) AS total_conversions
      FROM conversion_events
      GROUP BY event_name
      ORDER BY total_conversions DESC
    `;
    const [rows] = await bigquery.query({ query });
    return serializeRows<ConversionRow>(rows);
  },
  ["conversion-data"],
  { revalidate: REVALIDATE_24H }
);

export const getChannelConversionData = unstable_cache(
  async (startDays: number, endDays = 0): Promise<ChannelConversionRow[]> => {
    const eventList = CONVERSION_EVENTS.map((e) => `'${e}'`).join(", ");
    const query = `
      WITH sessions AS (
        SELECT
          CONCAT(IFNULL(traffic_source.source, '(direct)'), ' / ', IFNULL(traffic_source.medium, '(none)')) AS source_medium,
          COUNT(*) AS sessions
        FROM ${TABLE}
        WHERE event_name = 'session_start'
          AND ${dr(startDays, endDays)}
        GROUP BY source_medium
      ),
      conversions AS (
        SELECT
          CONCAT(IFNULL(traffic_source.source, '(direct)'), ' / ', IFNULL(traffic_source.medium, '(none)')) AS source_medium,
          COUNT(*) AS conversions
        FROM ${TABLE}
        WHERE event_name IN (${eventList})
          AND ${dr(startDays, endDays)}
        GROUP BY source_medium
      )
      SELECT
        s.source_medium,
        s.sessions,
        IFNULL(c.conversions, 0)                              AS conversions,
        ROUND(IFNULL(c.conversions, 0) / s.sessions * 100, 1) AS conversion_rate
      FROM sessions s
      LEFT JOIN conversions c USING(source_medium)
      ORDER BY s.sessions DESC
      LIMIT 10
    `;
    const [rows] = await bigquery.query({ query });
    return serializeRows<ChannelConversionRow>(rows);
  },
  ["channel-conversion-data"],
  { revalidate: REVALIDATE_24H }
);

export const getTopPagesData = unstable_cache(
  async (startDays: number, endDays = 0): Promise<TopPageRow[]> => {
    const query = `
      WITH flat_events AS (
        SELECT
          user_pseudo_id,
          REGEXP_REPLACE(
            (SELECT value.string_value FROM UNNEST(event_params) WHERE key = 'page_location'),
            r'https?://[^/]+', ''
          ) AS page_path
        FROM ${TABLE}
        WHERE event_name = 'page_view'
          AND ${dr(startDays, endDays)}
      )
      SELECT
        IFNULL(page_path, '/') AS page_path,
        COUNT(*)                       AS pageviews,
        COUNT(DISTINCT user_pseudo_id) AS unique_visitors
      FROM flat_events
      GROUP BY page_path
      ORDER BY pageviews DESC
      LIMIT 10
    `;
    const [rows] = await bigquery.query({ query });
    return serializeRows<TopPageRow>(rows);
  },
  ["top-pages-data"],
  { revalidate: REVALIDATE_24H }
);

export const getFunnelData = unstable_cache(
  async (startDays: number, endDays = 0): Promise<FunnelRow[]> => {
    const eventList = CONVERSION_EVENTS.map((e) => `'${e}'`).join(", ");
    const query = `
      WITH all_events AS (
        SELECT
          user_pseudo_id,
          event_name,
          (SELECT value.int_value FROM UNNEST(event_params) WHERE key = 'session_engaged') AS session_engaged
        FROM ${TABLE}
        WHERE ${dr(startDays, endDays)}
      )
      SELECT 'Visitantes'  AS stage, COUNT(DISTINCT user_pseudo_id) AS count FROM all_events
      UNION ALL
      SELECT 'Engajados'   AS stage, COUNT(DISTINCT CASE WHEN session_engaged = 1 THEN user_pseudo_id END) AS count FROM all_events
      UNION ALL
      SELECT 'Convertidos' AS stage, COUNT(DISTINCT CASE WHEN event_name IN (${eventList}) THEN user_pseudo_id END) AS count FROM all_events
    `;
    const [rows] = await bigquery.query({ query });
    return serializeRows<FunnelRow>(rows);
  },
  ["funnel-data"],
  { revalidate: REVALIDATE_24H }
);
