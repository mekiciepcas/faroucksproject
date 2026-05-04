CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS unaccent;

-- CI and `pnpm test:integration` use DATABASE_URL ending in /alumni_test (first-time Docker volumes only)
CREATE DATABASE alumni_test OWNER alumni ENCODING 'UTF8' TEMPLATE template0;
