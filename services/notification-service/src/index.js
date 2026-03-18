require('dotenv').config();
const amqplib = require('amqplib');

const handlers = {
  'user.registered': (payload) => {
    console.log(`[NOTIFICATION] Welcome email queued for ${payload.email} (${payload.role})`);
  },
  'user.login': (payload) => {
    console.log(`[NOTIFICATION] Login alert for user ${payload.userId} at ${payload.timestamp}`);
  },
  'account.connected': (payload) => {
    console.log(`[NOTIFICATION] Account connected: ${payload.institution} for user ${payload.userId}`);
  },
  'account.synced': (payload) => {
    console.log(`[NOTIFICATION] Account synced: ${payload.accountId} at ${payload.timestamp}`);
  },
  'consent.revoked': (payload) => {
    console.log(`[NOTIFICATION] Consent revoked: ${payload.consentId} for user ${payload.userId}`);
  },
  'portfolio.rebalanced': (payload) => {
    console.log(`[NOTIFICATION] Portfolio rebalanced for user ${payload.userId}`);
  },
};

const start = async () => {
  let retries = 5;
  while (retries > 0) {
    try {
      const conn = await amqplib.connect(process.env.RABBITMQ_URL);
      const channel = await conn.createChannel();
      await channel.assertExchange('finpilot.events', 'topic', { durable: true });

      const q = await channel.assertQueue('notification.queue', { durable: true });
      await channel.bindQueue(q.queue, 'finpilot.events', '#');

      console.log('[NOTIFICATION SERVICE] Listening for events...');

      channel.consume(q.queue, (msg) => {
        if (!msg) return;
        try {
          const payload = JSON.parse(msg.content.toString());
          const handler = handlers[msg.fields.routingKey];
          if (handler) handler(payload);
          else console.log(`[NOTIFICATION] Unhandled event: ${msg.fields.routingKey}`);
          channel.ack(msg);
        } catch (err) {
          console.error('[NOTIFICATION] Processing error:', err.message);
          channel.nack(msg, false, false);
        }
      });

      conn.on('close', () => { console.error('[NOTIFICATION] Connection closed, reconnecting...'); setTimeout(start, 5000); });
      return;
    } catch (err) {
      retries--;
      console.error(`[NOTIFICATION] Connection failed, retrying... (${retries} left)`);
      await new Promise(r => setTimeout(r, 5000));
    }
  }
  console.error('[NOTIFICATION] Could not connect to RabbitMQ');
};

start();
