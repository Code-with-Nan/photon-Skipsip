import React, { useRef, useState } from 'react';
import { Camera, Clock, Loader2, ShieldAlert, Sparkles, Upload, X } from 'lucide-react';
import type { CartScanResult, Goal } from '../types';
import { formatINR, getGoalPaceStats, getNextLockedLevel } from '../data/sagaData';

interface ImpulseScannerModalProps {
  isOpen: boolean;
  goal: Goal;
  onClose: () => void;
  onBankSkippedPurchase: (amount: number, itemName: string, encouragement: string) => void;
}

export const ImpulseScannerModal: React.FC<ImpulseScannerModalProps> = ({
  isOpen,
  goal,
  onClose,
  onBankSkippedPurchase,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<CartScanResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);

  if (!isOpen) return null;

  const analyzeImageBase64 = async (dataUrl: string, mimeType: string) => {
    setPreviewUrl(dataUrl);
    setResult(null);
    setError(null);
    setLoading(true);

    try {
      const base64 = dataUrl.split(',')[1];
      const pace = getGoalPaceStats(goal);
      const nextLvl = getNextLockedLevel(goal);

      const res = await fetch('/api/ai/scan-cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: base64,
          mimeType,
          goal: {
            name: goal.name,
            targetAmount: goal.targetAmount,
            savedAmount: goal.savedAmount,
            nextLevelAmount: nextLvl ? nextLvl.thresholdAmount : goal.targetAmount,
            dailyPaceNeeded: pace.dailyPaceNeeded,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          typeof data.error === 'string' && !data.error.trim().startsWith('{')
            ? data.error
            : 'Vision scanner is temporarily busy. Please try again in a moment.'
        );
      }
      setResult(data as CartScanResult);
    } catch (err) {
      const raw = err instanceof Error ? err.message : '';
      const clean =
        raw && !raw.trim().startsWith('{')
          ? raw
          : 'Vision scanner is temporarily busy. Please try again in a moment.';
      setError(clean);
    } finally {
      setLoading(false);
    }
  };

  const handleFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('Please upload a PNG, JPG, or WEBP screenshot.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        analyzeImageBase64(reader.result, file.type);
      }
    };
    reader.readAsDataURL(file);
  };

  // Renders a genuine cart screenshot PNG on an offscreen canvas and submits it to Gemini Vision
  const runSampleScreenshotScan = (variant: 'zomato' | 'amazon') => {
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 420;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, 640, 420);

    if (variant === 'zomato') {
      ctx.fillStyle = '#E23744';
      ctx.fillRect(0, 0, 640, 74);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 28px sans-serif';
      ctx.fillText('Zomato Checkout · Late Night Cravings', 24, 46);

      ctx.fillStyle = '#18181B';
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText('Truffle Loaded Burger + Fries Combo', 24, 132);
      ctx.fillStyle = '#52525B';
      ctx.font = '18px sans-serif';
      ctx.fillText('1x Gourmet Double Smash · Cheese Fries · Delivery & GST', 24, 168);

      ctx.strokeStyle = '#E4E4E7';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(24, 210);
      ctx.lineTo(616, 210);
      ctx.stroke();

      ctx.fillStyle = '#18181B';
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText('Grand Total to Pay', 24, 260);
      ctx.fillStyle = '#E23744';
      ctx.font = 'bold 34px sans-serif';
      ctx.fillText('₹649', 510, 262);

      ctx.fillStyle = '#E23744';
      ctx.fillRect(24, 315, 592, 64);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText('Place Order · ₹649', 220, 355);
    } else {
      ctx.fillStyle = '#232F3E';
      ctx.fillRect(0, 0, 640, 74);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 26px sans-serif';
      ctx.fillText('amazon.in Shopping Cart (1 item)', 24, 46);

      ctx.fillStyle = '#F4F4F5';
      ctx.fillRect(24, 100, 130, 130);
      ctx.fillStyle = '#18181B';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText('ANC Wireless Headphones', 176, 136);
      ctx.fillStyle = '#16A34A';
      ctx.font = '16px sans-serif';
      ctx.fillText('In stock · Eligible for FREE Delivery', 176, 168);
      ctx.fillStyle = '#18181B';
      ctx.font = 'bold 30px sans-serif';
      ctx.fillText('₹2,499', 176, 212);

      ctx.fillStyle = '#FFD814';
      ctx.fillRect(24, 285, 592, 64);
      ctx.fillStyle = '#18181B';
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText('Proceed to Buy (₹2,499)', 190, 325);
    }

    const dataUrl = canvas.toDataURL('image/png');
    analyzeImageBase64(dataUrl, 'image/png');
  };

  const resetAndClose = () => {
    setPreviewUrl(null);
    setResult(null);
    setError(null);
    setLoading(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]">
      <div className="bento-card max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-3xl p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#18181B] bg-[#38BDF8]">
              <Camera className="h-5 w-5 text-[#18181B]" />
            </span>
            <div>
              <h3 className="font-display text-xl font-bold text-[#18181B]">
                Impulse-to-Goal Cart Scanner
              </h3>
              <p className="text-xs font-medium text-zinc-600">
                Upload any Amazon, Myntra, Swiggy, or Zomato screenshot
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Close scanner modal"
            className="rounded-xl border-2 border-transparent p-1.5 text-zinc-600 hover:border-[#18181B] hover:bg-zinc-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Upload Dropzone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragActive(false);
            const f = e.dataTransfer.files?.[0];
            if (f) handleFile(f);
          }}
          onClick={() => fileInputRef.current?.click()}
          className={`mt-4 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#18181B] p-6 text-center transition-colors ${
            dragActive ? 'bg-[#FEF9C3]' : 'bg-[#FFFBF5] hover:bg-[#FEF9C3]/60'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFile(f);
            }}
          />
          <Upload className="h-8 w-8 text-[#FF5A36]" />
          <p className="mt-2 font-display text-base font-bold text-[#18181B]">
            Drop your cart screenshot here, or click to browse
          </p>
          <p className="mt-0.5 text-xs text-zinc-500">
            Gemini Vision extracts the price and calculates your Saga delay
          </p>
        </div>

        {/* Quick Live Vision Demo Image Generators */}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-zinc-500">No screenshot handy? Test Vision with:</span>
          <button
            type="button"
            disabled={loading}
            onClick={() => runSampleScreenshotScan('zomato')}
            className="rounded-xl border-2 border-[#18181B] bg-[#FFEDD5] px-3 py-1 text-xs font-bold text-[#18181B] hover:bg-[#FED7AA] cursor-pointer"
          >
            Zomato ₹649 Cart PNG
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => runSampleScreenshotScan('amazon')}
            className="rounded-xl border-2 border-[#18181B] bg-[#E0F2FE] px-3 py-1 text-xs font-bold text-[#18181B] hover:bg-[#BAE6FD] cursor-pointer"
          >
            Amazon ₹2,499 Cart PNG
          </button>
        </div>

        {/* Preview + Loading + Error + Result */}
        {previewUrl && (
          <div className="mt-4 overflow-hidden rounded-2xl border-2 border-[#18181B] bg-zinc-50">
            <img
              src={previewUrl}
              alt="Uploaded impulse cart screenshot"
              className="max-h-44 w-full object-contain bg-white"
            />
          </div>
        )}

        {loading && (
          <div className="mt-4 flex items-center justify-center gap-2.5 rounded-2xl border-2 border-[#18181B] bg-[#FEF9C3] p-4 font-display text-sm font-bold text-[#18181B]">
            <Loader2 className="h-5 w-5 animate-spin text-[#FF5A36]" />
            Scanning cart &amp; calculating delay to your next level...
          </div>
        )}

        {error && (
          <div className="mt-4 flex items-center gap-2.5 rounded-2xl border-2 border-[#18181B] bg-red-100 p-4 text-sm font-semibold text-red-900">
            <ShieldAlert className="h-5 w-5 shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
        )}

        {result && (
          <div className="mt-4 rounded-2xl border-2 border-[#18181B] bg-[#FFFBF5] p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-zinc-500">
                  {result.merchant_or_category}
                </p>
                <h4 className="font-display text-lg font-bold text-[#18181B]">
                  {result.product_name}
                </h4>
              </div>
              <div className="rounded-xl border-2 border-[#18181B] bg-[#FACC15] px-3 py-1 font-num text-xl font-bold text-[#18181B]">
                {formatINR(result.price_inr)}
              </div>
            </div>

            <div className="mt-3 flex items-center gap-2.5 rounded-xl border-2 border-[#18181B] bg-[#FFEDD5] px-3.5 py-2.5">
              <Clock className="h-5 w-5 shrink-0 text-[#FF5A36]" />
              <p className="text-sm font-bold text-[#18181B]">
                Buying this delays your next{' '}
                <span className="text-[#FF5A36]">{goal.name}</span> level by{' '}
                <span className="font-num underline decoration-2">
                  {result.days_delayed} {result.days_delayed === 1 ? 'day' : 'days'}
                </span>
                !
              </p>
            </div>

            <p className="mt-3 text-sm font-medium text-zinc-700">
              “{result.sass_roast}”
            </p>
            <p className="mt-1.5 flex items-center gap-1.5 text-sm font-bold text-[#15803D]">
              <Sparkles className="h-4 w-4 shrink-0" />
              {result.encouragement}
            </p>

            <button
              type="button"
              onClick={() => {
                onBankSkippedPurchase(
                  result.price_inr,
                  result.product_name,
                  result.encouragement
                );
                resetAndClose();
              }}
              className="btn-arcade mt-4 w-full rounded-2xl bg-[#22C55E] py-3 font-display text-base font-bold text-[#18181B] cursor-pointer"
            >
              Skip Purchase &amp; Bank {formatINR(result.price_inr)} Instead
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
