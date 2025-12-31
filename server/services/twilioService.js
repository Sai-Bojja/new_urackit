const VoiceResponse = require('twilio').twiml.VoiceResponse;
const OpenAI = require('openai');
const VoiceAgent = require('../agents/voiceAgent');
const supabase = require('../config/supabaseclient');

// Initialize dependencies
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const voiceAgent = new VoiceAgent(openai);

const SYSTEM_GREETING = "Hello, thanks for calling URACKIT Support. I am your AI receptionist. Briefly describe your issue, or ask for a human agent.";

/**
 * Handle incoming voice webhook from Twilio.
 */
// In-Memory Session Store for Voice Context (Map<CallSid, previousResponseId>)
const callSessions = new Map();

/**
 * Handle incoming voice webhook from Twilio.
 */
exports.handleIncomingCall = async (req, res) => {
    const twiml = new VoiceResponse();

    // Twilio parameters
    const userSpeech = req.body.SpeechResult;
    const callSid = req.body.CallSid;
    const callerNumber = req.body.From;
    const callStatus = req.body.CallStatus; // 'ringing', 'in-progress', 'completed', 'busy'

    // Cleanup if call ended
    if (callStatus === 'completed' || callStatus === 'failed' || callStatus === 'busy') {
        if (callSessions.has(callSid)) {
            callSessions.delete(callSid);
            console.log(`[Twilio] Call ${callSid} ended. Session cleared.`);
        }
        res.type('text/xml').send('');
        return;
    }

    try {
        // Retrieve Session State (Previous Response ID)
        let lastResponseId = callSessions.get(callSid) || null;

        if (!userSpeech) {
            // 1. Initial Greeting (No speech yet)
            console.log(`[Twilio] New Call from ${callerNumber}`);

            // Just Greet and Gather
            const gather = twiml.gather({
                input: 'speech',
                action: '/api/voice/incoming', // Loop back to self
                timeout: 5,
                language: 'en-US'
            });
            gather.say(SYSTEM_GREETING);

            // Initialize session (null ID)
            callSessions.set(callSid, null);
        } else {
            // 2. Process User Speech
            console.log(`[Twilio] User said: ${userSpeech}`);

            // Context Lookup
            const { data: user } = await supabase
                .from('support_contacts')
                .select('id, email, organization_id')
                .eq('phone_number', callerNumber)
                .single();

            const context = {
                userId: user?.id || null,
                userEmail: user?.email || 'unknown@caller.com',
                organizationId: user?.organization_id || null
            };

            // Process Turn using Responses API
            // Note: We pass the user text and the *previous* response ID.
            const result = await voiceAgent.processTurn(userSpeech, context, lastResponseId);

            // Update Session Store with NEW Response ID
            if (result.responseId) {
                callSessions.set(callSid, result.responseId);
            }

            if (result.type === 'escalation') {
                // 3. Handle Handoff
                console.log(`[Twilio] Escalating call: ${result.reason}`);
                twiml.say(result.text || "Connecting you to a specialist.");
                twiml.dial(process.env.SUPPORT_PHONE_NUMBER);

                // End session memory
                callSessions.delete(callSid);
            } else {
                // 4. Handle Standard Response
                const gather = twiml.gather({
                    input: 'speech',
                    action: '/api/voice/incoming',
                    timeout: 5
                });
                gather.say(result.text);
            }
        }

    } catch (err) {
        console.error('[Twilio] Error:', err);
        twiml.say("I am having technical difficulties. Please call back later.");
        callSessions.delete(callSid); // Clear on error
    }

    // Render XML
    res.type('text/xml');
    res.send(twiml.toString());
};
