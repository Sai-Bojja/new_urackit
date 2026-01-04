import { Bot, User, AlertCircle, FileText, ChevronDown, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useState } from 'react';

const CollapsibleCodeBlock = ({ children, isUser }) => {
    const [isExpanded, setIsExpanded] = useState(false);
    const content = String(children).replace(/\n$/, '');
    const lineCount = content.split('\n').length;

    // If it's short, just show it inline-ish (or always collapsed? Let's say short is always visible if < 3 lines?)
    // Actually request was "collapsible by default". 

    return (
        <div className={`my-3 overflow-hidden rounded-lg border ${isUser ? 'bg-indigo-700/50 border-indigo-400/30' : 'bg-slate-50 border-slate-200'}`}>
            <div
                onClick={() => setIsExpanded(!isExpanded)}
                className={`flex items-center justify-between px-3 py-2 cursor-pointer hover:bg-black/5 transition-colors ${isExpanded ? 'border-b border-inherit' : ''}`}
            >
                <span className={`text-[10px] font-mono flex items-center gap-2 uppercase tracking-wider font-bold ${isUser ? 'text-indigo-200' : 'text-slate-500'}`}>
                    <FileText size={12} />
                    {isExpanded ? 'Output' : `Output (${lineCount} lines)`}
                </span>
                {isExpanded ? <ChevronDown size={14} className="opacity-50" /> : <ChevronRight size={14} className="opacity-50" />}
            </div>

            <AnimatePresence initial={false}>
                {isExpanded && (
                    <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: "auto" }}
                        exit={{ height: 0 }}
                        transition={{ duration: 0.2 }}
                    >
                        <code className={`block p-3 overflow-x-auto font-mono text-[11px] leading-relaxed whitespace-pre scrollbar-thin scrollbar-thumb-slate-300 scrollbar-track-transparent ${isUser ? 'text-indigo-100 bg-indigo-900/20' : 'text-slate-600 bg-white'
                            }`}>
                            {content}
                        </code>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

const ChatBubble = ({ message, isUser }) => {

    // 1. Handle "System Events" (like Escalations)
    if (message.message_type === 'event') {
        return (
            <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex justify-center my-6"
            >
                <div className="bg-amber-50 text-amber-900 border border-amber-200 text-xs font-bold px-4 py-1.5 rounded-full flex items-center shadow-sm">
                    <AlertCircle size={14} className="mr-2 flex-shrink-0 mt-0.5 text-amber-600" />
                    <div className="text-xs">
                        <ReactMarkdown
                            remarkPlugins={[remarkGfm]}
                            components={{
                                p: ({ node, ...props }) => <p className="mb-0" {...props} />,
                                strong: ({ node, ...props }) => <strong className="font-bold text-amber-950" {...props} />,
                                code: ({ node, ...props }) => <code className="bg-amber-100 px-1 rounded font-mono text-amber-800" {...props} />
                            }}
                        >
                            {message.content}
                        </ReactMarkdown>
                    </div>
                </div>
            </motion.div>
        );
    }

    // 2. Handle Normal Chat Messages
    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.98, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className={`flex w-full ${isUser ? 'justify-end' : 'justify-start'}`}
        >
            {/* Avatar for AI */}
            {!isUser && (
                <div className="flex-shrink-0 mr-4 mt-1">
                    <div className="w-8 h-8 rounded-xl bg-white flex items-center justify-center text-indigo-600 shadow-sm border border-slate-100">
                        <Bot size={16} strokeWidth={2.5} />
                    </div>
                </div>
            )}

            <div className={`max-w-[85%] group relative transition-all duration-200 ${isUser
                ? 'shadow-sm shadow-indigo-500/20'
                : 'shadow-sm'
                }`}>

                <div className={`px-6 py-5 ${isUser
                    ? 'bg-indigo-600 text-white rounded-2xl rounded-tr-sm'
                    : 'bg-white border border-slate-100 text-slate-700 rounded-2xl rounded-tl-sm'
                    }`}>

                    {/* AI Label */}
                    {!isUser && (
                        <div className="text-[10px] uppercase font-bold text-slate-400 mb-3 tracking-widest flex items-center gap-2 select-none">
                            <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" /> AI Assistant
                        </div>
                    )}

                    {/* Message Content */}
                    {message.message_type === 'image' || message.content.startsWith('![Image]') ? (
                        <div className="mb-0 -mx-1 -mt-1">
                            <img
                                src={message.content.match(/\((.*?)\)/)?.[1] || message.content}
                                alt="Attachment"
                                className="rounded-xl w-full max-h-72 object-cover cursor-pointer hover:shadow-md transition-shadow border border-slate-200"
                                onClick={() => window.open(message.content.match(/\((.*?)\)/)?.[1] || message.content, '_blank')}
                            />
                        </div>
                    ) : (
                        <div className={`text-[13px] leading-relaxed ${isUser ? 'text-indigo-50' : 'text-slate-600'} font-medium tracking-wide`}>
                            <ReactMarkdown
                                remarkPlugins={[remarkGfm]}
                                components={{
                                    p: ({ node, ...props }) => <p className="mb-3 last:mb-0" {...props} />,
                                    ul: ({ node, ...props }) => <ul className="list-disc pl-5 mb-3 space-y-1 marker:text-slate-400" {...props} />,
                                    ol: ({ node, ...props }) => <ol className="list-decimal pl-5 mb-3 space-y-1 marker:text-slate-400" {...props} />,
                                    a: ({ node, ...props }) => <a className={`underline hover:decoration-2 underline-offset-2 ${isUser ? 'decoration-indigo-300 text-white' : 'decoration-indigo-300 text-indigo-600'}`} target="_blank" rel="noopener noreferrer" {...props} />,
                                    strong: ({ node, ...props }) => <strong className={`font-bold ${isUser ? 'text-white' : 'text-slate-900'}`} {...props} />,
                                    code: ({ node, inline, className, children, ...props }) => {
                                        if (inline) {
                                            return (
                                                <code className={`px-1.5 py-0.5 rounded font-mono text-xs border ${isUser ? 'bg-indigo-800/30 border-indigo-400/30 text-indigo-100' : 'bg-slate-50 text-slate-700 border-slate-200'}`} {...props}>
                                                    {children}
                                                </code>
                                            );
                                        }
                                        return <CollapsibleCodeBlock isUser={isUser}>{children}</CollapsibleCodeBlock>;
                                    },
                                    blockquote: ({ node, ...props }) => <blockquote className={`border-l-4 pl-4 italic my-3 ${isUser ? 'border-white/30 text-indigo-100' : 'border-indigo-500/30 text-slate-500'}`} {...props} />,
                                }}
                            >
                                {message.content}
                            </ReactMarkdown>
                        </div>
                    )}
                </div>

                {/* Timestamp */}
                <div className={`absolute -bottom-5 text-[10px] font-medium text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity ${isUser ? 'right-0' : 'left-0'}`}>
                    {new Date(message.message_time || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
            </div>

            {/* Avatar for User */}
            {isUser && (
                <div className="flex-shrink-0 ml-4 mt-1">
                    <div className="w-8 h-8 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600 shadow-sm ring-1 ring-indigo-100">
                        <User size={16} strokeWidth={2.5} />
                    </div>
                </div>
            )}
        </motion.div>
    );
};

export default ChatBubble;