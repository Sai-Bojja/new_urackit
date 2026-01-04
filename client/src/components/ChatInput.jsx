import { useRef, useState } from 'react';
import EmojiPicker from 'emoji-picker-react';
import { Send, Loader2, Paperclip, Smile, Zap } from 'lucide-react';

const ChatInput = ({
    newMessage,
    setNewMessage,
    handleSend,
    sending,
    uploading,
    handleFileUpload,
    isClosed
}) => {
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const fileInputRef = useRef(null);

    const onEmojiClick = (emojiObject) => {
        setNewMessage(prev => prev + emojiObject.emoji);
        setShowEmojiPicker(false);
    };

    const handleQuickAction = (action) => {
        setNewMessage(action);
    };

    return (
        <div className="p-3 bg-white/90 border-t border-slate-100 backdrop-blur-md relative z-20">
            <div className="max-w-4xl mx-auto space-y-2">
                {/* Quick Actions (Floating above input) */}
                <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide mask-gradient-right">
                    {['My screen is flickering', 'Request for human agent', 'Resolve ticket'].map((action) => (
                        <button
                            key={action}
                            onClick={() => handleQuickAction(action)}
                            className="flex-shrink-0 px-2.5 py-1 bg-indigo-50 text-indigo-700 text-[10px] font-bold uppercase tracking-wide rounded-lg border border-indigo-100 hover:bg-indigo-100 hover:border-indigo-200 transition-all active:scale-95 flex items-center gap-1.5 shadow-sm"
                        >
                            <Zap size={10} className="fill-current" />
                            {action}
                        </button>
                    ))}
                </div>

                {/* Input Bar */}
                <form onSubmit={handleSend} className="relative flex items-end gap-2 group">
                    <input
                        type="file"
                        ref={fileInputRef}
                        className="hidden"
                        accept="image/*"
                        onChange={handleFileUpload}
                    />

                    <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={uploading}
                        className="p-3 mb-1 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all duration-300 relative border border-transparent"
                    >
                        {uploading ? <Loader2 size={20} className="animate-spin text-indigo-500" /> : <Paperclip size={20} />}
                    </button>

                    <div className="flex-1 relative shadow-sm group-focus-within:shadow-md transition-shadow duration-300 rounded-2xl bg-slate-50 border border-slate-200 focus-within:border-indigo-300 focus-within:ring-4 focus-within:ring-indigo-100">
                        <input
                            type="text"
                            value={newMessage}
                            onChange={(e) => setNewMessage(e.target.value)}
                            placeholder="Type your message..."
                            className="w-full bg-transparent border-0 rounded-2xl pl-5 pr-12 py-3 focus:ring-0 text-slate-800 placeholder:text-slate-400 transition-all font-medium text-[13px]"
                            disabled={sending || isClosed}
                        />
                        <button
                            type="button"
                            onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                            className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-amber-500 transition-colors hover:scale-110 active:scale-90 transform duration-200"
                        >
                            <Smile size={20} strokeWidth={2} />
                        </button>

                        {/* Emoji Picker Popover */}
                        {showEmojiPicker && (
                            <div className="absolute bottom-full right-0 mb-4 z-50 shadow-2xl shadow-indigo-900/10 rounded-2xl border border-slate-100 overflow-hidden animation-slide-up">
                                <div className="fixed inset-0 z-40" onClick={() => setShowEmojiPicker(false)}></div>
                                <div className="relative z-50">
                                    <EmojiPicker
                                        onEmojiClick={onEmojiClick}
                                        width={320}
                                        height={400}
                                        lazyLoadEmojis={true}
                                        previewConfig={{ showPreview: false }}
                                        theme="light"
                                        skinTonesDisabled
                                        searchDisabled={false}
                                    />
                                </div>
                            </div>
                        )}
                    </div>

                    <button
                        type="submit"
                        disabled={sending || !newMessage.trim() || isClosed}
                        className={`p-3 mb-0 rounded-2xl transition-all duration-300 flex items-center justify-center shadow-lg ${sending || !newMessage.trim() || isClosed
                            ? 'bg-slate-100 text-slate-400 cursor-not-allowed shadow-none'
                            : 'bg-indigo-600 text-white hover:bg-indigo-700 hover:shadow-indigo-500/20 hover:scale-105 active:scale-95'
                            }`}
                    >
                        {sending ? <Loader2 size={20} className="animate-spin" /> : <Send size={20} strokeWidth={2.5} />}
                    </button>
                </form>
            </div>
        </div>
    );
};

export default ChatInput;
