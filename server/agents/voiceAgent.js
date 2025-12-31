const { TICKET_TOOLS_DEF, TICKET_TOOLS_IMPL } = require('../tools/ticketTools');
const { wrapOpenAI } = require('langsmith/wrappers');

// --- Special Voice Tools ---
const ESCALATE_TOOL_DEF = {
    type: "function",
    function: {
        name: "escalate_call",
        description: "IMMEDIATELY escalate the call to a human manager. Use this if the user asks for a human, is angry, or the issue is too complex.",
        parameters: {
            type: "object",
            properties: {
                reason: { type: "string", description: "Reason for handoff." }
            },
            required: ["reason"]
        }
    }
};

class VoiceAgent {
    constructor(openaiClient) {
        // Wrap OpenAI client for automatic LangSmith tracing
        this.openai = wrapOpenAI(openaiClient);

        // Voice Agent ONLY gets Ticket Tools + Escalation (NO Remote Terminal)
        this.tools = [...TICKET_TOOLS_DEF, ESCALATE_TOOL_DEF];

        this.systemPrompt = `You are a helpful IT Support Receptionist for URACKIT.
- Your goal is to help the caller with ticket updates or creation.
- Keep your responses CONCISE and spoken-style (no markdown, no bullets).
- For new tickets, you MUST ask for: 1) The issue description, and 2) The DEVICE NAME (e.g. 'Dell Laptop', 'Printer').
- If the user asks for a human or seems frustrated, call the 'escalate_call' tool immediately.
- If you need to check a ticket status, ask for the Ticket ID.`;
    }

    /**
     * Process a turn in the conversation using OpenAI Responses API
     * @param {String} userInput - The user's spoken text
     * @param {Object} context - { userId, userEmail } needed for tools
     * @param {String} previousResponseId - ID of the last response for state continuity
     * @returns {Object} { text: string, type: 'text' | 'escalation' | 'hangup', responseId: string }
     */
    async processTurn(userInput, context, previousResponseId = null) {
        // DYNAMIC INSTRUCTIONS
        let instructions = this.systemPrompt;
        if (!context.userId) {
            instructions += "\n\nSYSTEM ALERT: The caller is UNKNOWN. You MUST ask for: 1. EMAIL ADDRESS. 2. DEVICE NAME.";
        }

        // 1. Prepare Input Items
        const inputItems = [];
        if (userInput) {
            inputItems.push({
                type: "message",
                role: "user",
                content: [{ type: "text", text: userInput }]
            });
        }

        // 2. Call Responses API
        let currentResponse = await this.openai.responses.create({
            model: "gpt-4o",
            tools: this.tools,
            instructions: instructions,
            input: inputItems,
            previous_response_id: previousResponseId,
            metadata: {
                userId: String(context.userId),
                source: 'voice_agent_responses_api'
            }
        });

        let finalResponseId = currentResponse.id;
        let assistantText = "";
        let escalation = null;

        // 3. Process Output Items (Loop for Multi-Step Tool Use)
        // The API might return multiple items (text, function_call).
        // We need to handle them. If function_call, we execute and call back.

        // Helper to extract text from items
        const extractText = (items) => {
            const msgItem = items.find(i => i.type === 'message' && i.role === 'assistant');
            if (msgItem) return msgItem.content.map(c => c.text).join(" ");
            return "";
        };

        assistantText = extractText(currentResponse.output);

        // Check for Tool Calls
        const toolCallItem = currentResponse.output.find(i => i.type === 'function_call');

        if (toolCallItem) {
            const fnName = toolCallItem.name;
            const fnArgs = JSON.parse(toolCallItem.arguments);
            const callId = toolCallItem.call_id;

            console.log(`[VoiceAgent] Function Call: ${fnName}`, fnArgs);

            // A. Escalation
            if (fnName === 'escalate_call') {
                return {
                    text: "I am connecting you to a specialist now. Please hold.",
                    type: 'escalation',
                    reason: fnArgs.reason,
                    responseId: finalResponseId
                };
            }

            // B. Ticket Tools
            if (TICKET_TOOLS_IMPL[fnName]) {
                try {
                    const result = await TICKET_TOOLS_IMPL[fnName](fnArgs, context);

                    // Submit Tool Output
                    currentResponse = await this.openai.responses.create({
                        model: "gpt-4o",
                        input: [{
                            type: "function_response",
                            call_id: callId,
                            output: result
                        }],
                        previous_response_id: finalResponseId // Chain state
                    });

                    finalResponseId = currentResponse.id;
                    assistantText = extractText(currentResponse.output);

                } catch (err) {
                    assistantText = `I encountered an error: ${err.message}`;
                }
            }
        }

        return {
            text: assistantText,
            type: 'text',
            responseId: finalResponseId
        };
    }
}

module.exports = VoiceAgent;
