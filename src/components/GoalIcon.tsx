import React from 'react';
import { Laptop, Waves, ShieldCheck, Bike, Camera, Plane, Sparkles } from 'lucide-react';
import type { GoalIconKey } from '../types';

export const GoalIcon: React.FC<{ icon: GoalIconKey; className?: string }> = ({
  icon,
  className = 'h-4 w-4',
}) => {
  switch (icon) {
    case 'laptop':
      return <Laptop className={className} />;
    case 'surf':
      return <Waves className={className} />;
    case 'shield':
      return <ShieldCheck className={className} />;
    case 'bike':
      return <Bike className={className} />;
    case 'camera':
      return <Camera className={className} />;
    case 'flight':
      return <Plane className={className} />;
    default:
      return <Sparkles className={className} />;
  }
};
