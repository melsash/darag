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

# ====== 0) ПОЧИСТИТЬ ПАПКУ ЕСЛИ СТАРЫЕ ФАЙЛЫ ОСТАЛИСЬ ======
ssh "${DEST_USER}@${DEST_HOST}" "rm -rf '${DEST_DIR}'"

# ====== 1) КОПИРОВАНИЕ ПРОЕКТА НА СЕРВЕР (rsync) ======
ssh "${DEST_USER}@${DEST_HOST}" "mkdir -p '${DEST_DIR}'"

rsync -avz \
  --exclude=node_modules \
  --exclude=dist \
  --exclude=.idea \
  ./ "${DEST_USER}@${DEST_HOST}":"${DEST_DIR}/"

# ====== 3) ОСТАНОВИТЬ/УДАЛИТЬ СТАРЫЙ КОНТЕЙНЕР (если есть) ======
ssh "${DEST_USER}@${DEST_HOST}" "docker ps -aq -f name='^${CONTAINER_NAME}\$' | xargs -r docker rm -f"

# ====== 4) СБОРКА ОБРАЗА ======
ssh "${DEST_USER}@${DEST_HOST}" "DOCKER_BUILDKIT=1 docker build -t '${IMAGE_NAME}:${IMAGE_TAG}' '${DEST_DIR}'"

# ====== 5) ЗАПУСК КОНТЕЙНЕРА ======
ssh "${DEST_USER}@${DEST_HOST}" "docker run -d --name '${CONTAINER_NAME}' -p ${HOST_PORT}:${CONTAINER_PORT} '${IMAGE_NAME}:${IMAGE_TAG}'"

# ====== 6) УБОРКА: УДАЛИТЬ ВРЕМЕННУЮ ПАПКУ С КОДОМ ======
ssh "${DEST_USER}@${DEST_HOST}" "rm -rf '${DEST_DIR}'"

echo "✅ Готово: контейнер '${CONTAINER_NAME}' запущен на ${DEST_HOST}, образ '${IMAGE_NAME}:${IMAGE_TAG}' собран."
echo "🌐 Проверьте: http://${DEST_HOST}:${HOST_PORT}"
