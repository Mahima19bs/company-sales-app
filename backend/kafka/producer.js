const kafka = require("./kafkaClient");

const producer = kafka.producer();

let isConnected = false;

const connectProducer = async () => {
  if (!isConnected) {
    await producer.connect();
    isConnected = true;
    console.log("Kafka Producer connected ✔");
  }
};

const sendOtpToKafka = async ({ email, otp }) => {
  await connectProducer();

  await producer.send({
    topic: "otp-email",
    messages: [
      {
        key: email,
        value: JSON.stringify({ email, otp })
      }
    ]
  });
};

module.exports = sendOtpToKafka;
