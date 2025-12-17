const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const cron = require('node-cron');
const fs = require('fs');

const MESSAGE = `⏰ Reminder:
All concern kinldy update your task in this group.`;

const GROUP_NAMES = [
  'Testing',
  'Ok',
  'Automation Project'
];

// ===== SETTINGS =====
const SEND_HOUR = 20;
const SEND_MINUTE = 58;
const LOGOUT_AFTER_SEND = true;

// ===== DAILY LOCK (BEST POSSIBLE FOR RAILWAY) =====
const today = new Date().toISOString().slice(0, 10);
const LOCK_FILE = `sent-${today}.lock`;

if (fs.existsSync(LOCK_FILE)) {
  console.log('⏭ Reminder already sent today. Exiting.');
  process.exit(0);
}

// ===== RANDOM DELAY =====
function randomDelay() {
  const ms = Math.floor(Math.random() * 10000);
  return new Promise(res => setTimeout(res, ms));
}

// ===== WHATSAPP CLIENT =====
const client = new Client({
  authStrategy: new LocalAuth(),
  puppeteer: {
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  }
});

client.on('qr', qr => {
  console.log('📱 Scan QR Code');
  qrcode.generate(qr, { small: true });
});

client.on('ready', () => {
  console.log('✅ WhatsApp Ready');

  cron.schedule(`${SEND_MINUTE} ${SEND_HOUR} * * *`, async () => {
    console.log('🚀 Starting reminders');

    const chats = await client.getChats();

    for (const name of GROUP_NAMES) {
      const group = chats.find(
        c => c.isGroup && c.name === name
      );

      if (!group) {
        console.log(`❌ Group not found: ${name}`);
        continue;
      }

      await randomDelay();
      await client.sendMessage(group.id._serialized, MESSAGE);
      console.log(`✅ Sent to: ${name}`);
    }

    fs.writeFileSync(LOCK_FILE, 'sent');
    console.log('📝 Daily lock created');

    if (LOGOUT_AFTER_SEND) {
      console.log('🔒 Logging out...');
      await client.logout();
      await client.destroy();
      process.exit(0);
    }
  });
});

client.initialize();

