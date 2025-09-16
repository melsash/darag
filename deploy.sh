#!/bin/bash
set -euo pipefail

# ====== ПАРАМЕТРЫ ======
DEST_USER="ubuntu"
DEST_HOST="82.115.48.240"
DEST_DIR="/home/ubuntu/DaraGame-2"

IMAGE_NAME="daragame-quiz"
IMAGE_TAG="latest"
CONTAINER_NAME="daragame-quiz-container"
HOST_PORT="3000"
CONTAINER_PORT="3000"

# ====== 1) КОПИРОВАНИЕ ПРОЕКТА НА СЕРВЕР (rsync) ======
ssh "${DEST_USER}@${DEST_HOST}" "mkdir -p '${DEST_DIR}'"

rsync -avz \
  --exclude=node_modules \
  --exclude=dist \
  --exclude=.idea \
  ./ "${DEST_USER}@${DEST_HOST}":"${DEST_DIR}/"

# ====== 2) СБОРКА И ЗАПУСК НА СЕРВЕРЕ ======
ssh "${DEST_USER}@${DEST_HOST}" bash -lc "
  set -euo pipefail

  # Останавливаем и удаляем старый контейнер, если есть
  if [ \$(docker ps -aq -f name='^${CONTAINER_NAME}\$' | wc -l) -gt 0 ]; then
    docker rm -f '${CONTAINER_NAME}' >/dev/null 2>&1 || true
  fi

  # Сборка образа latest из загруженной папки
  DOCKER_BUILDKIT=1 docker build -t '${IMAGE_NAME}:${IMAGE_TAG}' '${DEST_DIR}'

  # Запуск контейнера
  docker run -d \
    --name '${CONTAINER_NAME}' \
    -p ${HOST_PORT}:${CONTAINER_PORT} \
    '${IMAGE_NAME}:${IMAGE_TAG}'

  # ====== 3) УДАЛЕНИЕ ЗАГРУЖЕННОЙ ПАПКИ ======
  rm -rf '${DEST_DIR}'
"

echo "✅ Готово: контейнер '${CONTAINER_NAME}' запущен на ${DEST_HOST}, образ '${IMAGE_NAME}:${IMAGE_TAG}' собран."
echo "🌐 Проверьте: http://${DEST_HOST}:${HOST_PORT}"
