#!/usr/bin/env bash
# =====================================================================
#  Резервное копирование PostgreSQL
#  Запуск: ./scripts/backup.sh
#  Рекомендуется в cron: 0 2 * * * /path/to/omni/scripts/backup.sh
# =====================================================================
set -euo pipefail

# Каталог для бэкапов
BACKUP_DIR="${BACKUP_DIR:-./backups}"
mkdir -p "$BACKUP_DIR"

# Параметры из .env.production
if [ -f .env.production ]; then
  export $(grep -v '^#' .env.production | xargs)
fi

POSTGRES_USER="${POSTGRES_USER:-omni}"
POSTGRES_DB="${POSTGRES_DB:-omnichannel}"
RETENTION_DAYS="${RETENTION_DAYS:-30}"

TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_FILE="$BACKUP_DIR/omnichannel_${TIMESTAMP}.sql.gz"

echo "📦 Создание резервной копии БД '$POSTGRES_DB'..."

# Дамп через docker exec (контейнер prod-postgres)
docker exec prod-postgres pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" \
  --no-owner --clean --if-exists --quote-all-identifiers \
  | gzip > "$BACKUP_FILE"

SIZE=$(du -h "$BACKUP_FILE" | cut -f1)
echo "✅ Создан бэкап: $BACKUP_FILE ($SIZE)"

# Удаление старых бэкапов (старше RETENTION_DAYS дней)
echo "🧹 Удаление бэкапов старше $RETENTION_DAYS дней..."
find "$BACKUP_DIR" -name "omnichannel_*.sql.gz" -type f -mtime +$RETENTION_DAYS -delete
echo "✅ Готово."

# Тест восстановления (раскомментируйте для проверки)
# gunzip -c "$BACKUP_FILE" | docker exec -i prod-postgres psql -U "$POSTGRES_USER" -d "${POSTGRES_DB}_restore_test"
