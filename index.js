const { Telegraf } = require('telegraf');
const fs = require('fs');
require('dotenv').config();

const bot = new Telegraf(process.env.BOT_TOKEN);

// --- SOZLAMALAR ---
const ADMIN_ID = 6551681512; // O'zingizni ID-ingiz
const GROUP_ID = -1003979867019; // Siz bergan Guruh ID

const DATA_FILE = 'topics.json';
let topics = {};

// Mavzularni xotiradan yuklash
if (fs.existsSync(DATA_FILE)) {
    topics = JSON.parse(fs.readFileSync(DATA_FILE));
}

// Mavzularni saqlash funksiyasi
function saveTopics() {
    fs.writeFileSync(DATA_FILE, JSON.stringify(topics, null, 2));
}

bot.on('message', async (ctx) => {
    const userId = ctx.from.id;
    const userName = ctx.from.first_name || "Mijoz";

    // 1. FOYDALANUVCHIDAN BOTGA XABAR KELSA (DM)
    if (ctx.chat.type === 'private' && userId !== ADMIN_ID) {
        try {
            // Agar bu foydalanuvchi uchun xona (topic) bo'lmasa, ochamiz
            if (!topics[userId]) {
                const topic = await bot.telegram.createForumTopic(GROUP_ID, `${userName} [${userId}]`);
                topics[userId] = topic.message_thread_id;
                saveTopics();
            }

            const threadId = topics[userId];

            // Xabarni guruhdagi tegishli xonaga yuborish (Copy usulida)
            await bot.telegram.copyMessage(GROUP_ID, ctx.chat.id, ctx.message.message_id, {
                message_thread_id: threadId
            });

            await ctx.reply("Xabaringiz yetkazildi! ✅");

        } catch (e) {
            console.error("Xatolik:", e);
            // Agar topic o'chirib tashlangan bo'lsa, qayta ochishga urinish
            if (e.description && e.description.includes("message thread not found")) {
                delete topics[userId];
                await ctx.reply("Qayta urinib ko'ring (xona yangilanmoqda)...");
            }
        }
    }

    // 2. SIZDAN (ADMIN) GURUHDA JAVOB KELSA
    else if (ctx.chat.id == GROUP_ID && ctx.message.message_thread_id) {
        const threadId = ctx.message.message_thread_id;
        
        // Topic ID orqali foydalanuvchini topish
        const targetUserId = Object.keys(topics).find(key => topics[key] === threadId);

        if (targetUserId) {
            try {
                // Guruhdagi javobni foydalanuvchiga yuborish
                await bot.telegram.copyMessage(targetUserId, GROUP_ID, ctx.message.message_id);
            } catch (e) {
                console.log("Foydalanuvchiga yuborib bo'lmadi:", e);
            }
        }
    }
});

bot.launch();
console.log("🔥 REALNIY CHAT BOT ISHGA TUSHDI! ✅");

process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));

const http = require('http');
http.createServer((req, res) => {
    res.write("Bot ishlayapti!");
    res.end();
}).listen(process.env.PORT || 3000);