const express = require('express');
const app = express();
const TelegramBot = require('node-telegram-bot-api');
const axios = require('axios');

// Токен Telegram бота
const token = '8886330751:AAFn9EKDaRhyp7--0C0EUHB_WlibbeJPBW0';

// API ключ OpenWeather
const weatherKey = 'ed351174e8a71b7c386668248aebde94';

// История запросов
const history = {};

// Создание бота
const bot = new TelegramBot(token, { polling: true });

const PORT = process.env.PORT || 3000;

app.get('/', (req, res) => {
    res.send('Bot is running');
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});

console.log('Бот запущен!');

// ---------------- START ----------------

bot.onText(/\/start/, (msg) => {

    bot.sendMessage(
        msg.chat.id,
        'Привет! Я Weather Bot 🌤\nВыберите действие:',
        {
            reply_markup: {
                keyboard: [
                    ['/weather Berlin'],
                    ['/weather London'],
                    ['/forecast Berlin'],
                    ['/time Tokyo'],
                    ['/help']
                ],
                resize_keyboard: true
            }
        }
    );
});

// ---------------- HELP ----------------

bot.onText(/\/help/, (msg) => {

    bot.sendMessage(
        msg.chat.id,
        `📌 Команды бота:

/weather Город — текущая погода
/forecast Город — прогноз на 5 дней
/time Город — время в городе
/history — история запросов
/about — информация о боте
/help — помощь`
    );
});

// ---------------- ABOUT ----------------

bot.onText(/\/about/, (msg) => {

    bot.sendMessage(
        msg.chat.id,
        '🌤 Weather Bot\nКурсовой проект на JavaScript'
    );
});

// ---------------- HISTORY ----------------

bot.onText(/\/history/, (msg) => {

    const userHistory = history[msg.chat.id] || [];

    if (userHistory.length === 0) {

        bot.sendMessage(
            msg.chat.id,
            'История запросов пустая'
        );

        return;
    }

    bot.sendMessage(
        msg.chat.id,
        '📜 История запросов:\n\n' +
        userHistory.join('\n')
    );
});

// ---------------- WEATHER ----------------

bot.onText(/\/weather (.+)/, async (msg, match) => {

    const city = match[1];

    // Сохранение истории
    if (!history[msg.chat.id]) {
        history[msg.chat.id] = [];
    }

    history[msg.chat.id].push(city);

    try {

        const url =
            `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${weatherKey}&units=metric&lang=ru`;

        const response = await axios.get(url);

        const weatherMain =
            response.data.weather[0].main;

        const description =
            response.data.weather[0].description;

        const temp = response.data.main.temp;

        let emoji = '🌍';

        if (weatherMain === 'Clear') {
            emoji = '☀️';
        }
        else if (weatherMain === 'Clouds') {
            emoji = '☁️';
        }
        else if (
            weatherMain === 'Rain' ||
            weatherMain === 'Drizzle'
        ) {
            emoji = '🌧';
        }
        else if (weatherMain === 'Snow') {
            emoji = '❄️';
        }
        else if (weatherMain === 'Thunderstorm') {
            emoji = '⛈';
        }

        bot.sendMessage(
            msg.chat.id,
            `${emoji} Погода в ${city}

🌡 Температура: ${temp}°C
☁️ Описание: ${description}`
        );

    } catch (error) {

        console.log(error.response?.data || error.message);

        bot.sendMessage(
            msg.chat.id,
            '❌ Ошибка. Проверь название города.'
        );
    }
});

// ---------------- FORECAST ----------------

bot.onText(/\/forecast (.+)/, async (msg, match) => {

    const city = match[1];

    try {

        const url =
            `https://api.openweathermap.org/data/2.5/forecast?q=${city}&appid=${weatherKey}&units=metric&lang=ru`;

        const response = await axios.get(url);

        let text = `📅 Прогноз для ${city}\n\n`;

        for (let i = 0; i < 5; i++) {

            const item = response.data.list[i * 8];

            text +=
                `📌 ${item.dt_txt}\n` +
                `🌡 ${item.main.temp}°C\n` +
                `☁️ ${item.weather[0].description}\n\n`;
        }

        bot.sendMessage(msg.chat.id, text);

    } catch (error) {

        console.log(error.response?.data || error.message);

        bot.sendMessage(
            msg.chat.id,
            '❌ Ошибка прогноза.'
        );
    }
});

// ---------------- TIME ----------------

bot.onText(/\/time (.+)/, async (msg, match) => {

    const city = match[1];

    try {

        const url =
            `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${weatherKey}`;

        const response = await axios.get(url);

        const timezone = response.data.timezone;

        const localTime =
            new Date(Date.now() + timezone * 1000);

        const time =
            localTime.toUTCString().split(' ')[4];

        bot.sendMessage(
            msg.chat.id,
            `🕒 Время в городе ${city}

⏰ ${time}`
        );

    } catch (error) {

        console.log(error.response?.data || error.message);

        bot.sendMessage(
            msg.chat.id,
            '❌ Город не найден.'
        );
    }
});