const { PubSub } = require('@google-cloud/pubsub');
const { BigQuery } = require('@google-cloud/bigquery');

const pubsub = new PubSub();
const bigquery = new BigQuery({ location: 'europe-west1' });

const subscriptionName = 'plan.sub';
const datasetId = 'meal_plan_ds';
const tableId = 'messages';

const saveToBigQuery = async (topic, content) => {
  const rows = [
    {
      topic,
      content: typeof content === 'string' ? content : JSON.stringify(content),
      received_at: new Date().toISOString(),
    },
  ];
  await bigquery
    .dataset(datasetId)
    .table(tableId)
    .insert(rows)
    .then(() => {
      console.log('Saved to BigQuery:', rows);
    })
    .catch((err) => {
      console.error('Error saving to BigQuery:', JSON.stringify(err, null, 2));
    });
};

const listenForMessages = () => {
  const subscription = pubsub.subscription(subscriptionName);
  subscription.on('message', async (message) => {
    try {
      const data = message.data.toString();
      // Try to parse the message as JSON, fallback to string
      let parsedContent = data;
      try {
        parsedContent = JSON.parse(data);
      } catch {
        // Ignore JSON parse errors, keep as string
      }
      await saveToBigQuery('plan', parsedContent);
      message.ack();
    } catch (err) {
      console.error('Error saving to BigQuery:', JSON.stringify(err, null, 2));
    }
  });
  console.log('Listening for messages on', subscriptionName);
};

listenForMessages();
