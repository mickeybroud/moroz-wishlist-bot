// pm2-конфиг. Расширение .cjs нужно, потому что в package.json стоит "type": "module".
// Запуск: pm2 start ecosystem.config.cjs
// Все пути считаются от папки, где лежит этот файл, поэтому бот запускается
// из той копии проекта, в которой вы выполнили команду.
//
// Значения из .env сюда намеренно НЕ копируются: бот сам читает .env при каждом
// старте (см. index.js). Так после правки .env достаточно `pm2 restart`, а токен
// и пароль БД не оседают в настройках pm2.
const path = require('path');

const root = __dirname;

const env = {};
// Нестандартное расположение .env: ENV_PATH=/путь/.env pm2 start ecosystem.config.cjs
if (process.env.ENV_PATH) env.ENV_PATH = process.env.ENV_PATH;

module.exports = {
  apps: [{
    name: 'moroz-wishlist-bot',
    script: 'index.js',
    cwd: root,
    // Один экземпляр: с одним токеном polling может вести только один процесс.
    // fork вместо cluster, потому что кластер здесь ничего не даёт.
    exec_mode: 'fork',
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '200M',
    env,
    error_file: path.join(root, 'logs/pm2-error.log'),
    out_file: path.join(root, 'logs/pm2-out.log'),
    log_date_format: 'YYYY-MM-DD HH:mm:ss'
  }]
};
