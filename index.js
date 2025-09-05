import { Telegraf } from "telegraf";
import OpenAI from "openai";
import dotenv from "dotenv";

dotenv.config();

const bot = new Telegraf(process.env.BOT_TOKEN);
const openai = new OpenAI({ apiKey: process.env.OPENAI_KEY });

const GROUP_UA = process.env.GROUP_UA;
const GROUP_EN = process.env.GROUP_EN;

let pendingPosts = {};

bot.on("photo", async (ctx) => {
  const caption = ctx.message.caption || "";
  const fileId = ctx.message.photo.pop().file_id;

  const [ua, en] = await Promise.all([
    translateText(caption, "українську"),
    translateText(caption, "англійську"),
  ]);

  pendingPosts[ctx.from.id] = { fileId, ua, en };

  await ctx.reply(
    `Ось переклади:\n🇺🇦 ${ua}\n\n🇬🇧 ${en}`,
    {
      reply_markup: {
        inline_keyboard: [[{ text: "✅ Опублікувати", callback_data: "publish" }]],
      },
    }
  );
});

bot.action("publish", async (ctx) => {
  const post = pendingPosts[ctx.from.id];
  if (!post) return ctx.reply("Немає поста для публікації.");

  await ctx.telegram.sendPhoto(GROUP_UA, post.fileId, { caption: post.ua });
  await ctx.telegram.sendPhoto(GROUP_EN, post.fileId, { caption: post.en });

  delete pendingPosts[ctx.from.id];
  await ctx.reply("✅ Опубліковано у двох групах!");
});

async function translateText(text, lang) {
  const res = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      { role: "system", content: `Ти перекладач. Переклади текст на ${lang}` },
      { role: "user", content: text },
    ],
  });
  return res.choices[0].message.content.trim();
}

bot.launch();
console.log("🤖 Бот запущено!");