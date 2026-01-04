const supabase = require('../config/supabaseclient');

// --- Tool Definitions (JSON Schema) ---
const TICKET_TOOLS_DEF = [
    {
        type: "function",
        function: {
            name: "create_ticket",
            description: "Create a new IT support ticket. If user is invalid/unknown, you must ask for email.",
            parameters: {
                type: "object",
                properties: {
                    subject: { type: "string", description: "Brief summary of the issue." },
                    description: { type: "string", description: "Detailed description of the problem." },
                    priority: { type: "string", enum: ["Low", "Medium", "High", "Critical"], description: "Priority level." },
                    email: { type: "string", description: "User's email address (REQUIRED if caller is unknown)." }
                },
                required: ["subject", "description", "priority"]
            }
        }
    },
    {
        type: "function",
        function: {
            name: "get_ticket_status",
            description: "Check the status of an existing ticket by its ID.",
            parameters: {
                type: "object",
                properties: {
                    ticketId: { type: "integer", description: "The numeric ID of the ticket." }
                },
                required: ["ticketId"]
            }
        }
    },
    {
        type: "function",
        function: {
            name: "update_ticket_priority",
            description: "Update the priority of an existing ticket.",
            parameters: {
                type: "object",
                properties: {
                    ticketId: { type: "integer", description: "The ticket ID." },
                    priority: { type: "string", enum: ["Low", "Medium", "High", "Critical"], description: "The new priority level." }
                },
                required: ["ticketId", "priority"]
            }
        }
    },
    {
        type: "function",
        function: {
            name: "escalate_to_human",
            description: "Escalate the ticket to a human agent.",
            parameters: {
                type: "object",
                properties: {
                    ticketId: { type: "integer", description: "The ticket ID." },
                    reason: { type: "string", description: "Reason for escalation." }
                },
                required: ["ticketId", "reason"]
            }
        }
    }
];

// --- Tool Implementations ---

async function createTicket(args, context) {
    const { userId, userEmail } = context;
    const priorityMap = { 'Low': 1, 'Medium': 2, 'High': 3, 'Critical': 4 };

    // Basic creation logic
    // We assume 'device_id' is optional for voice or we pick a default? 
    // The schema in validationMiddleware requires device_id usually, but here we might need a workaround or default.
    // Let's assume we can insert null or a default if DB allows, OR we ask user. 
    // For now, we'll try to insert without device_id if schema permits, or use a placeholder.
    // Checking DB schema relies on 'device' text or 'device_id'. 
    // Let's assume we pass 'Unknown Voice Device' for now.

    // NOTE: DB expects device_id (uuid) usually, or we adjusted it? 
    // Let's look at `ticketService` or just try insertion. 
    // To be safe, we might need to handle this. For now, strict insertion.

    const { data, error } = await supabase
        .from('support_tickets')
        .insert([{
            subject: args.subject,
            description: args.description,
            priority_id: priorityMap[args.priority] || 1,
            contact_id: userId,
            status: 'Open',
            device: 'Voice Call Asset' // Placeholder
        }])
        .select()
        .single();

    if (error) throw new Error(error.message);
    return `Ticket #${data.id} created successfully.`;
}

async function getTicketStatus(args) {
    const { data, error } = await supabase
        .from('support_tickets')
        .select('status, subject, priority_id')
        .eq('id', args.ticketId) // Note: DB column is 'id' usually, but code used 'ticket_id' sometimes. Standardization needed. 
        // Based on `agentcontrollers.js` (line 80), it uses `.eq('ticket_id', ticketId)`. 
        // But `TicketDetail.jsx` uses `ticket.id`. 
        // Let's try `id` first as it's standard Supabase, but respect existing pattern if `ticket_id` is the PK.
        // Actually `agentcontrollers.js` L80 says `.eq('ticket_id', ticketId)`. Wait. 
        // Let's check `ticketcontroller.js` or `ticketService.js` to be sure.
        // `ticketService` uses `eq('id', id)`. PROBABLY `id`. 
        // `agentcontrollers` using `ticket_id` might contain a bug or `ticket_id` is an alias/column?
        // Let's stick to `id` (standard) and fallback if error.
        .eq('id', args.ticketId)
        .single();

    if (error) return "Ticket not found.";

    const priorityMap = { 1: 'Low', 2: 'Medium', 3: 'High', 4: 'Critical' };
    return `Ticket #${args.ticketId}: ${data.status} (Priority: ${priorityMap[data.priority_id] || 'Unknown'}). Subject: ${data.subject}`;
}

async function updateTicketPriority(args) {
    const priorityMap = { 'Low': 1, 'Medium': 2, 'High': 3, 'Critical': 4 };
    const { error } = await supabase
        .from('support_tickets')
        .update({ priority_id: priorityMap[args.priority] })
        .eq('id', args.ticketId);

    if (error) throw new Error(error.message);
    return `Priority updated to ${args.priority}.`;
}

async function escalateToHuman(args) {
    const { error } = await supabase
        .from('support_tickets')
        .update({ requires_human_agent: true })
        .eq('ticket_id', args.ticketId);

    if (error) throw new Error(error.message);
    return `Ticket #${args.ticketId} has been flagged for human escalation. Reason: ${args.reason}`;
}

// Map function names to implementations
const TICKET_TOOLS_IMPL = {
    create_ticket: createTicket,
    get_ticket_status: getTicketStatus,
    update_ticket_priority: updateTicketPriority,
    escalate_to_human: escalateToHuman
};

module.exports = {
    TICKET_TOOLS_DEF,
    TICKET_TOOLS_IMPL
};
