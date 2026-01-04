import { motion } from 'framer-motion';

const NeuralPulse = ({ status = "Analysing..." }) => {
    return (
        <div className="flex items-center gap-4 ml-4 py-2 animate-fadeIn">
            {/* Thinking Orb / Waveform container */}
            <div className="relative flex items-center justify-center w-8 h-8">
                {/* Core Glow */}
                <div className="absolute inset-0 bg-indigo-500/20 blur-xl rounded-full" />

                <div className="flex items-center gap-1 h-4">
                    {[0, 1, 2].map((i) => (
                        <motion.div
                            key={i}
                            className="w-1 bg-gradient-to-t from-indigo-500 to-purple-500 rounded-full"
                            animate={{
                                height: ["20%", "100%", "20%"],
                                opacity: [0.5, 1, 0.5]
                            }}
                            transition={{
                                duration: 1,
                                repeat: Infinity,
                                delay: i * 0.15,
                                ease: "easeInOut"
                            }}
                            style={{ height: '40%' }}
                        />
                    ))}
                </div>
            </div>

            {/* Status Text with typing effect */}
            <div className="flex flex-col">
                <span className="text-xs font-bold text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-purple-600 tracking-wide uppercase">
                    AI PROCCESING
                </span>
                <span className="text-[10px] text-slate-400 font-medium tracking-wider">
                    {status}
                </span>
            </div>
        </div>
    );
};

export default NeuralPulse;
