const { subscribeMessages } = require('../pubsub');
const pool = require('../db/db');
const { PubSub } = require('@google-cloud/pubsub');
const pubsub = new PubSub();
const logger = require('../logger');

const subscriptionName = 'meal.sub';

const messageHandler = (data) => {
  logger.info(`Received message: ${data}`);
  saveMessageToDB('meal', data.data.toString());
  const message = JSON.parse(data.data.toString());
  logger.info('Message content:', message);
};

const saveMessageToDB = async (topic, content) => {
  // Stringify content for compatibility with text/json columns
  const contentToSave =
    typeof content === 'string' ? content : JSON.stringify(content);
  logger.info('Saving message to DB:', { topic, content: contentToSave });
  await pool
    .query(
      'INSERT INTO messages (topic, content) VALUES ($1, $2) RETURNING *',
      [topic, contentToSave]
    )
    .then((result) => {
      logger.info('✅ Saved:', result.rows[0]);
    })
    .catch((error) => {
      logger.error('❌ Error saving message:', {
        message: error.message,
        stack: error.stack,
        topic,
        content,
      });
    });
};

const ensureTopicExists = async (topicName) => {
  const topic = pubsub.topic(topicName);
  const [exists] = await topic.exists();
  if (!exists) {
    await pubsub.createTopic(topicName);
    logger.info(`Created topic: ${topicName}`);
  }
};

// Subscribe first
ensureTopicExists('meal').catch(console.error);
subscribeMessages(subscriptionName, messageHandler);
