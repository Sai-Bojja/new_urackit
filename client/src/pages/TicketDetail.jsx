import { useState, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Monitor, Loader2, User, CheckCircle2, PanelLeft } from 'lucide-react';
import { AuthContext } from '../context/authcontext';
import useTicket from '../hooks/useTicket';
import ChatWindow from '../components/ChatWindow';
import ChatInput from '../components/ChatInput';
import TicketSidebar from '../components/TicketSidebar';

const TicketDetail = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useContext(AuthContext);

    // Custom Hook handles data & logic
    const {
        ticket, messages, loading, sending, uploading,
        sendMessage, uploadFile, closeTicket
    } = useTicket(id);

    const [newMessage, setNewMessage] = useState('');
    const [showSidebar, setShowSidebar] = useState(true);
    const [isCloseModalOpen, setIsCloseModalOpen] = useState(false);
    const [resolutionNote, setResolutionNote] = useState('');

    const handleSend = async (e) => {
        e && e.preventDefault();
        await sendMessage(newMessage);
        setNewMessage('');
    };

    const handleFileUpload = async (e) => {
        await uploadFile(e.target.files[0]);
    };

    const handleSubmitClose = async () => {
        await closeTicket(resolutionNote);
        setIsCloseModalOpen(false);
    };

    if (loading) return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
            <Loader2 className="w-10 h-10 text-blue-600 animate-spin" />
        </div>
    );

    if (!ticket) return <div>Ticket not found</div>;

    return (
        <div className="flex flex-col h-screen bg-[#09090b] relative text-gray-100 font-sans selection:bg-indigo-500/30 selection:text-indigo-200">
            {/* Close Ticket Modal */}
            {isCloseModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
                    <div className="bg-[#18181b] border border-gray-800 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
                        <div className="p-6">
                            <h3 className="text-lg font-bold text-gray-100 mb-2">Close Ticket?</h3>
                            <p className="text-gray-400 text-sm mb-4">
                                Are you sure you want to close this ticket?
                            </p>
                            <textarea
                                className="w-full bg-[#09090b] border border-gray-800 text-gray-200 rounded-xl p-3 text-sm focus:ring-2 focus:ring-indigo-500/50 outline-none resize-none h-32 placeholder:text-gray-600"
                                placeholder="Resolution note (optional)..."
                                value={resolutionNote}
                                onChange={(e) => setResolutionNote(e.target.value)}
                            />
                        </div>
                        <div className="bg-[#09090b]/50 px-6 py-4 flex justify-end gap-3 border-t border-gray-800">
                            <button onClick={() => setIsCloseModalOpen(false)} className="px-4 py-2 text-sm font-medium text-gray-400 hover:bg-[#27272a] rounded-lg transition-colors">Cancel</button>
                            <button onClick={handleSubmitClose} className="px-4 py-2 text-sm font-medium text-white bg-green-600 hover:bg-green-700 rounded-lg flex items-center gap-2 shadow-lg shadow-green-900/20">
                                <CheckCircle2 size={16} /> Confirm Close
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Header */}
            <div className="bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between sticky top-0 z-30 shadow-sm shrink-0">
                <div className="flex items-center gap-4">
                    <button onClick={() => navigate('/dashboard')} className="p-1.5 hover:bg-slate-50 rounded-lg text-slate-400 hover:text-slate-600 transition-colors">
                        <ArrowLeft size={18} strokeWidth={2} />
                    </button>
                    <button
                        onClick={() => setShowSidebar(!showSidebar)}
                        className={`p-1.5 rounded-lg transition-colors ${showSidebar ? 'bg-indigo-50 text-indigo-600' : 'text-slate-400 hover:bg-slate-50 hover:text-slate-600'}`}
                        title="Toggle Sidebar"
                    >
                        <PanelLeft size={18} strokeWidth={2} />
                    </button>
                    <div className="h-6 w-px bg-slate-200 mx-1" />
                    <div>
                        <div className="flex items-center gap-3">
                            <h1 className="font-bold text-lg text-slate-900 tracking-tight flex items-center gap-2">
                                <span className="text-slate-400 font-medium">#{ticket.id}</span>
                                <span className="w-1 h-1 rounded-full bg-slate-300" />
                                {ticket.subject}
                            </h1>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wide uppercase ${ticket.status === 'Open' ? 'bg-emerald-50 text-emerald-600 ring-1 ring-emerald-500/20' :
                                ticket.status === 'Closed' ? 'bg-slate-100 text-slate-500 ring-1 ring-slate-200' :
                                    'bg-gray-100 text-gray-600'
                                }`}>
                                {ticket.status}
                            </span>
                        </div>
                    </div>
                </div>
                <div className="flex items-center gap-4">
                    <div className="hidden md:flex items-center gap-2 text-xs font-semibold text-slate-500 bg-slate-50 px-3 py-1.5 rounded-full border border-slate-200">
                        <Monitor size={14} className="text-slate-400" /> <span>{ticket.device || 'Unknown Device'}</span>
                    </div>
                </div>
            </div>

            <div className="flex-1 flex overflow-hidden p-6 gap-6 bg-[#F7F9FC]">
                {/* Sidebar (Left) */}
                <div className={`transition-all duration-300 ease-[cubic-bezier(0.25,0.1,0.25,1)] overflow-hidden ${showSidebar ? 'w-80 opacity-100' : 'w-0 opacity-0 -ml-6'}`}>
                    <TicketSidebar
                        ticket={ticket}
                        user={user}
                        handleEscalate={() => sendMessage("Request for human agent")}
                        setIsCloseModalOpen={setIsCloseModalOpen}
                        onClose={() => setShowSidebar(false)}
                    />
                </div>

                <div className="flex-1 flex flex-col relative bg-white shadow-sm rounded-2xl ring-1 ring-black/5 overflow-hidden">
                    {/* Handoff Banner */}
                    {ticket.requires_human_agent && (
                        <div className="absolute top-6 left-0 right-0 z-50 flex justify-center pointer-events-none">
                            <div className="bg-indigo-600 text-white px-6 py-3 rounded-full shadow-xl shadow-indigo-500/20 flex items-center gap-3 pointer-events-auto transform translate-y-0 opacity-100 transition-all">
                                <User size={18} strokeWidth={2.5} />
                                <span className="font-semibold text-sm tracking-wide">Human agent requested</span>
                                <div className="w-px h-4 bg-indigo-400 mx-1" />
                                <Loader2 size={16} className="animate-spin opacity-80" />
                            </div>
                        </div>
                    )}

                    <ChatWindow
                        ticket={ticket}
                        messages={messages}
                        sending={sending}
                        inputProps={{
                            newMessage,
                            setNewMessage,
                            handleSend,
                            sending,
                            uploading,
                            handleFileUpload,
                            isClosed: ticket.status === 'Closed'
                        }}
                    />
                </div>
            </div>
        </div>
    );
};

export default TicketDetail;