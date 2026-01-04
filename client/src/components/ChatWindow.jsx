import { useRef, useEffect, useState } from 'react';
import ChatBubble from './ChatBubble';
import { Monitor, Loader2, User, MoreHorizontal, Maximize2, ChevronLeft, ChevronRight } from 'lucide-react';
import TerminalBlock from './TerminalBlock';
import ChatInput from './ChatInput';
import NeuralPulse from './NeuralPulse';


const ChatWindow = ({ ticket, messages, sending, inputProps }) => {
    const scrollRef = useRef(null);

    // Auto-scroll
    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [messages, sending]);

    // State for horizontal split (width percentage of Chat Pane)
    const [chatWidth, setChatWidth] = useState(65);
    const isDragging = useRef(false);
    const containerRef = useRef(null);

    const handleMouseDown = () => {
        isDragging.current = true;
        document.body.style.cursor = 'col-resize';
        document.body.style.userSelect = 'none';
    };

    useEffect(() => {
        const handleMouseUp = () => {
            isDragging.current = false;
            document.body.style.cursor = 'default';
            document.body.style.userSelect = 'auto';
        };

        const handleMouseMove = (e) => {
            if (!isDragging.current || !containerRef.current) return;

            const containerRect = containerRef.current.getBoundingClientRect();
            // Calculate percentage based on X position relative to container width
            const newWidth = ((e.clientX - containerRect.left) / containerRect.width) * 100;

            if (newWidth > 30 && newWidth < 85) {
                setChatWidth(newWidth);
            }
        };

        document.addEventListener('mouseup', handleMouseUp);
        document.addEventListener('mousemove', handleMouseMove);

        return () => {
            document.removeEventListener('mouseup', handleMouseUp);
            document.removeEventListener('mousemove', handleMouseMove);
        };
    }, []);


    const toggleChatMaximize = () => {
        setChatWidth(prev => prev > 80 ? 50 : 95);
    }

    return (
        <div ref={containerRef} className="flex-1 overflow-hidden flex flex-row h-full relative bg-transparent p-0 gap-0 font-sans">
            {/* Chat Pane (Left) */}
            <div
                style={{ width: `${chatWidth}%` }}
                className="flex flex-col h-full overflow-hidden bg-white transition-all duration-300 ease-in-out relative z-10"
            >
                {/* Modern Light Header */}
                <div className="px-5 py-3 flex items-center justify-between border-b border-slate-100 bg-white/90 sticky top-0 z-20 backdrop-blur-md shrink-0">
                    <div className="flex items-center gap-4">
                        <div className="relative">
                            <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600 shadow-sm border border-indigo-100">
                                <Monitor size={20} strokeWidth={2.5} />
                            </div>
                            <span className="absolute -bottom-1 -right-1 flex h-3 w-3">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500 ring-2 ring-white"></span>
                            </span>
                        </div>
                        <div>
                            <h2 className="text-[13px] font-bold text-slate-800 tracking-tight flex items-center gap-2">
                                Support Agent
                            </h2>
                            <div className="flex items-center gap-2 text-[11px] text-slate-400 font-medium">
                                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
                                <span>AI Powered</span>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-1">
                        <button
                            onClick={toggleChatMaximize}
                            className="p-1.5 hover:bg-slate-50 rounded-lg text-slate-400 hover:text-indigo-600 transition-colors"
                            title={chatWidth > 80 ? "Restore" : "Maximize Chat"}
                        >
                            <Maximize2 size={16} />
                        </button>
                        <button className="p-1.5 hover:bg-slate-50 rounded-lg text-slate-400 hover:text-indigo-600 transition-colors">
                            <MoreHorizontal size={16} />
                        </button>
                    </div>
                </div>

                {/* Messages Area */}
                <div className="flex-1 overflow-y-auto p-4 sm:p-6 scrollbar-thin scrollbar-thumb-slate-200 scrollbar-track-transparent">
                    <div className="max-w-4xl mx-auto space-y-8 pb-4">
                        {messages.length === 0 && (
                            <div className="text-center py-20 opacity-60">
                                <div className="w-24 h-24 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6 ring-1 ring-inset ring-slate-100">
                                    <Monitor className="text-slate-300" size={40} />
                                </div>
                                <h3 className="text-slate-800 font-semibold mb-2">How can I help you today?</h3>
                                <p className="text-slate-500 text-sm max-w-xs mx-auto leading-relaxed">
                                    I can diagnose system issues, run diagnostics, and assist with general troubleshooting.
                                </p>
                            </div>
                        )}

                        {messages.map((msg, idx) => (
                            <ChatBubble
                                key={idx}
                                message={msg}
                                isUser={!!msg.sender_contact_id}
                            />
                        ))}

                        {sending && <NeuralPulse />}
                        <div ref={scrollRef} />
                    </div>
                </div>

                {/* Integrated Input Area (Bottom of Chat Pane) */}
                <ChatInput {...inputProps} />

            </div>

            {/* Vertical Resizer Handle */}
            <div
                className="w-1.5 hover:w-2 h-full bg-slate-50 border-x border-slate-100 hover:bg-slate-100 transition-all cursor-col-resize flex justify-center items-center z-50 group outline-none shrink-0"
                onMouseDown={handleMouseDown}
            >
                <div className="h-10 w-1 bg-slate-300 rounded-full group-hover:bg-indigo-400 transition-colors" />
            </div>

            {/* Terminal Pane (Right) */}
            <div
                style={{ width: `${100 - chatWidth}%` }}
                className="flex flex-col h-full overflow-hidden bg-[#FAFAFA] transition-all duration-300 ease-in-out relative z-0"
            >
                <TerminalBlock
                    onToggleMaximize={() => setChatWidth(prev => prev < 30 ? 65 : 15)}
                    onCollapse={() => setChatWidth(prev => prev > 90 ? 65 : 96)}
                    isCollapsed={chatWidth > 90}
                />
            </div>
        </div>
    );
};

export default ChatWindow;
