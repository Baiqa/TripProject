-- pgcrypto даёт gen_salt()/crypt(), используемые supabase/seed.sql для хеширования
-- паролей демо-пользователей. На локальном Supabase (Docker-образ) расширение
-- включено по умолчанию, на свежем удалённом проекте — нет.
create extension if not exists pgcrypto with schema extensions;
