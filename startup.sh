#!/usr/bin/env bash
set -euo pipefail

# Пути, которые нужно подготовить
STATIC_DIR="/var/www/auto_artel/static"
MEDIA_DIR="/var/www/auto_artel/media"
LOG_DIR="/var/log/auto_artel_backend"

# UID/GID пользователя django (как в Dockerfile)
UID=1000
GID=1000

echo "=== Prepare work directories auto_artel ==="

# Функция для создания директории и выставления прав
prepare_dir() {
  local dir="$1"
  echo "Prepare directory $dir"
  if [[ ! -d "$dir" ]]; then
    echo "Make directory: $dir"
    mkdir -p "$dir"
  else
    echo "Directory already exists: $dir"
  fi

  # Меняем владельца только если он отличается (чтобы не делать лишний chown каждый раз)
  current_owner=$(stat -c '%u:%g' "$dir")
  if [[ "$current_owner" != "${UID}:${GID}" ]]; then
    echo "Change owner to ${UID}:${GID}: $dir"
    chown "${UID}:${GID}" "$dir"
  else
    echo "Owner is correct already: $dir (${current_owner})"
  fi
}

# Создаём родительские директории, если их нет
mkdir -p "/var/www/auto_artel"
mkdir -p "/var/log"

# Обрабатываем нужные папки
prepare_dir "$STATIC_DIR"
prepare_dir "$MEDIA_DIR"
prepare_dir "$LOG_DIR"

echo "=== Work directories are prepared ==="

echo "Starting up docker-compose..."
docker-compose -f /root/auto_artel_env/docker-compose.main.yml --env-file=/etc/auto_artel/.env up -d

echo "Done!"
