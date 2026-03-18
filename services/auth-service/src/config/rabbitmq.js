const amqplib = require('amqplib');

let channel = null;

const connectRabbitMQ = async () => {
  try {
    const conn = await amqplib.connect(process.env.RABBITMQ_URL);
    channel = await conn.createChannel();
    await channel.assertExchange('finpilot.events', 'topic', { durable: true });
    console.log('RabbitMQ connected');
  } catch (err) {
    console.error('RabbitMQ connection failed:', err.message);
  }
};

const publish = (routingKey, payload) => {
  if (!channel) return;
  channel.publish(
    'finpilot.events',
    routingKey,
    Buffer.from(JSON.stringify(payload)),
    { persistent: true }
  );
};

module.exports = { connectRabbitMQ, publish };
