import { Clock, ChevronRight } from 'lucide-react';

interface MatchCardProps {
  prediction: any;
  isExpanded: boolean;
  onToggle: () => void;
  formatTime: (datetime: string) => string;
  formatDate: (datetime: string) => string;
  getTeamNameSize: (name: string) => string;
  translateReason: (reason: string) => string;
}

export default function MatchCard({
  prediction: pred,
  isExpanded,
  onToggle,
  formatTime,
  formatDate,
  getTeamNameSize,
  translateReason
}: MatchCardProps) {
  const time = formatTime(pred.datetime);
  const date = formatDate(pred.datetime);

  return (
    <div className="bg-gradient-to-br from-[#13111C] to-[#0D0B14] rounded-3xl overflow-hidden border border-[#8B5CF6]/20 hover:border-[#8B5CF6]/40 transition-all duration-300">
      {/* Match Row */}
      <div
        onClick={onToggle}
        className="p-4 flex items-center gap-3 cursor-pointer"
      >
        {/* Time */}
        <div className="flex flex-col items-center justify-center min-w-[52px] flex-shrink-0">
          <Clock className="w-3.5 h-3.5 text-[#8B5CF6] mb-0.5" strokeWidth={2} />
          <div className="text-white font-bold text-sm leading-none">{time}</div>
          <div className="text-gray-500 text-[9px] leading-tight mt-1">{date}</div>
        </div>

        {/* Teams */}
        <div className="flex-1 flex items-center justify-center gap-4 min-w-0">
          <span className={`text-white ${getTeamNameSize(pred.home_team)} font-medium whitespace-nowrap truncate max-w-[40%] text-right`}>
            {pred.home_team}
          </span>
          <span className="text-gray-600 text-xs font-medium flex-shrink-0">-</span>
          <span className={`text-white ${getTeamNameSize(pred.away_team)} font-medium whitespace-nowrap truncate max-w-[40%] text-left`}>
            {pred.away_team}
          </span>
        </div>

        {/* Arrow */}
        <div className="w-7 h-7 bg-[#8B5CF6]/10 rounded-full flex items-center justify-center flex-shrink-0">
          <ChevronRight
            className={`w-3.5 h-3.5 text-[#8B5CF6] transition-transform duration-200 ${
              isExpanded ? 'rotate-90' : ''
            }`}
            strokeWidth={2.5}
          />
        </div>
      </div>

      {/* Expanded Details */}
      {isExpanded && (
        <div className="border-t border-[#8B5CF6]/10 bg-black/20 px-4 py-4 space-y-4">
          <div className="flex items-center justify-between gap-3 mb-1">
            <span className="text-purple-300 text-sm font-bold">{pred.league}</span>
            <div className="px-3 py-1.5 bg-gradient-to-r from-green-500/20 to-emerald-500/20 border border-green-500/40 rounded-lg flex-shrink-0">
              <span className="text-green-400 text-sm font-bold">%{pred.probability}</span>
            </div>
          </div>

          {pred.reasons.length > 0 && (
            <div>
              <div className="text-[11px] text-gray-400 mb-2 font-medium">Neden Alt 2.5 Gol Tahmini?</div>
              <div className="space-y-1.5">
                {pred.reasons.slice(0, 5).map((reason: string, idx: number) => (
                  <div key={idx} className="flex items-start gap-2 text-[11px] text-gray-400 leading-relaxed">
                    <span className="text-gray-600 mt-0.5">•</span>
                    <span>{translateReason(reason)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
