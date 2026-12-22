#!/usr/bin/env bash
# Полный дамп базы бота перед любыми изменениями данных.
# Использование: ./scripts/backup-db.sh
# Берёт настройки БД из .env (или из файла в переменной ENV_PATH).
# Результат: backups/moroz-YYYY-MM-DD-HHMMSS.sql (папка закрыта в .gitignore).
set -euo pipefail

cd "$(dirname "$0")/.."

ENV_FILE="${ENV_PATH:-.env}"
if [[ ! -f "$ENV_FILE" ]]; then
  echo "Не найден файл $ENV_FILE. Задайте путь: ENV_PATH=/путь/к/.env $0" >&2
  exit 1
fi

# Читаем значение из .env построчно (без source, чтобы спецсимволы в пароле не ломали скрипт)
get() {
  local v
  # tr -d '\r' нужен для .env с windows-окончаниями строк (CRLF)
  v="$(grep -E "^$1=" "$ENV_FILE" | head -n1 | cut -d= -f2- | tr -d '\r' || true)"
  v="${v%\"}"; v="${v#\"}"; v="${v%\'}"; v="${v#\'}"
  printf '%s' "$v"
}

DB_HOST="$(get DB_HOST)"; DB_HOST="${DB_HOST:-localhost}"
DB_PORT="$(get DB_PORT)"; DB_PORT="${DB_PORT:-3306}"
DB_NAME="$(get DB_NAME)"
DB_USER="$(get DB_USER)"
DB_PASSWORD="$(get DB_PASSWORD)"

if [[ -z "$DB_NAME" || -z "$DB_USER" ]]; then
  echo "В $ENV_FILE не заданы DB_NAME или DB_USER" >&2
  exit 1
fi

umask 077
mkdir -p backups
OUT="backups/moroz-$(date +%F-%H%M%S).sql"

# Пароль передаём через переменную окружения, а не аргументом командной строки
MYSQL_PWD="$DB_PASSWORD" mysqldump \
  -h "$DB_HOST" -P "$DB_PORT" -u "$DB_USER" \
  --single-transaction --routines --triggers \
  --default-character-set=utf8mb4 \
  "$DB_NAME" > "$OUT"

echo "Готово: $OUT ($(du -h "$OUT" | cut -f1))"
echo "Дамп содержит личные данные сотрудников. Не коммитьте его и не отправляйте в чаты."
