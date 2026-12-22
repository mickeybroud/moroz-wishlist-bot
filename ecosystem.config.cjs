// pm2-конфиг. Расширение .cjs нужно, потому что в package.json стоит "type": "module".
// Запуск: pm2 start ecosystem.config.cjs
// Все пути считаются от папки, где лежит этот файл, поэтому бот запускается
// из той копии проекта, в которой вы выполнили команду.
const path = require('path');

const root = __dirname;

// ENV_PATH можно переопределить снаружи, по умолчанию берём .env рядом с конфигом
const envPath = process.env.ENV_PATH || path.join(root, '.env');
require('dotenv').config({ path: envPath });

module.exports = {
  apps: [{
    name: 'moroz-wishlist-bot',
    script: 'index.js',
    cwd: root,
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '200M',
    env: {
      ...process.env,
      ENV_PATH: envPath
    },
    error_file: path.join(root, 'logs/pm2-error.log'),
    out_file: path.join(root, 'logs/pm2-out.log'),
    log_date_format: 'YYYY-MM-DD HH:mm:ss'
  }]
};
