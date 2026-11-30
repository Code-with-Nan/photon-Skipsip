import React, { useEffect, useState } from 'react';
import { Check, Pencil, Plus, RotateCcw, Target, Trash2, X } from 'lucide-react';
import type { Goal, GoalIconKey } from '../types';
import { formatINR } from '../data/sagaData';
import { GoalIcon } from './GoalIcon';

export type GoalModalTab = 'create' | 'edit' | 'manage';

interface GoalManagerModalProps {
  isOpen: boolean;
  initialTab?: GoalModalTab;
  goals: Goal[];
  activeGoal: Goal;
  mode: 'demo' | 'guest';
  onClose: () => void;
  onCreateGoal: (goal: Goal) => void;
  onUpdateGoal: (goal: Goal) => void;
  onDeleteGoal: (goalId: string) => void;
  onSelectGoal: (goalId: string) => void;
  onSwitchToDemo: () => void;
  onSwitchToGuest: () => void;
}

const ICON_OPTIONS: { key: GoalIconKey; label: string }[] = [
  { key: 'laptop', label: 'Tech' },
  { key: 'surf', label: 'Trip' },
  { key: 'shield', label: 'Stash' },
  { key: 'bike', label: 'Ride' },
  { key: 'camera', label: 'Gear' },
  { key: 'flight', label: 'Flight' },
  { key: 'sparkles', label: 'Dream' },
];

export const GoalManagerModal: React.FC<GoalManagerModalProps> = ({
  isOpen,
  initialTab = 'create',
  goals,
  activeGoal,
  mode,
  onClose,
  onCreateGoal,
  onUpdateGoal,
  onDeleteGoal,
  onSelectGoal,
  onSwitchToDemo,
  onSwitchToGuest,
}) => {
  const [tab, setTab] = useState<GoalModalTab>(initialTab);

  // Create form state
  const [name, setName] = useState('');
  const [targetAmount, setTargetAmount] = useState('25000');
  const [savedAmount, setSavedAmount] = useState('0');
  const [targetDate, setTargetDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 45);
    return d.toISOString().split('T')[0];
  });
  const [icon, setIcon] = useState<GoalIconKey>('sparkles');

  // Edit active goal form state
  const [editName, setEditName] = useState(activeGoal.name);
  const [editTarget, setEditTarget] = useState(String(activeGoal.targetAmount));
  const [editSaved, setEditSaved] = useState(String(activeGoal.savedAmount));
  const [editDate, setEditDate] = useState(activeGoal.targetDate);
  const [editIcon, setEditIcon] = useState<GoalIconKey>(activeGoal.icon);

  useEffect(() => {
    if (isOpen) {
      setTab(initialTab);
      setEditName(activeGoal.name);
      setEditTarget(String(activeGoal.targetAmount));
      setEditSaved(String(activeGoal.savedAmount));
      setEditDate(activeGoal.targetDate);
      setEditIcon(activeGoal.icon);
    }
  }, [isOpen, initialTab, activeGoal]);

  if (!isOpen) return null;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const numericTarget = Number(targetAmount);
    const numericSaved = Math.max(0, Number(savedAmount) || 0);
    if (!name.trim() || !numericTarget || numericTarget <= 0) return;

    const newGoal: Goal = {
      id: `goal-${Date.now()}`,
      name: name.trim(),
      targetAmount: Math.round(numericTarget),
      savedAmount: Math.round(numericSaved),
      targetDate,
      createdAt: new Date().toISOString(),
      icon,
      color: '#FF5A36',
    };
    onCreateGoal(newGoal);
    setName('');
    setTargetAmount('25000');
    setSavedAmount('0');
    setIcon('sparkles');
    onClose();
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericTarget = Number(editTarget);
    const numericSaved = Math.max(0, Number(editSaved) || 0);
    if (!editName.trim() || !numericTarget || numericTarget <= 0) return;

    onUpdateGoal({
      ...activeGoal,
      name: editName.trim(),
      targetAmount: Math.round(numericTarget),
      savedAmount: Math.round(numericSaved),
      targetDate: editDate,
      icon: editIcon,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]">
      <div className="bento-card max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl p-5 sm:p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border-2 border-[#18181B] bg-[#FF5A36] text-white">
              <Target className="h-4 w-4" />
            </span>
            <h3 className="font-display text-xl font-bold text-[#18181B]">
              {tab === 'create'
                ? 'Create New Goal'
                : tab === 'edit'
                ? `Edit ${activeGoal.name}`
                : 'Goals & Modes'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close goal manager"
            className="rounded-xl p-1.5 text-zinc-600 hover:bg-zinc-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Clean 3-Tab Switcher */}
        <div className="mt-4 grid grid-cols-3 gap-1.5 rounded-2xl border-2 border-[#18181B] bg-[#FFFBF5] p-1">
          <button
            type="button"
            onClick={() => setTab('create')}
            className={`inline-flex items-center justify-center gap-1 rounded-xl py-2 text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
              tab === 'create'
                ? 'bg-[#FF5A36] text-white border border-[#18181B]'
                : 'text-zinc-700 hover:bg-[#FEF9C3]'
            }`}
          >
            <Plus className="h-3.5 w-3.5" />
            New Goal
          </button>
          <button
            type="button"
            onClick={() => setTab('edit')}
            className={`inline-flex items-center justify-center gap-1 rounded-xl py-2 text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
              tab === 'edit'
                ? 'bg-[#FACC15] text-[#18181B] border border-[#18181B]'
                : 'text-zinc-700 hover:bg-[#FEF9C3]'
            }`}
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit Active
          </button>
          <button
            type="button"
            onClick={() => setTab('manage')}
            className={`inline-flex items-center justify-center gap-1 rounded-xl py-2 text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
              tab === 'manage'
                ? 'bg-[#18181B] text-white'
                : 'text-zinc-700 hover:bg-[#FEF9C3]'
            }`}
          >
            All ({goals.length})
          </button>
        </div>

        {/* TAB 1: CREATE NEW GOAL */}
        {tab === 'create' && (
          <form onSubmit={handleCreate} className="mt-4 space-y-3.5">
            <div>
              <label className="block text-xs font-bold text-zinc-700">Goal Title</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Sony PS5, Japan Flight, or Bike Gear"
                className="mt-1 h-11 w-full rounded-xl border-2 border-[#18181B] bg-[#FFFBF5] px-3 text-sm font-medium focus:bg-white focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-zinc-700">Target Amount (₹)</label>
                <input
                  type="number"
                  required
                  min={100}
                  value={targetAmount}
                  onChange={(e) => setTargetAmount(e.target.value)}
                  className="mt-1 h-11 w-full rounded-xl border-2 border-[#18181B] bg-[#FFFBF5] px-3 font-num text-sm font-bold focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-700">Current Saved (₹)</label>
                <input
                  type="number"
                  required
                  min={0}
                  value={savedAmount}
                  onChange={(e) => setSavedAmount(e.target.value)}
                  className="mt-1 h-11 w-full rounded-xl border-2 border-[#18181B] bg-[#FFFBF5] px-3 font-num text-sm font-bold focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-700">Target Date</label>
              <input
                type="date"
                required
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="mt-1 h-11 w-full rounded-xl border-2 border-[#18181B] bg-[#FFFBF5] px-3 text-sm font-medium focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-700">Category &amp; Icon</label>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {ICON_OPTIONS.map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setIcon(opt.key)}
                    className={`inline-flex items-center gap-1.5 rounded-xl border-2 px-3 py-1.5 text-xs font-bold cursor-pointer ${
                      icon === opt.key
                        ? 'border-[#18181B] bg-[#FF5A36] text-white'
                        : 'border-zinc-300 bg-white text-zinc-700 hover:border-[#18181B]'
                    }`}
                  >
                    <GoalIcon icon={opt.key} className="h-3.5 w-3.5" />
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="btn-arcade flex w-full items-center justify-center gap-1.5 rounded-2xl bg-[#22C55E] py-3 font-display text-sm font-bold text-[#18181B] cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Create Goal &amp; Switch to Saga
            </button>
          </form>
        )}

        {/* TAB 2: EDIT ACTIVE GOAL */}
        {tab === 'edit' && (
          <form onSubmit={handleEditSubmit} className="mt-4 space-y-3.5">
            <div>
              <label className="block text-xs font-bold text-zinc-700">Goal Title</label>
              <input
                type="text"
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="mt-1 h-11 w-full rounded-xl border-2 border-[#18181B] bg-[#FFFBF5] px-3 text-sm font-medium focus:bg-white focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-zinc-700">Saved Amount (₹)</label>
                <input
                  type="number"
                  required
                  min={0}
                  value={editSaved}
                  onChange={(e) => setEditSaved(e.target.value)}
                  className="mt-1 h-11 w-full rounded-xl border-2 border-[#18181B] bg-[#FEF9C3]/50 px-3 font-num text-sm font-bold focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-700">Target Amount (₹)</label>
                <input
                  type="number"
                  required
                  min={100}
                  value={editTarget}
                  onChange={(e) => setEditTarget(e.target.value)}
                  className="mt-1 h-11 w-full rounded-xl border-2 border-[#18181B] bg-[#FFFBF5] px-3 font-num text-sm font-bold focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-700">Target Date</label>
              <input
                type="date"
                required
                value={editDate}
                onChange={(e) => setEditDate(e.target.value)}
                className="mt-1 h-11 w-full rounded-xl border-2 border-[#18181B] bg-[#FFFBF5] px-3 text-sm font-medium focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-700">Category &amp; Icon</label>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {ICON_OPTIONS.map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setEditIcon(opt.key)}
                    className={`inline-flex items-center gap-1.5 rounded-xl border-2 px-3 py-1.5 text-xs font-bold cursor-pointer ${
                      editIcon === opt.key
                        ? 'border-[#18181B] bg-[#FF5A36] text-white'
                        : 'border-zinc-300 bg-white text-zinc-700 hover:border-[#18181B]'
                    }`}
                  >
                    <GoalIcon icon={opt.key} className="h-3.5 w-3.5" />
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="btn-arcade flex w-full items-center justify-center gap-1.5 rounded-2xl bg-[#FACC15] py-3 font-display text-sm font-bold text-[#18181B] cursor-pointer"
            >
              <Check className="h-4 w-4" />
              Save Changes &amp; Update Saga
            </button>
          </form>
        )}

        {/* TAB 3: ALL GOALS & MODE SWITCHER */}
        {tab === 'manage' && (
          <div className="mt-4 space-y-4">
            <div className="rounded-2xl border-2 border-[#18181B] bg-[#FFFBF5] p-3.5">
              <p className="text-xs font-bold text-zinc-500">
                Active Workspace Mode:{' '}
                <span className="text-[#18181B]">
                  {mode === 'demo' ? 'Judge Demo Mode' : 'Guest Mode (Local Persistent)'}
                </span>
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onSwitchToDemo();
                    onClose();
                  }}
                  className="btn-arcade inline-flex items-center gap-1.5 rounded-xl bg-[#FACC15] px-3.5 py-2 text-xs font-bold text-[#18181B] cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset Judge Demo Mode
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSwitchToGuest();
                    onClose();
                  }}
                  className="btn-arcade inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-[#18181B] cursor-pointer"
                >
                  Start Fresh Guest Profile
                </button>
              </div>
            </div>

            <div>
              <h4 className="font-display text-sm font-bold text-[#18181B]">
                Your Savings Goals ({goals.length})
              </h4>
              <div className="mt-2 space-y-2">
                {goals.map((g) => (
                  <div
                    key={g.id}
                    className={`flex items-center justify-between gap-2 rounded-2xl border-2 border-[#18181B] px-3.5 py-2.5 ${
                      g.id === activeGoal.id ? 'bg-[#FEF9C3]' : 'bg-white'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onSelectGoal(g.id);
                        onClose();
                      }}
                      className="flex flex-1 items-center gap-2.5 text-left cursor-pointer"
                    >
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#18181B] bg-[#FFFBF5]">
                        <GoalIcon icon={g.icon} className="h-4 w-4 text-[#FF5A36]" />
                      </span>
                      <div>
                        <p className="font-display text-sm font-bold text-[#18181B]">{g.name}</p>
                        <p className="font-num text-xs font-semibold text-zinc-600">
                          {formatINR(g.savedAmount)} / {formatINR(g.targetAmount)}
                        </p>
                      </div>
                    </button>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectGoal(g.id);
                          setTab('edit');
                        }}
                        aria-label={`Edit ${g.name}`}
                        className="rounded-lg p-1.5 text-zinc-600 hover:bg-zinc-100 cursor-pointer"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      {goals.length > 1 && (
                        <button
                          type="button"
                          onClick={() => onDeleteGoal(g.id)}
                          aria-label={`Delete ${g.name}`}
                          className="rounded-lg p-1.5 text-zinc-500 hover:bg-red-100 hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
