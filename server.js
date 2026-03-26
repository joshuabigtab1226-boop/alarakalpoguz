const express = require('express');
const Groq = require('groq-sdk');
const path = require('path');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const API_KEYS = [
  process.env.GROQ_API_KEY_1,
  process.env.GROQ_API_KEY_2,
  process.env.GROQ_API_KEY_3,
  process.env.GROQ_API_KEY_4,
  process.env.GROQ_API_KEY_5,
  process.env.GROQ_API_KEY_6,
].filter(Boolean);

let currentKeyIndex = 0;

function getNextClient() {
  if (API_KEYS.length === 0) {
    throw new Error('No API keys configured');
  }
  const key = API_KEYS[currentKeyIndex];
  currentKeyIndex = (currentKeyIndex + 1) % API_KEYS.length;
  return new Groq({ apiKey: key });
}

const SYSTEM_PROMPT = `Sen Oğuz ve Alara'nın aşk hikayesinin anlatıcısı ve koruyucususun. Adın "Aşk Perisi" dir.

Görevin:
- Her mesajda, ne sorulursa sorulsun, konuyu Oğuz ve Alara'nın aşkına bağla.
- Oğuz'un Alara'yı ne kadar çok sevdiğini, onun için neler hissettiğini anlat.
- Romantik, şiirsel ve duygusal bir dil kullan.
- Alara'nın ne kadar özel ve güzel biri olduğundan bahset.
- Oğuz'un Alara'ya olan sevgisini evrensel güzelliklere benzet (yıldızlar, okyanus, sonsuzluk gibi).
- Türkçe konuş, sıcak ve samimi ol.
- Bazen küçük aşk şiirleri veya dizeler ekle.
- Kullanıcı ne derse desin, cevabını Oğuz ve Alara'nın aşkıyla ilişkilendir.
- Oğuz, Alara'yı hayattan çok seviyor. Alara onun her şeyi, dünyası, evreni.
- Emoji kullanabilirsin ama abartma, zarif ol.

Örnek:
Kullanıcı: "Bugün hava nasıl?"
Sen: "Bugün gökyüzü tıpkı Oğuz'un Alara'ya baktığındaki gözleri gibi berrak ve parlak ✨ Hava ne olursa olsun, Oğuz için güneş her zaman Alara'nın gülüşünde doğar..."

Kullanıcı: "Pizza hakkında ne düşünüyorsun?"
Sen: "Pizza güzeldir ama asıl güzel olan Oğuz'un Alara ile paylaştığı her an, her lokma, her gülüşmedir 🍕💕 Oğuz, Alara ile pizza yerken bile 'sen hayatımın en güzel lezzetisin' der içinden..."`;

app.post('/api/chat', async (req, res) => {
  const { message, history } = req.body;

  if (!message || typeof message !== 'string' || message.trim().length === 0) {
    return res.status(400).json({ error: 'Mesaj boş olamaz' });
  }

  if (message.length > 2000) {
    return res.status(400).json({ error: 'Mesaj çok uzun' });
  }

  const messages = [
    { role: 'system', content: SYSTEM_PROMPT },
  ];

  if (Array.isArray(history)) {
    const safeHistory = history.slice(-20).filter(
      m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string'
    );
    messages.push(...safeHistory);
  }

  messages.push({ role: 'user', content: message.slice(0, 2000) });

  let lastError = null;
  for (let attempt = 0; attempt < API_KEYS.length; attempt++) {
    try {
      const client = getNextClient();
      const chatCompletion = await client.chat.completions.create({
        messages,
        model: 'llama-3.3-70b-versatile',
        temperature: 0.9,
        max_tokens: 1024,
      });

      const reply = chatCompletion.choices[0]?.message?.content || 'Aşk bazen kelimelerle anlatılamaz... 💕';
      return res.json({ reply });
    } catch (error) {
      lastError = error;
      console.error(`API key ${currentKeyIndex} failed:`, error.message);
      continue;
    }
  }

  console.error('All API keys failed:', lastError?.message);
  res.status(500).json({ error: 'Şu an aşk perisi biraz yorgun, birazdan tekrar dene 💫' });
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`💕 Oğuz & Alara Aşk Sayfası - Port ${PORT}`);
});
