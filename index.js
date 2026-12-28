const { default: makeWASocket, useMultiFileAuthState, downloadMediaMessage, DisconnectReason } = require("@whiskeysockets/baileys");
const P = require("pino");
const sharp = require("sharp");
const axios = require("axios");

const OWNER = "923118250135"; // apna number, 0 ke baghair
const FOOT = "\n\n> Powered by Qazi Tayyib";
let autoReact = false, autoReply = false;
let mathAns = {};

const pick = a => a[Math.floor(Math.random() * a.length)];
const jokes = ["Teacher: Homework kyun nahi kiya? Student: Sir, light chali gayi thi. Teacher: To mombatti jala lete. Student: Sir, maachis mandir mein thi. Teacher: To le aate. Student: Sir, nahaya nahi tha. Teacher: Kyun? Student: Sir, pani nahi tha, motor light se chalti hai! 😂","Doctor: Tumhein araam ki sakht zaroorat hai. Mareez: To phir bill bhi araam se dunga. 😂"];
const shayari = ["Dil ki baat labon par la kar ab tak hum dukh sehte hain, hum ne suna tha is basti mein dil wale bhi rehte hain 💔","Mohabbat mein nahi hai farq jeene aur marne ka, usi ko dekh kar jeete hain jis kaafir pe dam nikle ❤️"];
const duas = ["Ya Allah, humein duniya aur aakhirat ki bhalai ata farma. Ameen 🤲","Ya Allah, hamare dilon ko apne zikr se sukoon ata farma. Ameen 🤲","Ya Allah, humein sehat, rizq-e-halal aur iman ki daulat ata farma. Ameen 🤲"];

async function start() {
  const { state, saveCreds } = await useMultiFileAuthState("session");
  const sock = makeWASocket({ auth: state, logger: P({ level: "silent" }) });

  if (!sock.authState.creds.registered) {
    await new Promise(r => setTimeout(r, 3000));
    const code = await sock.requestPairingCode(OWNER);
    console.log("PAIRING CODE:", code);
  }
  sock.ev.on("creds.update", saveCreds);
  sock.ev.on("connection.update", ({ connection, lastDisconnect }) => {
    if (connection === "open") console.log("✅ QAZI NEW MD BOT CONNECT HO GAYA!");
    if (connection === "close" && lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut) start();
  });

  sock.ev.on("messages.upsert", async ({ messages }) => {
    const m = messages[0];
    if (!m.message || m.key.remoteJid === "status@broadcast") return;
    const from = m.key.remoteJid;
    const isOwner = m.key.fromMe;
    const body = m.message.conversation || m.message.extendedTextMessage?.text || m.message.imageMessage?.caption || "";
    const cmd = body.trim().split(" ")[0].toLowerCase();
    const text = body.trim().slice(cmd.length).trim();
    const reply = t => sock.sendMessage(from, { text: t + FOOT }, { quoted: m });

    if (autoReact && !m.key.fromMe) await sock.sendMessage(from, { react: { text: "❤️", key: m.key } });
    if (autoReply && !m.key.fromMe && !body.startsWith(".")) return reply("Assalam-o-Alaikum! Main abhi busy hoon, jald jawab dunga. 🤖");

    try {
      if (cmd === ".ping") { const s = Date.now(); await reply(`🏓 Pong! Speed: ${Date.now() - s}ms`); }
      else if (cmd === ".alive") await reply("✅ *Qazi New MD Bot* zinda hai aur hazir hai! 🤖");
      else if (cmd === ".menu") await reply(`╭━━〔 🤖 𝗤𝗔𝗭𝗜 𝗡𝗘𝗪 𝗠𝗗 𝗕𝗢𝗧 〕━━╮
┃ 👑 Owner: Qazi Tayyib
╰━━━━━━━━━━━━━━━━╯
*⚡ MAIN:* .ping .alive .menu .sticker .tts <text>
*🧠 AI:* .ai <sawal>
*⚙️ AUTO (owner):* .autoreact on/off .autoreply on/off
*😂 FUN:* .joke .shayari .math .coin .dice .8ball <sawal> .truth .dare .riddle .fact .ship .rate
*🕌 ISLAMIC:* .kalma .namaz <shehar> .quran 2:255 .dua .tasbih .hijri .zakat <raqam> .islamicquiz .asma .seerat .ramadan .jummah`);

      else if (cmd === ".sticker") {
        const quoted = m.message.extendedTextMessage?.contextInfo?.quotedMessage;
        const target = quoted ? { message: quoted } : m;
        if (!target.message.imageMessage) return reply("Photo par reply karke .sticker likho 📸");
        const buffer = await downloadMediaMessage(target, "buffer", {});
        const webp = await sharp(buffer).resize(512, 512, { fit: "contain", background: { r:0,g:0,b:0,alpha:0 } }).webp().toBuffer();
        await sock.sendMessage(from, { sticker: webp }, { quoted: m });
      }
      else if (cmd === ".tts") {
        if (!text) return reply(".tts Assalamualaikum likho");
        const url = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=ur&q=${encodeURIComponent(text.slice(0,180))}`;
        await sock.sendMessage(from, { audio: { url }, mimetype: "audio/mpeg", ptt: true }, { quoted: m });
      }
      else if (cmd === ".ai") {
        if (!process.env.OPENAI_API_KEY) return reply("AI abhi band hai. Hosting mein OPENAI_API_KEY dalo to chalega. 🔑");
        const { data } = await axios.post("https://api.openai.com/v1/chat/completions",
          { model: "gpt-4o-mini", messages: [{ role: "user", content: text }] },
          { headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}` } });
        await reply("🧠 " + data.choices[0].message.content);
      }
      else if (cmd === ".autoreact" && isOwner) { autoReact = text === "on"; await reply(`Auto React: ${autoReact ? "ON ❤️" : "OFF"}`); }
      else if (cmd === ".autoreply" && isOwner) { autoReply = text === "on"; await reply(`Auto Reply: ${autoReply ? "ON 🤖" : "OFF"}`); }

      // FUN
      else if (cmd === ".joke") await reply(pick(jokes));
      else if (cmd === ".shayari" || cmd === ".poetry") await reply(pick(shayari));
      else if (cmd === ".math") { const a = Math.floor(Math.random()*50)+1, b = Math.floor(Math.random()*50)+1; mathAns[from] = a+b; await reply(`🧮 ${a} + ${b} = ? Jawab .ans <number> se do`); }
      else if (cmd === ".ans") await reply(Number(text) === mathAns[from] ? "🎉 Bilkul sahi jawab!" : `❌ Galat! Sahi jawab ${mathAns[from]} tha`);
      else if (cmd === ".coin") await reply(pick(["🪙 Heads!","🪙 Tails!"]));
      else if (cmd === ".dice") await reply(`🎲 Dice par aya: ${Math.floor(Math.random()*6)+1}`);
      else if (cmd === ".8ball") await reply("🎱 " + pick(["Haan, pakka!","Nahi, bilkul nahi","Shayad... waqt batayega","Poori koshish karo, ho jayega"]));
      else if (cmd === ".truth") await reply("🤫 Sach batao: Aakhri dafa jhoot kab bola tha?");
      else if (cmd === ".dare") await reply("🔥 Dare: Apne best friend ko abhi 'I miss you' bhejo!");
      else if (cmd === ".riddle") await reply("🧩 Wo kya hai jo chalta hai lekin paon nahi? Jawab: Waqt ⏰");
      else if (cmd === ".fact") await reply("💡 Shehad kabhi kharab nahi hota, hazaron saal purana shehad bhi khaya ja sakta hai!");
      else if (cmd === ".ship") await reply(`❤️ Pyaar ka percent: ${Math.floor(Math.random()*101)}%`);
      else if (cmd === ".rate") await reply(`⭐ Rating: ${Math.floor(Math.random()*101)}/100`);

      // ISLAMIC
      else if (cmd === ".kalma") await reply("🕌 *Pehla Kalma Tayyib*\nLa ilaha illallah Muhammadur Rasulullah ﷺ");
      else if (cmd === ".dua") await reply(pick(duas));
      else if (cmd === ".tasbih") await reply("📿 SubhanAllah x33\nAlhamdulillah x33\nAllahu Akbar x34");
      else if (cmd === ".namaz") {
        const city = text || "Lahore";
        const { data } = await axios.get(`https://api.aladhan.com/v1/timingsByCity?city=${encodeURIComponent(city)}&country=Pakistan&method=1`);
        const t = data.data.timings;
        await reply(`🕌 *Namaz Times: ${city}*\nFajr ${t.Fajr}\nDhuhr ${t.Dhuhr}\nAsr ${t.Asr}\nMaghrib ${t.Maghrib}\nIsha ${t.Isha}`);
      }
      else if (cmd === ".quran") {
        const ref = text || "2:255";
        const { data } = await axios.get(`https://api.alquran.cloud/v1/ayah/${ref}/ur.jalandhry`);
        await reply(`📖 *${data.data.surah.englishName} ${ref}*\n${data.data.text}`);
      }
      else if (cmd === ".hijri") {
        const { data } = await axios.get("https://api.aladhan.com/v1/gToH");
        const h = data.data.hijri;
        await reply(`🌙 Aaj Hijri tareekh: ${h.day} ${h.month.en} ${h.year} AH`);
      }
      else if (cmd === ".zakat") await reply(`💰 Zakat (2.5%): Rs. ${(Number(text||0)*0.025).toLocaleString()}`);
      else if (cmd === ".islamicquiz") await reply("🕌 Sawal: Quran Pak mein kul kitni Suratein hain?\nJawab chhupa hai: ||114||");
      else if (cmd === ".asma") await reply("✨ Ar-Rahman: Nihayat Reham karne wala\nAr-Raheem: Bohat Meharban\nAl-Malik: Badshah\nAl-Quddus: Pak zaat");
      else if (cmd === ".seerat") await reply("🌹 Nabi ﷺ Makkah mein paida hue, 40 saal ki umar mein nabuwwat mili, aur Madinah mein Islam ki pehli riyasat qayam farmai.");
      else if (cmd === ".ramadan") await reply("🌙 Ramadan sabr, Quran aur ibadat ka mahina hai. Sehri aur Iftari ke liye .namaz <shehar> likho.");
      else if (cmd === ".jummah") await reply("🕌 Jummah Mubarak! Surah Al-Kahf parhna na bhoolna. 🤲");
    } catch (e) { console.log(e); await reply("⚠️ Kuch masla ho gaya, dobara koshish karo."); }
  });
}
start();
