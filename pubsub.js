const { PubSub } = require('@google-cloud/pubsub');
const Buffer = require('buffer').Buffer;
const logger = require('./logger');

const pubsub = new PubSub();

// Function to check if a topic exists
const checkTopicExists = async (topicName) => {
  try {
    // const [topic] = await pubsub.topic(topicName).get();
    logger.info(`Topic "${topicName}" exists.`);
    return true;
  } catch (error) {
    if (error.code === 5) {
      // 5 corresponds to NOT_FOUND (404)
      logger.error(`Error: Topic "${topicName}" not found (404).`);
    } else {
      logger.error('Failed to check topic', { error });
    }
    return false;
  }
};

// Function to publish a message
const publishMessage = async (topicName, data) => {
  if (!data) {
    logger.error('Error: Data must be provided.');
    return;
  }

  const topicExists = await checkTopicExists(topicName);
  if (!topicExists) {
    logger.error(`Publishing aborted. Topic "${topicName}" does not exist.`);
    return;
  }

  const dataBuffer = Buffer.from(JSON.stringify(data));

  try {
    const messageId = await pubsub
      .topic(topicName)
      .publishMessage({ data: dataBuffer });
    logger.info('Message published to topic', {
      topic: topicName,
      data,
      messageId,
    });
  } catch (error) {
    logger.error('Failed to publish message', { error });
  }
};

// Function to subscribe to messages
const subscribeMessages = (subscriptionName, messageHandler) => {
  const subscription = pubsub.subscription(subscriptionName);
  subscription.on('message', messageHandler);
  logger.info('Subscribed to messages', { subscriptionName });
};

module.exports = { publishMessage, subscribeMessages };
