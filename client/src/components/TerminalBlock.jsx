import { useEffect, useRef, useState, useContext } from 'react';
import { io } from 'socket.io-client';
import { Terminal, Maximize2, PanelRightClose, PanelLeftClose, ChevronLeft } from 'lucide-react';
import { AuthContext } from '../context/authcontext';

const TerminalBlock = ({ onToggleMaximize, onCollapse, isCollapsed }) => {
    const { user } = useContext(AuthContext);
    const [socket, setSocket] = useState(null);
    const [history, setHistory] = useState([]);
    const [input, setInput] = useState('');
    const [connected, setConnected] = useState(false);
    const [permissionReq, setPermissionReq] = useState(null);
    const scrollRef = useRef(null);

    // Auto-scroll
    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [history]);

    // Socket Connection
    useEffect(() => {
        const token = localStorage.getItem('token');
        if (!token) return;

        // URL logic: assumes server is on same host or defined env
        // Can borrow login from api.js
        const SERVER_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

        const newSocket = io(SERVER_URL, {
            auth: { token }
        });

        newSocket.on('connect', () => {
            setConnected(true);
            addToHistory('Located Server... Connected.', 'system');
        });

        newSocket.on('disconnect', () => {
            setConnected(false);
            addToHistory('Connection lost.', 'error');
        });

        newSocket.on('terminal:data', (data) => {
            addToHistory(data, 'output');
        });

        newSocket.on('permission:ask', (data) => {
            // data: { runId, command, userId }
            setPermissionReq(data);
            addToHistory(`Requesting permission for: ${data.command}`, 'warning');
        });

        newSocket.on('agent:command_result', (data) => {
            // Optional: Handle final result if needed, but terminal:data handles stream
            if (data.error) addToHistory(`Error: ${data.error}`, 'error');
        });

        setSocket(newSocket);

        return () => {
            newSocket.disconnect();
        };
    }, []);

    const addToHistory = (text, type = 'output') => {
        setHistory(prev => [...prev, { text, type, ts: new Date() }]);
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            if (!input.trim()) return;

            if (socket) {
                // Echo local
                addToHistory(`> ${input}`, 'input');
                socket.emit('terminal:input', input);
            }
            setInput('');
        }
    };

    const handlePermission = (approved) => {
        if (!socket || !permissionReq) return;

        socket.emit(approved ? 'permission:grant' : 'permission:deny', {
            runId: permissionReq.runId,
            userId: user.id
        });

        addToHistory(approved ? 'Permission Granted.' : 'Permission Denied.', approved ? 'success' : 'error');
        setPermissionReq(null);
    };

    if (isCollapsed) {
        return (
            <div
                className="h-full bg-slate-50 border-l border-slate-200 flex flex-col items-center py-4 gap-4 cursor-pointer hover:bg-slate-100 transition-colors"
                onClick={onCollapse}
                title="Expand Terminal"
            >
                <div className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 bg-white shadow-sm ring-1 ring-slate-200">
                    <ChevronLeft size={14} />
                </div>
                <div className="writing-vertical-lr transform rotate-180 text-[10px] uppercase font-bold tracking-widest text-slate-400 select-none">
                    Terminal Output
                </div>
            </div>
        );
    }

    return (
        <div className="flex flex-col h-full bg-[#FAFAFA] text-slate-700 font-mono text-[11px] relative">
            {/* Header / Title Bar */}
            <div className="flex items-center justify-between px-3 py-2 bg-white border-b border-slate-200 select-none">
                <div className="flex items-center gap-2 group">
                    <div className="flex gap-1.5 mr-2">
                        <div className="w-2.5 h-2.5 rounded-full bg-rose-200 group-hover:bg-rose-500 transition-colors" />
                        <div className="w-2.5 h-2.5 rounded-full bg-amber-200 group-hover:bg-amber-500 transition-colors" />
                        <div className="w-2.5 h-2.5 rounded-full bg-emerald-200 group-hover:bg-emerald-500 transition-colors" />
                    </div>
                    <div className="flex items-center gap-2 text-slate-400">
                        <Terminal size={12} strokeWidth={2.5} />
                        <span className="font-bold text-[10px] uppercase tracking-widest opacity-60">sys_remote_connection</span>
                    </div>
                </div>
                <div className="flex items-center gap-4">
                    <button
                        onClick={onToggleMaximize}
                        className="text-slate-400 hover:text-indigo-600 transition-colors"
                        title="Maximize Terminal"
                    >
                        <Maximize2 size={12} />
                    </button>
                    <button
                        onClick={onCollapse}
                        className="text-slate-400 hover:text-indigo-600 transition-colors"
                        title={isCollapsed ? "Show Terminal" : "Hide Terminal"}
                    >
                        {isCollapsed ? <PanelLeftClose size={12} /> : <PanelRightClose size={12} />}
                    </button>
                    <div className="flex items-center gap-2">
                        <div className={`w-1.5 h-1.5 rounded-full shadow-[0_0_8px] ${connected ? 'bg-emerald-500 shadow-emerald-500/50' : 'bg-rose-500 shadow-rose-500/50'}`} />
                        <span className={`text-[10px] font-bold tracking-wide ${connected ? 'text-emerald-600' : 'text-rose-600'}`}>
                            {connected ? 'ONLINE' : 'DISCONNECTED'}
                        </span>
                    </div>
                </div>
            </div>

            {/* Output Area */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto p-3 space-y-0.5 scrollbar-thin scrollbar-thumb-slate-300 scrollbar-track-transparent">
                <div className="text-[9px] text-slate-400 mb-2 select-none">
                    Last login: {new Date().toLocaleString()} on ttys001
                </div>
                {history.map((line, idx) => (
                    <div key={idx} className={`${line.type === 'input' ? 'text-indigo-600 font-bold mt-1' :
                        line.type === 'error' ? 'text-rose-600 bg-rose-50 border-l-2 border-rose-400 pl-2 py-0.5' :
                            line.type === 'warning' ? 'text-amber-600 bg-amber-50 border-l-2 border-amber-400 pl-2 py-0.5' :
                                line.type === 'success' ? 'text-emerald-600' :
                                    line.type === 'system' ? 'text-slate-400 italic text-[10px] py-0.5' :
                                        'text-slate-700'
                        } whitespace-pre-wrap break-all leading-snug font-medium text-[11px] font-mono tracking-tight`}>
                        {line.type === 'input' && <span className="text-slate-400 mr-2">$</span>}
                        {line.text}
                    </div>
                ))}
            </div>

            {/* Permission Modal / Overlay */}
            {/* Permission Modal / Overlay */}
            {permissionReq && (
                <div className="absolute inset-0 z-20 bg-white/60 backdrop-blur-sm flex items-center justify-center p-6">
                    <div className="bg-white border border-amber-200 rounded-xl shadow-[0_10px_40px_-10px] shadow-amber-900/10 max-w-sm w-full animate-in fade-in zoom-in duration-300 relative overflow-hidden group ring-1 ring-slate-100">

                        {/* Decorative Top Line */}
                        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-500 to-yellow-400" />

                        <div className="p-6">
                            <h4 className="text-amber-600 font-bold mb-2 flex items-center gap-2 text-sm uppercase tracking-wide">
                                <span className="w-2 h-2 bg-amber-500 rounded-full animate-pulse shadow-[0_0_10px] shadow-amber-500/50" />
                                Execution Request
                            </h4>
                            <p className="text-slate-500 text-xs mb-5 leading-relaxed font-medium">
                                The remote agent is requesting permission to execute a command on the host machine.
                            </p>

                            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 mb-5 font-mono text-xs shadow-inner">
                                <div className="text-slate-400 mb-1 text-[10px] font-bold uppercase tracking-wider">Command:</div>
                                <code className="text-indigo-600 block break-all font-semibold">
                                    {permissionReq.command}
                                </code>
                            </div>

                            <div className="flex gap-3 justify-end">
                                <button
                                    onClick={() => handlePermission(false)}
                                    className="px-4 py-2 text-xs font-bold text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg border border-transparent transition-all"
                                >
                                    ABORT
                                </button>
                                <button
                                    onClick={() => handlePermission(true)}
                                    className="px-4 py-2 text-xs font-bold bg-amber-500 text-white hover:bg-amber-600 rounded-lg shadow-md shadow-amber-500/20 transition-all hover:scale-105 active:scale-95"
                                >
                                    AUTHORIZE
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Input Area */}
            <div className="p-2 bg-white border-t border-slate-200 flex items-center gap-2">
                <span className="text-indigo-500 select-none animate-pulse text-xs">❯</span>
                <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    className="flex-1 bg-transparent border-none outline-none text-slate-700 placeholder:text-slate-400 font-mono text-[11px] font-medium"
                    placeholder="Execute remote command..."
                    autoComplete="off"
                    autoFocus
                />
            </div>
        </div>
    );
};

export default TerminalBlock;
