const { Kafka } = require("kafkajs");

const kafka = new Kafka({
  clientId: "otp-service",
  brokers: ["localhost:9092"],
  retry: {
    initialRetryTime: 300,
    retries: 10
  }
});


module.exports = kafka;
