import TelegramBotAPI from 'node-telegram-bot-api';
import logger from '../utils/Logger.js';

class TelegramBot {
    constructor(token, options = {}) {
        // Polling запускаем вручную методом startPolling(), после того как
        // снят старый webhook и настроен обработчик обновлений.
        // По умолчанию ходим в Telegram только по IPv4: на многих серверах IPv6 не
        // настроен, и Node пытается подключиться по обоим протоколам и падает с
        // "EFATAL: AggregateError". TELEGRAM_IP_FAMILY=0 вернёт автовыбор, 6 включит IPv6.
        const family = Number.parseInt(process.env.TELEGRAM_IP_FAMILY ?? '4', 10);
        const ipFamily = [0, 4, 6].includes(family) ? family : 4;

        this.bot = new TelegramBotAPI(token, {
            polling: false,
            request: {
                agentOptions: { keepAlive: true, ...(ipFamily ? { family: ipFamily } : {}) }
            },
            ...options
        });

        this.lastPollingErrorAt = 0;
        this.suppressedPollingErrors = 0;
    }

    // Человекочитаемое описание сетевой ошибки: у AggregateError сообщение пустое,
    // настоящие причины лежат внутри (код, адрес, порт).
    describeError(error) {
        const cause = error?.cause ?? error;
        const parts = [error?.message || String(error)];
        const inner = cause?.errors ?? (cause?.code ? [cause] : []);
        for (const e of inner) {
            parts.push([e.code, e.syscall, e.address && `${e.address}:${e.port}`].filter(Boolean).join(' '));
        }
        return parts.filter(Boolean).join(' | ');
    }

    /**
     * Запуск long polling.
     * @param {(update: object) => void} onUpdate - обработчик каждого обновления целиком
     */
    async startPolling(onUpdate) {
        // Все обновления (сообщения, нажатия кнопок, my_chat_member)
        // отдаём одному обработчику, как раньше отдавал webhook.
        this.bot.processUpdate = (update) => {
            Promise.resolve(onUpdate(update)).catch((error) => {
                logger.error('Error processing update:', error);
            });
        };

        this.bot.on('polling_error', (error) => {
            if (error?.code === 'ETELEGRAM' && /409/.test(error.message)) {
                logger.error(
                    'Polling conflict (409): с этим токеном уже работает другой экземпляр бота ' +
                    'или установлен webhook. Остановите другой процесс.'
                );
            } else {
                // Не чаще раза в 30 секунд, иначе при обрыве связи лог забивается за минуты
                const now = Date.now();
                if (now - this.lastPollingErrorAt < 30000) {
                    this.suppressedPollingErrors++;
                    return;
                }
                const repeats = this.suppressedPollingErrors
                    ? ` (ещё ${this.suppressedPollingErrors} таких же ошибок за последние секунды)`
                    : '';
                this.lastPollingErrorAt = now;
                this.suppressedPollingErrors = 0;
                logger.error(`Polling error: ${this.describeError(error)}${repeats}`);
            }
        });

        await this.bot.startPolling({
            polling: {
                interval: 300,
                params: {
                    timeout: 30,
                    allowed_updates: ['message', 'callback_query', 'my_chat_member']
                }
            }
        });
    }

    async stopPolling() {
        try {
            await this.bot.stopPolling();
        } catch (error) {
            logger.error('Failed to stop polling:', error);
        }
    }

    async deleteWebhook() {
        try {
            return await this.bot.deleteWebHook();
        } catch (error) {
            logger.error('Failed to delete webhook:', error);
            return false;
        }
    }

    async sendMessage(chatId, text, options = {}) {
        try {
            const defaultOptions = {
                parse_mode: 'HTML',
                ...options
            };

            await this.bot.sendMessage(chatId, text, defaultOptions);
            return true;
        } catch (error) {
            logger.error('Failed to send message:', error);
            return false;
        }
    }

    async sendLongMessage(chatId, text, options = {}) {
        const maxLength = 4096;

        if (text.length <= maxLength) {
            return this.sendMessage(chatId, text, options);
        }

        const chunks = [];
        for (let i = 0; i < text.length; i += maxLength) {
            chunks.push(text.slice(i, i + maxLength));
        }

        for (let i = 0; i < chunks.length; i++) {
            const chunkOptions = i === chunks.length - 1 ? options : {};
            await this.sendMessage(chatId, chunks[i], chunkOptions);
            
            if (i < chunks.length - 1) {
                await new Promise(resolve => setTimeout(resolve, 100));
            }
        }

        return true;
    }

    async sendPhoto(chatId, photo, options = {}) {
        try {
            await this.bot.sendPhoto(chatId, photo, options);
            return true;
        } catch (error) {
            logger.error('Failed to send photo:', error);
            return false;
        }
    }

    async sendAudio(chatId, audio, options = {}) {
        try {
            await this.bot.sendAudio(chatId, audio, options);
            return true;
        } catch (error) {
            logger.error('Failed to send audio:', error);
            return false;
        }
    }

    async sendVideo(chatId, video, options = {}) {
        try {
            await this.bot.sendVideo(chatId, video, options);
            return true;
        } catch (error) {
            logger.error('Failed to send video:', error);
            return false;
        }
    }

    async sendDocument(chatId, document, options = {}) {
        try {
            await this.bot.sendDocument(chatId, document, options);
            return true;
        } catch (error) {
            logger.error('Failed to send document:', error);
            return false;
        }
    }

    async sendVoice(chatId, voice, options = {}) {
        try {
            await this.bot.sendVoice(chatId, voice, options);
            return true;
        } catch (error) {
            logger.error('Failed to send voice:', error);
            return false;
        }
    }

    async sendSticker(chatId, sticker, options = {}) {
        try {
            await this.bot.sendSticker(chatId, sticker, options);
            return true;
        } catch (error) {
            logger.error('Failed to send sticker:', error);
            return false;
        }
    }

    async sendAnimation(chatId, animation, options = {}) {
        try {
            await this.bot.sendAnimation(chatId, animation, options);
            return true;
        } catch (error) {
            logger.error('Failed to send animation:', error);
            return false;
        }
    }

    async sendMediaGroup(chatId, media, options = {}) {
        try {
            await this.bot.sendMediaGroup(chatId, media, options);
            return true;
        } catch (error) {
            logger.error('Failed to send media group:', error);
            return false;
        }
    }

    async deleteMessage(chatId, messageId) {
        try {
            await this.bot.deleteMessage(chatId, messageId);
            return true;
        } catch (error) {
            logger.error('Failed to delete message:', error);
            return false;
        }
    }

    async answerCallbackQuery(callbackQueryId, options = {}) {
        try {
            await this.bot.answerCallbackQuery(callbackQueryId, options);
            return true;
        } catch (error) {
            logger.error('Failed to answer callback query:', error);
            return false;
        }
    }


    async leaveChat(chatId) {
        try {
            await this.bot.leaveChat(chatId);
            return true;
        } catch (error) {
            logger.error('Failed to leave chat:', error);
            return false;
        }
    }
}

export default TelegramBot;