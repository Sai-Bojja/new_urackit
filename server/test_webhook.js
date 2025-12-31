const axios = require('axios');
const qs = require('qs');

async function testWebhook() {
    try {
        console.log("Testing /api/voice/incoming...");

        // Simulate Twilio Form Data
        // Case 1: Initial Call (No Speech)
        console.log("\n--- Case 1: Initial Call ---");
        const initialResponse = await axios.post('http://localhost:5000/api/voice/incoming', qs.stringify({
            CallSid: 'CA12345',
            From: '+15550001111'
        }), {
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
        });
        console.log("Status:", initialResponse.status);
        console.log("TwiML:", initialResponse.data);

        // Case 2: User Speaks "Hello"
        console.log("\n--- Case 2: User Speaks ---");
        const speechResponse = await axios.post('http://localhost:5000/api/voice/incoming', qs.stringify({
            CallSid: 'CA12345',
            From: '+15550001111',
            SpeechResult: 'I need help with my printer.'
        }), {
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
        });
        console.log("Status:", speechResponse.status);
        console.log("TwiML:", speechResponse.data);

    } catch (err) {
        console.error("Test Failed!");
        if (err.response) {
            console.error("Status:", err.response.status);
            console.error("Data:", err.response.data);
        } else {
            console.error(err.message);
        }
    }
}

testWebhook();
