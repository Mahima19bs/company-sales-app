const kafka = require("./kafkaClient");
const nodemailer = require("nodemailer");

const consumer = kafka.consumer({ groupId: "otp-group" });

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.MAIL_USER,
    pass: process.env.MAIL_PASS
  }
});

const startConsumer = async () => {
  await consumer.connect();
  console.log("Kafka Consumer connected ✔");

  await consumer.subscribe({
    topic: "otp-email",
    fromBeginning: false
  });

  await consumer.run({
    eachMessage: async ({ message }) => {
      const { email, otp } = JSON.parse(message.value.toString());

      await transporter.sendMail({
        from: `"OTP Service" <${process.env.MAIL_USER}>`,
        to: email,                 
        subject: "Your OTP Code",
        text: `Your OTP is ${otp}`
      });

      console.log(`📧 OTP sent to ${email}`);
    }
  });
};

module.exports = startConsumer;
