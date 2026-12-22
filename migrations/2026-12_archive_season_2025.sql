-- =============================================================================
-- Подготовка к новому сезону: архив прошлогодних данных и очистка рабочих таблиц
-- =============================================================================
--
-- ПЕРЕД ЗАПУСКОМ:
--   1. Остановите бота:           pm2 stop moroz-wishlist-bot
--   2. Сделайте полный дамп:      ./scripts/backup-db.sh
--   3. Выполните этот файл:       mysql -u USER -p DB_NAME < migrations/2026-12_archive_season_2025.sql
--   4. Запустите бота:            pm2 start ecosystem.config.cjs
--
-- ЧТО ДЕЛАЕТ СКРИПТ:
--   * копирует users, wishes и command_logs в таблицы users_2025, wishes_2025,
--     command_logs_2025 (архив, бот к ним не обращается и их не удаляет);
--   * очищает рабочие желания, логи команд и очередь рассылок;
--   * удаляет всех пользователей, кроме администраторов
--     (заблокированные пользователи тоже удаляются, потому что при /ban
--     права администратора снимаются);
--   * НЕ трогает bot_chats (подключённые группы) и администраторов.
--
-- ЗАЩИТА ОТ ПОВТОРНОГО ЗАПУСКА:
--   CREATE TABLE ниже намеренно без IF NOT EXISTS. Если архивные таблицы уже
--   есть, скрипт остановится с ошибкой ДО удаления данных. Так повторный запуск
--   не затрёт архив.
--
-- Внимание: wishes связана с users через FOREIGN KEY ... ON DELETE CASCADE,
-- поэтому порядок важен: сначала архив, потом очистка.
-- =============================================================================

-- ---------- 1. Архив ----------

CREATE TABLE `users_2025`        LIKE `users`;
CREATE TABLE `wishes_2025`       LIKE `wishes`;
CREATE TABLE `command_logs_2025` LIKE `command_logs`;

INSERT INTO `users_2025`        SELECT * FROM `users`;
INSERT INTO `wishes_2025`       SELECT * FROM `wishes`;
INSERT INTO `command_logs_2025` SELECT * FROM `command_logs`;

-- Проверка: число строк в архиве должно совпадать с рабочими таблицами.
-- Если цифры разные, НЕ продолжайте (останавливайтесь и сверяйте вручную).
SELECT 'users'        AS tbl, (SELECT COUNT(*) FROM users)        AS work, (SELECT COUNT(*) FROM users_2025)        AS archive
UNION ALL
SELECT 'wishes',               (SELECT COUNT(*) FROM wishes),             (SELECT COUNT(*) FROM wishes_2025)
UNION ALL
SELECT 'command_logs',         (SELECT COUNT(*) FROM command_logs),       (SELECT COUNT(*) FROM command_logs_2025);

-- ---------- 2. Очистка рабочих таблиц ----------

START TRANSACTION;

DELETE FROM `wishes`;
DELETE FROM `pending_broadcasts`;
DELETE FROM `command_logs`;

-- Остаются только администраторы. Желания удалённых пользователей уже стёрты выше.
DELETE FROM `users` WHERE `is_admin` = 0;

COMMIT;

-- Нумерация id с единицы для таблиц, которые очищены полностью
ALTER TABLE `wishes`             AUTO_INCREMENT = 1;
ALTER TABLE `command_logs`       AUTO_INCREMENT = 1;
ALTER TABLE `pending_broadcasts` AUTO_INCREMENT = 1;

-- ---------- 3. Итог ----------
-- Ожидается: users = число администраторов, wishes = 0, command_logs = 0,
-- bot_chats без изменений.

SELECT 'users (остались админы)' AS tbl, COUNT(*) AS cnt FROM `users`
UNION ALL SELECT 'wishes',             COUNT(*) FROM `wishes`
UNION ALL SELECT 'command_logs',       COUNT(*) FROM `command_logs`
UNION ALL SELECT 'bot_chats (не тронуты)', COUNT(*) FROM `bot_chats`
UNION ALL SELECT 'users_2025 (архив)',  COUNT(*) FROM `users_2025`
UNION ALL SELECT 'wishes_2025 (архив)', COUNT(*) FROM `wishes_2025`;
