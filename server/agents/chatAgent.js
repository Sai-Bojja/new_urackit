const { TICKET_TOOLS_DEF, TICKET_TOOLS_IMPL } = require('../tools/ticketTools');
const { TERMINAL_TOOLS_DEF, TERMINAL_TOOLS_IMPL } = require('../tools/terminalTools');
const { wrapOpenAI } = require('langsmith/wrappers');

class ChatAgent {
    constructor(openaiClient) {
        // Trace logic
        this.openai = wrapOpenAI(openaiClient);

        // Chat Agent gets BOTH sets of tools
        this.tools = [...TICKET_TOOLS_DEF, ...TERMINAL_TOOLS_DEF];
        this.toolsImpl = { ...TICKET_TOOLS_IMPL, ...TERMINAL_TOOLS_IMPL };
    }

    /**
     * Process a message from the user.
     * @param {Array} history - The conversation history formatted for OpenAI.
     * @param {Object} context - Context required for tools (userId, ticketId, io).
     * @param {String} systemPrompt - The persona/instructions for the agent.
     * @returns {Object} { responseText: string, toolEvents: Array<{content, type}> }
     */
    async processMessage(history, context, systemPrompt) {
        // 1. Initial Call (Traced)
        const response = await this.openai.chat.completions.create({
            model: "gpt-4-turbo-preview",
            messages: [
                { role: "system", content: systemPrompt },
                ...history
            ],
            tools: this.tools,
            tool_choice: "auto",
            metadata: {
                userId: String(context.userId),
                ticketId: String(context.ticketId),
                source: 'chat_agent'
            }
        });

        const msg = response.choices[0].message;
        let aiResponseText = msg.content || "";
        const toolEvents = [];

        // 2. Handle Tool Calls
        if (msg.tool_calls) {
            for (const toolCall of msg.tool_calls) {
                const fnName = toolCall.function.name;
                const fnArgs = JSON.parse(toolCall.function.arguments);

                if (this.toolsImpl[fnName]) {
                    try {
                        // Inject ticketId if missing (backward compatibility)
                        if (!fnArgs.ticketId && context.ticketId) {
                            fnArgs.ticketId = context.ticketId;
                        }

                        console.log(`[ChatAgent] Executing tool: ${fnName}`);
                        const result = await this.toolsImpl[fnName](fnArgs, context);

                        // Store the event to return to controller (for DB logging)
                        toolEvents.push({
                            content: result,
                            type: 'event', // or 'tool_output'
                            toolName: fnName
                        });

                        // Append to text if AI didn't speak
                        if (!aiResponseText) aiResponseText += `[Tool Output]: ${result}\n`;

                    } catch (err) {
                        const errorMsg = `Error executing ${fnName}: ${err.message}`;
                        toolEvents.push({
                            content: errorMsg,
                            type: 'error'
                        });
                        if (!aiResponseText) aiResponseText += `[Error]: ${errorMsg}\n`;
                    }
                }
            }
        }

        return {
            responseText: aiResponseText,
            toolEvents
        };
    }
}

module.exports = ChatAgent;
