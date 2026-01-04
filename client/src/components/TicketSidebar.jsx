import { Clock, Monitor, User, AlertTriangle, CheckCircle2, ChevronLeft } from 'lucide-react';

const TicketSidebar = ({ ticket, user, handleEscalate, setIsCloseModalOpen, onClose }) => {
    return (
        <div className="w-80 bg-white border border-slate-200/60 rounded-2xl shadow-sm h-full font-sans flex flex-col overflow-hidden ring-1 ring-black/5">
            <div className="p-6 space-y-8 overflow-y-auto flex-1 scrollbar-thin scrollbar-thumb-slate-200 scrollbar-track-transparent">
                {/* Status Card */}
                <div>
                    <div className="flex items-center justify-between mb-4 group cursor-pointer" onClick={onClose}>
                        <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest group-hover:text-indigo-600 transition-colors">Current Status</h3>
                        <div className="p-1 rounded-md bg-slate-50 text-slate-400 group-hover:text-indigo-600 group-hover:bg-indigo-50 transition-all transform group-hover:-translate-x-1">
                            <ChevronLeft size={14} strokeWidth={2.5} />
                        </div>
                    </div>
                    <div className="bg-slate-50 rounded-xl p-4 border border-slate-100">
                        <div className="flex items-center justify-between mb-3">
                            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Priority Level</span>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ring-1 ring-inset ${ticket.priority === 'High' ? 'bg-rose-50 text-rose-600 ring-rose-200' : 'bg-slate-200 text-slate-600 ring-slate-300'
                                }`}>
                                {ticket.priority.toUpperCase()}
                            </span>
                        </div>
                        <div className="w-full bg-slate-200 h-1 rounded-full overflow-hidden">
                            <div className="bg-rose-500 h-full w-3/4 rounded-full"></div>
                        </div>
                        <p className="text-[10px] text-slate-400 mt-2 font-medium">SLA Target: &lt; 2h response</p>
                    </div>
                </div>

                {/* Ticket Info */}
                <div>
                    <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4">Ticket Details</h3>
                    <ul className="space-y-4">
                        <li className="flex items-start gap-4 text-xs">
                            <Clock className="text-slate-300 mt-0.5 shrink-0" size={16} />
                            <div>
                                <p className="text-slate-800 font-bold text-[12px]">Created</p>
                                <p className="text-slate-500 text-[11px] mt-0.5">{new Date(ticket.created_at).toLocaleString()}</p>
                            </div>
                        </li>
                        <li className="flex items-start gap-4 text-xs">
                            <Monitor className="text-slate-300 mt-0.5 shrink-0" size={16} />
                            <div>
                                <p className="text-slate-800 font-bold text-[12px]">Asset ID</p>
                                <p className="text-slate-500 text-[11px] mt-0.5 font-mono bg-slate-100 px-1.5 py-0.5 rounded inline-block">{ticket.device || 'N/A'}</p>
                            </div>
                        </li>
                        <li className="flex items-start gap-4 text-xs">
                            <User className="text-slate-300 mt-0.5 shrink-0" size={16} />
                            <div>
                                <p className="text-slate-800 font-bold text-[12px]">Reported By</p>
                                <div className="flex items-center gap-2 mt-1">
                                    <div className="w-5 h-5 rounded-full bg-indigo-100 flex items-center justify-center text-[10px] font-bold text-indigo-700">
                                        {(user?.name || user?.email || 'U').substring(0, 1).toUpperCase()}
                                    </div>
                                    <p className="text-slate-500 text-[11px]">{user?.name || user?.email}</p>
                                </div>
                            </div>
                        </li>
                    </ul>
                </div>

                {/* Actions */}
                <div>
                    <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4">Actions</h3>
                    <div className="space-y-3">
                        {ticket.status !== 'Closed' && (
                            <button
                                onClick={() => setIsCloseModalOpen(true)}
                                className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-xl text-[13px] hover:bg-indigo-700 hover:shadow-lg hover:shadow-indigo-500/20 transition-all font-bold active:scale-[0.98]"
                            >
                                <CheckCircle2 size={14} strokeWidth={2.5} />
                                Resolve Ticket
                            </button>
                        )}

                        <button
                            onClick={handleEscalate}
                            className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-white border border-rose-200 text-rose-600 rounded-xl text-[13px] hover:bg-rose-50 transition-all font-bold shadow-sm hover:shadow-md"
                        >
                            <AlertTriangle size={14} />
                            Escalate Issue
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default TicketSidebar;
