import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Camera,
  Image as ImageIcon,
  Loader2,
  RefreshCw,
  Send,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { useAuroraHealth } from '../../context/AuroraHealthContext';
import type {
  AiDoctorImagePayload,
  AiDoctorMessage,
} from '../../types/auroraHealth';

const MAX_IMAGE_DIM = 640;

export const MANDATORY_DISCLAIMER =
  'I am not a doctor. This is only general wellness advice. Please talk to a parent or doctor for any real health problem.';

const AiDoctorAvatar: React.FC<{ sizeClass?: string }> = ({
  sizeClass = 'w-11 h-11',
}) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={sizeClass}
    aria-hidden="true"
  >
    <rect
      x="2"
      y="2"
      width="60"
      height="60"
      rx="18"
      fill="#07120C"
      stroke="#4ADE80"
      strokeOpacity="0.45"
      strokeWidth="2"
    />
    {/* Ears / Crown fur */}
    <circle cx="32" cy="31" r="20" fill="#47554B" />
    {/* Cream Sloth Face Mask */}
    <ellipse cx="32" cy="33" rx="15.5" ry="13.5" fill="#E6F2EA" />
    {/* Characteristic Sloth Eye Patches */}
    <ellipse
      cx="24.5"
      cy="30"
      rx="5.2"
      ry="3.6"
      transform="rotate(-14 24.5 30)"
      fill="#26362B"
    />
    <ellipse
      cx="39.5"
      cy="30"
      rx="5.2"
      ry="3.6"
      transform="rotate(14 39.5 30)"
      fill="#26362B"
    />
    {/* Eyes */}
    <circle cx="24.5" cy="30" r="1.9" fill="#4ADE80" />
    <circle cx="39.5" cy="30" r="1.9" fill="#4ADE80" />
    <circle cx="25.1" cy="29.4" r="0.65" fill="#FFFFFF" />
    <circle cx="40.1" cy="29.4" r="0.65" fill="#FFFFFF" />
    {/* Nose & Gentle Smile */}
    <ellipse cx="32" cy="34.5" rx="2.5" ry="1.7" fill="#18221B" />
    <path
      d="M27.8 38.2C29.4 40 34.6 40 36.2 38.2"
      stroke="#18221B"
      strokeWidth="1.9"
      strokeLinecap="round"
    />
    {/* Emerald Stethoscope */}
    <path
      d="M20 45.5C23 50.5 41 50.5 44 45.5"
      stroke="#22C55E"
      strokeWidth="2.4"
      strokeLinecap="round"
    />
    <circle
      cx="32"
      cy="51"
      r="3.2"
      fill="#07120C"
      stroke="#4ADE80"
      strokeWidth="1.8"
    />
  </svg>
);

const AiMessageBubble = React.memo<{
  msg: AiDoctorMessage;
  localPreview?: string;
}>(({ msg, localPreview }) => {
  const isUser = msg.role === 'user';
  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[88%] sm:max-w-[78%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
          isUser
            ? 'bg-emerald-600 text-white rounded-br-sm space-y-2 shadow-[0_8px_24px_rgba(22,163,74,0.28)]'
            : 'bg-slate-900/8 dark:bg-white/8 border border-slate-900/10 dark:border-white/14 text-slate-900 dark:text-slate-100 rounded-bl-sm space-y-3'
        }`}
      >
        {!isUser && (
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-emerald-600 dark:text-emerald-400">
            <AiDoctorAvatar sizeClass="w-6 h-6" />
            <span>AI Doctor</span>
          </div>
        )}

        {isUser && localPreview && (
          <div className="rounded-xl overflow-hidden bg-black/35 border border-white/15">
            <img
              src={localPreview}
              alt="Uploaded medical photo"
              className="max-h-56 w-auto max-w-full object-contain mx-auto"
            />
          </div>
        )}

        {isUser && !localPreview && msg.hasImage && (
          <div className="inline-flex items-center gap-1.5 rounded-lg bg-black/25 px-2.5 py-1 text-[11px] font-medium text-emerald-100">
            <Camera className="w-3.5 h-3.5" />
            <span>
              Medical photo shared (not stored permanently for privacy)
            </span>
          </div>
        )}

        <div className="whitespace-pre-line">{msg.text}</div>

        {!isUser && (
          <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 text-[11px] font-medium text-emerald-800 dark:text-emerald-200 flex items-start gap-2">
            <AlertCircle className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <span>{MANDATORY_DISCLAIMER}</span>
          </div>
        )}
      </div>
    </div>
  );
});

async function prepareMedicalImage(file: File): Promise<AiDoctorImagePayload> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPG, PNG, or WebP).');
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read the selected image.'));
      }
    };
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const element = new Image();
    element.onload = () => resolve(element);
    element.onerror = () =>
      reject(new Error('Selected file could not be loaded as an image.'));
    element.src = rawDataUrl;
  });

  const scale = Math.min(1, MAX_IMAGE_DIM / Math.max(img.width, img.height));
  const targetWidth = Math.max(1, Math.round(img.width * scale));
  const targetHeight = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    const fallbackMime =
      file.type === 'image/png' || file.type === 'image/webp'
        ? file.type
        : 'image/jpeg';
    const base64 = rawDataUrl.split(',')[1] || '';
    return {
      base64,
      mimeType: fallbackMime,
      previewUrl: rawDataUrl,
    };
  }

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, targetWidth, targetHeight);
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  const outputMime: 'image/jpeg' | 'image/png' =
    file.type === 'image/png' && file.size < 200_000 ? 'image/png' : 'image/jpeg';
  const compressedUrl = canvas.toDataURL(outputMime, 0.68);
  const base64 = compressedUrl.split(',')[1] || '';

  return {
    base64,
    mimeType: outputMime,
    previewUrl: compressedUrl,
  };
}

export const AiDoctorScreen: React.FC = () => {
  const {
    state,
    setActiveTab,
    aiMessages,
    aiLoading,
    aiStreamingReply,
    aiImageAnalyzing,
    aiLocalImageMap,
    sendAiDoctorMessage,
    clearAiDoctorChat,
    showToast,
  } = useAuroraHealth();

  const [inputText, setInputText] = useState('');
  const [selectedImage, setSelectedImage] = useState<AiDoctorImagePayload | null>(
    null,
  );
  const [showPhotoOptions, setShowPhotoOptions] = useState(false);

  const endRef = useRef<HTMLDivElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({
      behavior: aiStreamingReply ? 'auto' : 'smooth',
    });
  }, [aiMessages, aiLoading, aiStreamingReply]);

  const starterPrompts = [
    'How can I build a calm evening sleep and hydration routine?',
    'What are gentle posture stretches after long hours sitting?',
    'Suggest 3 balanced high-energy everyday meals',
    'How do resting heart rate and hydration affect daily recovery?',
  ];

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    setShowPhotoOptions(false);
    if (!file) return;

    try {
      const prepared = await prepareMedicalImage(file);
      setSelectedImage(prepared);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Could not load image. Please try another photo.';
      showToast(message);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!inputText.trim() && !selectedImage) || aiLoading) return;
    const text = inputText;
    const imageToSend = selectedImage || undefined;
    setInputText('');
    setSelectedImage(null);
    setShowPhotoOptions(false);
    await sendAiDoctorMessage(text, imageToSend);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 pt-4 pb-6 animate-screen-in">
      <div className="glass-card overflow-hidden flex flex-col h-[calc(100vh-2.25rem)] min-h-[540px]">
        {/* Header */}
        <header className="px-4 sm:px-6 py-3.5 border-b border-slate-900/10 dark:border-white/10 bg-slate-900/5 dark:bg-black/35 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              aria-label="Back to Home"
              className="min-h-[44px] px-3 rounded-2xl border border-slate-900/15 dark:border-white/15 bg-slate-900/5 dark:bg-white/8 hover:bg-emerald-500/15 text-xs font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span className="hidden sm:inline">Home</span>
            </button>

            <AiDoctorAvatar sizeClass="w-11 h-11 shrink-0" />

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white truncate">
                  AI Doctor
                </h1>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                General wellness advice &amp; medical photo / report helper
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowPhotoOptions((prev) => !prev)}
              disabled={aiLoading}
              className="min-h-[44px] px-3.5 rounded-2xl aurora-cta text-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Camera className="w-4 h-4" />
              <span>Upload Photo</span>
            </button>

            {aiMessages.length > 0 && (
              <button
                type="button"
                onClick={clearAiDoctorChat}
                disabled={aiLoading}
                className="min-h-[44px] px-3 rounded-2xl border border-slate-900/15 dark:border-white/15 bg-slate-900/5 dark:bg-white/8 text-xs font-medium text-slate-700 dark:text-slate-300 hover:border-emerald-400/50 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                title="Clear chat history"
              >
                <Trash2 className="w-4 h-4" />
                <span className="hidden sm:inline">Clear</span>
              </button>
            )}
          </div>
        </header>

        {/* Messages Feed */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {aiMessages.length === 0 ? (
            <div className="max-w-xl mx-auto py-3 text-center space-y-5">
              <div className="flex justify-center">
                <AiDoctorAvatar sizeClass="w-16 h-16" />
              </div>

              <div className="space-y-1.5">
                <h2 className="text-lg sm:text-xl font-semibold text-slate-900 dark:text-white">
                  Hi {state.userName}! How can AI Doctor help today?
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300/85">
                  Ask a wellness question below or share a blood report,
                  prescription, or photo of a minor scratch or rash.
                </p>
              </div>

              {/* Photo Upload Quick Card */}
              <div className="rounded-2xl border border-emerald-500/25 bg-slate-900/5 dark:bg-white/5 p-4 text-left space-y-3">
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    Medical Photo &amp; Report Analysis
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Supports lab reports, prescriptions, scratches, minor cuts,
                    rashes, or swelling.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    className="min-h-[44px] px-4 rounded-2xl aurora-cta text-xs inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Camera className="w-4 h-4" />
                    <span>Take Photo</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => galleryInputRef.current?.click()}
                    className="min-h-[44px] px-4 rounded-2xl border border-slate-900/15 dark:border-white/15 bg-slate-900/5 dark:bg-white/8 text-xs font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <ImageIcon className="w-4 h-4 text-emerald-500 dark:text-emerald-400" />
                    <span>Choose from Gallery</span>
                  </button>
                </div>

                <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400 shrink-0" />
                  <span>
                    Privacy tip: Cover or crop personal details (name, phone, ID
                    numbers) before uploading reports.
                  </span>
                </p>
              </div>

              {/* Starter Prompts */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left">
                {starterPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendAiDoctorMessage(prompt)}
                    className="min-h-[48px] rounded-2xl bg-slate-900/5 dark:bg-white/6 border border-slate-900/10 dark:border-white/12 hover:border-emerald-400/60 p-3.5 text-xs font-medium text-slate-800 dark:text-slate-100 transition cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>

              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-xs text-emerald-800 dark:text-emerald-200 flex items-start gap-2 text-left">
                <AlertCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <span>{MANDATORY_DISCLAIMER}</span>
              </div>
            </div>
          ) : (
            aiMessages.map((msg) => (
              <AiMessageBubble
                key={msg.id}
                msg={msg}
                localPreview={aiLocalImageMap[msg.id]}
              />
            ))
          )}

          {aiLoading && (
            <div className="flex justify-start">
              {aiStreamingReply ? (
                <div className="max-w-[88%] sm:max-w-[78%] rounded-2xl rounded-bl-sm bg-slate-900/8 dark:bg-white/8 border border-slate-900/10 dark:border-white/14 px-4 py-3 text-sm leading-relaxed text-slate-900 dark:text-slate-100 space-y-3">
                  <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-emerald-600 dark:text-emerald-400">
                    <AiDoctorAvatar sizeClass="w-6 h-6" />
                    <span>AI Doctor</span>
                  </div>
                  <div className="whitespace-pre-line">
                    {aiStreamingReply}
                    <span className="inline-block w-1.5 h-4 ml-1 align-middle bg-emerald-400 animate-pulse" />
                  </div>
                  <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 text-[11px] font-medium text-emerald-800 dark:text-emerald-200 flex items-start gap-2">
                    <AlertCircle className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <span>{MANDATORY_DISCLAIMER}</span>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl rounded-bl-sm bg-slate-900/8 dark:bg-white/8 border border-slate-900/10 dark:border-white/14 px-4 py-3 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-2.5">
                  <Loader2 className="w-4 h-4 text-emerald-500 dark:text-emerald-400 animate-spin" />
                  <span>
                    {aiImageAnalyzing
                      ? 'AI Doctor is reviewing your medical photo...'
                      : 'AI Doctor is preparing reply...'}
                  </span>
                </div>
              )}
            </div>
          )}

          <div ref={endRef} />
        </div>

        {/* Hidden Camera & Gallery Inputs */}
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={(e) => void handleFileChange(e)}
          className="hidden"
          aria-label="Take medical photo with camera"
        />
        <input
          ref={galleryInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/*"
          onChange={(e) => void handleFileChange(e)}
          className="hidden"
          aria-label="Choose medical photo from gallery"
        />

        {/* Camera / Gallery Picker Bar */}
        {showPhotoOptions && !selectedImage && (
          <div className="px-3 sm:px-4 py-2.5 border-t border-slate-900/10 dark:border-white/10 bg-slate-900/5 dark:bg-black/40 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className="min-h-[44px] px-3.5 rounded-2xl aurora-cta text-xs inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                <span>Take Photo (Camera)</span>
              </button>
              <button
                type="button"
                onClick={() => galleryInputRef.current?.click()}
                className="min-h-[44px] px-3.5 rounded-2xl border border-slate-900/15 dark:border-white/15 bg-slate-900/5 dark:bg-white/8 text-xs font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ImageIcon className="w-4 h-4 text-emerald-500 dark:text-emerald-400" />
                <span>Choose from Gallery</span>
              </button>
            </div>
            <button
              type="button"
              onClick={() => setShowPhotoOptions(false)}
              className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
              aria-label="Close photo options"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Image Preview Before Submission */}
        {selectedImage && (
          <div className="px-3 sm:px-4 py-3 border-t border-slate-900/10 dark:border-white/10 bg-slate-900/5 dark:bg-black/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={selectedImage.previewUrl}
                alt="Medical photo preview"
                className="w-16 h-16 rounded-xl object-cover border border-emerald-400/45 bg-black shrink-0"
              />
              <div className="min-w-0 space-y-1">
                <p className="text-xs font-semibold text-slate-900 dark:text-white">
                  Medical photo ready to send
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                  Privacy reminder: Cover personal name, phone, or ID numbers on
                  reports. Add an optional question below or tap Send.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => galleryInputRef.current?.click()}
                disabled={aiLoading}
                className="min-h-[40px] px-3 rounded-xl border border-slate-900/15 dark:border-white/15 bg-slate-900/5 dark:bg-white/8 text-xs font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Replace</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedImage(null)}
                disabled={aiLoading}
                className="min-h-[40px] px-3 rounded-xl border border-emerald-500/35 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Remove</span>
              </button>
            </div>
          </div>
        )}

        {/* Composer */}
        <form
          onSubmit={handleSubmit}
          className="p-3 sm:p-4 border-t border-slate-900/10 dark:border-white/10 bg-slate-900/5 dark:bg-black/35 flex items-center gap-2"
        >
          <button
            type="button"
            onClick={() => setShowPhotoOptions((prev) => !prev)}
            disabled={aiLoading}
            title="Upload Medical Photo"
            aria-label="Upload Medical Photo"
            className={`min-h-[46px] px-3 rounded-2xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition cursor-pointer shrink-0 disabled:opacity-50 ${
              showPhotoOptions || selectedImage
                ? 'border-emerald-400 bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                : 'border-slate-900/15 dark:border-white/15 bg-slate-900/5 dark:bg-white/8 text-slate-800 dark:text-slate-100 hover:border-emerald-400/50'
            }`}
          >
            <Camera className="w-4 h-4 text-emerald-500 dark:text-emerald-400" />
            <span className="hidden md:inline">Photo</span>
          </button>

          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={
              selectedImage
                ? 'Add a question about this photo (optional)...'
                : 'Ask AI Doctor or upload a medical photo...'
            }
            maxLength={1000}
            className="flex-1 min-w-0 min-h-[46px] glass-input px-4 py-2.5 text-sm"
          />

          <button
            type="submit"
            disabled={(!inputText.trim() && !selectedImage) || aiLoading}
            className="min-h-[46px] px-4 rounded-2xl aurora-cta text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </form>
      </div>
    </div>
  );
};
