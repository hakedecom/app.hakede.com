DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'hakede_app') THEN
    CREATE ROLE hakede_app LOGIN PASSWORD 'hakede_local_dev';
  END IF;
END
$$;

SELECT 'CREATE DATABASE hakede OWNER hakede_app'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'hakede') \gexec

GRANT ALL PRIVILEGES ON DATABASE hakede TO hakede_app;
