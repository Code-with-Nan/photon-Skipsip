import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-2xl border-2 border-[#18181B] bg-[#FACC15] px-3.5 py-2 text-xs font-bold text-[#18181B] shadow-[3px_3px_0px_#18181B]">
      <WifiOff className="h-4 w-4" />
      Offline Mode · Local savings saved
    </div>
  );
};
