-- Cria a tabela principal de features para ML.
-- Execute uma vez no BigQuery Studio para popular com todos os dados históricos.
-- Após criar, configure a query diária (daily_append.sql) como Scheduled Query.

CREATE OR REPLACE TABLE `itc-mavellium-ga4.mavellium_ml.sessions_daily`
PARTITION BY date
OPTIONS (require_partition_filter = false)
AS

WITH base AS (
  SELECT
    PARSE_DATE('%Y%m%d', event_date)                                                        AS date,
    user_pseudo_id,
    event_name,
    IFNULL(traffic_source.source, '(direct)')                                               AS source,
    IFNULL(traffic_source.medium, '(none)')                                                 AS medium,
    (SELECT value.int_value    FROM UNNEST(event_params) WHERE key = 'ga_session_number')   AS session_number,
    (SELECT value.int_value    FROM UNNEST(event_params) WHERE key = 'session_engaged')     AS session_engaged,
    (SELECT value.int_value    FROM UNNEST(event_params) WHERE key = 'engagement_time_msec') AS engagement_msec
  FROM `itc-mavellium-ga4.analytics_511614754.events_*`
),

sessions AS (
  SELECT
    date,
    user_pseudo_id,
    CONCAT(source, ' / ', medium) AS source_medium,
    session_number,
    MAX(session_engaged)          AS is_engaged
  FROM base
  WHERE event_name = 'session_start'
  GROUP BY date, user_pseudo_id, source_medium, session_number
),

daily AS (
  SELECT
    date,
    COUNT(*)                                                                          AS sessions,
    COUNT(DISTINCT user_pseudo_id)                                                    AS users,
    COUNTIF(session_number = 1)                                                       AS new_users,
    COUNTIF(is_engaged = 1)                                                           AS engaged_sessions,
    COUNTIF(source_medium LIKE '%google%' AND source_medium LIKE '%organic%')         AS organic_sessions,
    COUNTIF(source_medium LIKE '%cpc%' OR source_medium LIKE '%paid%')               AS paid_sessions,
    COUNTIF(source_medium LIKE '%(direct)%')                                          AS direct_sessions,
    COUNTIF(source_medium LIKE '%social%'
         OR source_medium LIKE '%instagram%'
         OR source_medium LIKE '%facebook%')                                          AS social_sessions,
    COUNTIF(source_medium LIKE '%referral%')                                          AS referral_sessions
  FROM sessions
  GROUP BY date
),

pageviews AS (
  SELECT
    date,
    COUNT(*) AS pageviews
  FROM base
  WHERE event_name = 'page_view'
  GROUP BY date
),

conversions AS (
  SELECT
    date,
    COUNT(*)                                               AS total_conversions,
    COUNTIF(event_name = 'generate_lead')                  AS conv_generate_lead,
    COUNTIF(event_name = 'whatsapp_click')                 AS conv_whatsapp_click,
    COUNTIF(event_name = 'purchase')                       AS conv_purchase,
    COUNTIF(event_name = 'contact')                        AS conv_contact,
    COUNTIF(event_name = 'sign_up')                        AS conv_sign_up
  FROM base
  WHERE event_name IN ('generate_lead','whatsapp_click','purchase','contact','sign_up')
  GROUP BY date
)

SELECT
  -- Dimensão temporal (features para sazonalidade)
  d.date,
  EXTRACT(DAYOFWEEK FROM d.date)                                        AS day_of_week,   -- 1=Dom, 7=Sáb
  EXTRACT(WEEK     FROM d.date)                                         AS week_of_year,
  EXTRACT(MONTH    FROM d.date)                                         AS month,
  EXTRACT(YEAR     FROM d.date)                                         AS year,
  IF(EXTRACT(DAYOFWEEK FROM d.date) IN (1, 7), 1, 0)                   AS is_weekend,

  -- Volume de tráfego
  d.sessions,
  d.users,
  d.new_users,
  d.sessions - d.new_users                                              AS returning_users,
  d.engaged_sessions,
  ROUND(d.engaged_sessions / NULLIF(d.sessions, 0), 4)                 AS engagement_rate,

  -- Canais de aquisição
  d.organic_sessions,
  d.paid_sessions,
  d.direct_sessions,
  d.social_sessions,
  d.referral_sessions,

  -- Engajamento
  IFNULL(p.pageviews, 0)                                                AS pageviews,
  ROUND(IFNULL(p.pageviews, 0) / NULLIF(d.sessions, 0), 2)             AS pages_per_session,

  -- Conversões (possíveis variáveis alvo ou features)
  IFNULL(c.total_conversions,    0)                                     AS total_conversions,
  IFNULL(c.conv_generate_lead,   0)                                     AS conv_generate_lead,
  IFNULL(c.conv_whatsapp_click,  0)                                     AS conv_whatsapp_click,
  IFNULL(c.conv_purchase,        0)                                     AS conv_purchase,
  IFNULL(c.conv_contact,         0)                                     AS conv_contact,
  IFNULL(c.conv_sign_up,         0)                                     AS conv_sign_up,
  ROUND(IFNULL(c.total_conversions, 0) / NULLIF(d.sessions, 0), 4)     AS conversion_rate

FROM daily d
LEFT JOIN pageviews   p USING (date)
LEFT JOIN conversions c USING (date);
