const supabase = require('../config/supabaseclient');
const OpenAI = require('openai');
const ChatAgent = require('../agents/chatAgent');

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const chatAgent = new ChatAgent(openai);

exports.postMessage = async (req, res) => {
    const { ticketId } = req.params;
    const { content } = req.body;
    const userId = req.user.id;

    try {
        // A. Save USER Message
        await supabase.from('ticket_messages').insert([{
            ticket_id: ticketId,
            sender_contact_id: userId,
            content: content,
            message_type: 'text'
        }]);

        // B. Fetch Context & History
        const { data: ticketData } = await supabase
            .from('support_tickets')
            .select(`
                subject,
                description,
                organizations (name)
            `)
            .eq('id', ticketId)
            .single();

        const orgName = ticketData?.organizations?.name || "our client";
        const ticketSubject = ticketData?.subject || "Unknown Subject";
        const ticketDesc = ticketData?.description || "No description provided.";

        const { data: historyData } = await supabase
            .from('ticket_messages')
            .select('*')
            .eq('ticket_id', ticketId)
            .order('message_time', { ascending: false })
            .limit(10);

        const conversationHistory = (historyData || []).reverse().map(msg => {
            if (msg.sender_contact_id) {
                return { role: "user", content: msg.content };
            } else {
                return { role: "assistant", content: msg.content };
            }
        });

        const DYNAMIC_INSTRUCTIONS = `
        You are the Tier-1 IT Support Agent for ${orgName}.
        
        CURRENT TICKET CONTEXT:
        - Subject: "${ticketSubject}"
        - Description: "${ticketDesc}"

        YOUR GOAL:
        - If this is the start of the conversation, analyze the Description and immediately propose 2-3 relevant "First Aid" troubleshooting steps.
        - Solve simple issues, gather information, or use tools.
        - Tone: Professional, helpful, and concise.
        `;

        // C. Delegate to Agent
        const context = {
            userId: userId,
            ticketId: parseInt(ticketId),
            io: req.app.get('io')
        };

        const { responseText, toolEvents } = await chatAgent.processMessage(
            conversationHistory,
            context,
            DYNAMIC_INSTRUCTIONS
        );

        // D. Save Tool Events
        // D. Save Tool Events (DISABLED: Tool outputs are included in AI response, avoiding double render)
        /*
        if (toolEvents && toolEvents.length > 0) {
            const eventsToInsert = toolEvents.map(evt => ({
                ticket_id: ticketId,
                sender_agent_id: 1,
                content: evt.content,
                message_type: 'event' // Store tool outputs as 'event'
            }));
            await supabase.from('ticket_messages').insert(eventsToInsert);
        }
        */

        // E. Save AI Text Response
        if (responseText) {
            await supabase.from('ticket_messages').insert([{
                ticket_id: ticketId,
                sender_agent_id: 1,
                content: responseText,
                message_type: 'text'
            }]);
        }

        res.status(201).json({
            userMessage: content,
            aiResponse: responseText
        });

    } catch (err) {
        console.error('Agent Error:', err);
        res.status(500).json({ error: 'Failed to process message' });
    }
};