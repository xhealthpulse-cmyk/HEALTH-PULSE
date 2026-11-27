import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  HeartPulse,
  Image as ImageIcon,
  Loader2,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useHealthBuddy } from '../context/HealthBuddyContext';
import { MANDATORY_DISCLAIMER } from '../data/indianStudentWellness';
import type { MedicalImagePayload } from '../types/healthBuddy';

const MAX_IMAGE_DIM = 800;

async function prepareMedicalImage(file: File): Promise<MedicalImagePayload> {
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
    file.type === 'image/png' && file.size < 250_000 ? 'image/png' : 'image/jpeg';
  const compressedUrl = canvas.toDataURL(outputMime, 0.74);
  const base64 = compressedUrl.split(',')[1] || '';

  return {
    base64,
    mimeType: outputMime,
    previewUrl: compressedUrl,
  };
}

export const ChatView: React.FC = () => {
  const {
    profile,
    chatMessages,
    language,
    chatLoading,
    streamingReply,
    imageAnalyzing,
    localImageMap,
    sendChatMessage,
    clearChatHistory,
    showToast,
  } = useHealthBuddy();

  const [inputText, setInputText] = useState('');
  const [selectedImage, setSelectedImage] = useState<MedicalImagePayload | null>(
    null,
  );
  const [showPhotoOptions, setShowPhotoOptions] = useState(false);

  const endRef = useRef<HTMLDivElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const isHi = language === 'hindi';

  useEffect(() => {
    endRef.current?.scrollIntoView({
      behavior: streamingReply ? 'auto' : 'smooth',
    });
  }, [chatMessages, chatLoading, streamingReply]);

  const starterPrompts = isHi
    ? [
        'रोज़ के लिए 3 स्वादिष्ट और हेल्दी भारतीय नाश्ते बताएं',
        'लंबे समय तक बैठने पर पीठ और गर्दन का ध्यान कैसे रखें?',
        `${profile?.favouriteSport || 'खेल'} खेलने के बाद अच्छी एनर्जी के लिए क्या खाएं?`,
        'अच्छी नींद और दिन भर पानी पीने की आदत कैसे बनाएं?',
      ]
    : [
        'Suggest 3 tasty, healthy Indian homemade meals',
        'How do I keep good posture while sitting for long hours?',
        `What should I drink and eat after playing ${profile?.favouriteSport || 'sports'}?`,
        'How can I build a steady daily water and sleep routine?',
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
          : isHi
            ? 'फ़ोटो लोड नहीं हो सकी। कृपया दूसरी इमेज चुनें।'
            : 'Could not load image. Please try another photo.';
      showToast(message);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!inputText.trim() && !selectedImage) || chatLoading) return;
    const text = inputText;
    const imageToSend = selectedImage || undefined;
    setInputText('');
    setSelectedImage(null);
    setShowPhotoOptions(false);
    await sendChatMessage(text, imageToSend);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 lg:px-8 py-5">
      <div className="rounded-2xl hb-card overflow-hidden flex flex-col h-[calc(100vh-9.5rem)] lg:h-[calc(100vh-5.5rem)] min-h-[520px]">
        {/* Chat Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-[#22303c] bg-[#141f27] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-600 text-white flex items-center justify-center shrink-0">
              <HeartPulse className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-bold text-slate-100">
                {isHi ? 'AI डॉक्टर' : 'AI Doctor'}
              </h1>
              <p className="text-xs text-slate-400">
                {isHi
                  ? 'स्वास्थ्य सलाह और मेडिकल फ़ोटो / रिपोर्ट की सरल व्याख्या'
                  : 'General wellness advice & medical photo / report explanation'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowPhotoOptions((prev) => !prev)}
              disabled={chatLoading}
              className="inline-flex items-center gap-1.5 rounded-xl hb-btn-primary px-3 py-1.5 text-xs cursor-pointer disabled:opacity-50"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>
                {isHi ? 'मेडिकल फ़ोटो अपलोड करें' : 'Upload Medical Photo'}
              </span>
            </button>

            {chatMessages.length > 0 && (
              <button
                type="button"
                onClick={() => void clearChatHistory()}
                className="inline-flex items-center gap-1 rounded-xl hb-btn-secondary px-2.5 py-1.5 text-xs text-slate-300 hover:text-rose-400 cursor-pointer"
                title={isHi ? 'चैट साफ़ करें' : 'Clear chat history'}
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">
                  {isHi ? 'साफ़ करें' : 'Clear'}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Message List */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 bg-[#0d141a]">
          {chatMessages.length === 0 ? (
            <div className="max-w-xl mx-auto py-3 text-center space-y-5">
              <div className="w-12 h-12 rounded-2xl bg-teal-500/15 border border-teal-500/30 text-teal-400 flex items-center justify-center mx-auto">
                <Sparkles className="w-6 h-6" />
              </div>
              <div className="space-y-1.5">
                <h2 className="text-lg font-bold text-slate-100">
                  {isHi
                    ? `हाय ${profile?.name || 'दोस्त'}! आज AI डॉक्टर आपकी क्या मदद कर सकता है?`
                    : `Hi ${profile?.name || 'there'}! How can AI Doctor help today?`}
                </h2>
                <p className="text-sm text-slate-400">
                  {isHi
                    ? 'सेहत से जुड़े सवाल पूछें या ब्लड रिपोर्ट, प्रिस्क्रिप्शन या हल्की चोट/रैश की फ़ोटो अपलोड करें।'
                    : 'Ask wellness questions or upload a blood report, prescription, or photo of a minor scratch or rash.'}
                </p>
              </div>

              {/* Photo Upload Quick Card */}
              <div className="rounded-xl border border-[#243746] bg-[#121b22] p-4 text-left space-y-3">
                <div>
                  <p className="text-sm font-bold text-slate-100">
                    {isHi
                      ? 'मेडिकल फ़ोटो और रिपोर्ट जांच'
                      : 'Medical Photo & Report Analysis'}
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {isHi
                      ? 'ब्लड टेस्ट रिपोर्ट, डॉक्टर की पर्ची (प्रिस्क्रिप्शन), खरोंच, हल्का घाव या त्वचा की समस्या की फ़ोटो भेजें।'
                      : 'Supports lab/blood reports, doctor prescriptions, scratches, minor cuts, rashes, or swelling.'}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-xl hb-btn-primary px-3.5 py-2 text-xs cursor-pointer"
                  >
                    <Camera className="w-4 h-4" />
                    <span>{isHi ? 'कैमरा से फ़ोटो लें' : 'Take Photo'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => galleryInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-xl hb-btn-secondary px-3.5 py-2 text-xs cursor-pointer"
                  >
                    <ImageIcon className="w-4 h-4 text-sky-400" />
                    <span>
                      {isHi ? 'गैलरी से चुनें' : 'Choose from Gallery'}
                    </span>
                  </button>
                </div>
                <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                  <span>
                    {isHi
                      ? 'गोपनीयता सलाह: रिपोर्ट अपलोड करने से पहले अपना नाम, फ़ोन नंबर या आईडी नंबर ढक दें।'
                      : 'Privacy tip: Please cover or crop out personal details (name, phone, ID numbers) before uploading reports.'}
                  </span>
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left">
                {starterPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendChatMessage(prompt)}
                    className="rounded-xl bg-[#121b22] border border-[#22303c] hover:border-teal-500 p-3 text-xs font-medium text-slate-200 transition cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>

              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200 flex items-start gap-2 text-left">
                <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>{MANDATORY_DISCLAIMER}</span>
              </div>
            </div>
          ) : (
            chatMessages.map((msg) => {
              const isUser = msg.role === 'user';
              const localPreview = localImageMap[msg.id];
              return (
                <div
                  key={msg.id}
                  className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[88%] sm:max-w-[78%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      isUser
                        ? 'bg-teal-700 text-white rounded-br-sm space-y-2'
                        : 'bg-[#141f27] border border-[#243442] text-slate-100 rounded-bl-sm space-y-3'
                    }`}
                  >
                    {isUser && localPreview && (
                      <div className="rounded-xl overflow-hidden bg-black/30 border border-white/15">
                        <img
                          src={localPreview}
                          alt={
                            isHi
                              ? 'अपलोड की गई मेडिकल फ़ोटो'
                              : 'Uploaded medical photo'
                          }
                          className="max-h-56 w-auto max-w-full object-contain mx-auto"
                        />
                      </div>
                    )}

                    {isUser && !localPreview && msg.hasImage && (
                      <div className="inline-flex items-center gap-1.5 rounded-lg bg-teal-900/60 px-2.5 py-1 text-[11px] font-medium text-teal-100">
                        <Camera className="w-3.5 h-3.5" />
                        <span>
                          {isHi
                            ? 'मेडिकल फ़ोटो साझा की गई (गोपनीयता के लिए सर्वर पर सेव नहीं)'
                            : 'Medical photo shared (not stored permanently for privacy)'}
                        </span>
                      </div>
                    )}

                    <div className="whitespace-pre-line">{msg.text}</div>

                    {!isUser && (
                      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] font-medium text-amber-200 flex items-start gap-2">
                        <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                        <span>{MANDATORY_DISCLAIMER}</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}

          {chatLoading && (
            <div className="flex justify-start">
              {streamingReply ? (
                <div className="max-w-[88%] sm:max-w-[78%] rounded-2xl rounded-bl-sm bg-[#141f27] border border-[#243442] px-4 py-3 text-sm leading-relaxed text-slate-100 space-y-3">
                  <div className="whitespace-pre-line">
                    {streamingReply}
                    <span className="inline-block w-1.5 h-4 ml-1 align-middle bg-teal-400/80 animate-pulse" />
                  </div>
                  <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] font-medium text-amber-200 flex items-start gap-2">
                    <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                    <span>{MANDATORY_DISCLAIMER}</span>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl rounded-bl-sm bg-[#141f27] border border-[#243442] px-4 py-3 text-xs font-medium text-slate-300 inline-flex items-center gap-2">
                  <Loader2 className="w-4 h-4 text-teal-400 animate-spin" />
                  <span>
                    {imageAnalyzing
                      ? isHi
                        ? 'AI डॉक्टर आपकी मेडिकल फ़ोटो की जांच कर रहा है...'
                        : 'AI Doctor is analyzing your medical photo...'
                      : isHi
                        ? 'AI डॉक्टर जवाब लिख रहा है...'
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
          <div className="px-3 sm:px-4 py-2.5 border-t border-[#22303c] bg-[#142029] flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-xl hb-btn-primary px-3 py-1.5 text-xs cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>{isHi ? 'कैमरा से फ़ोटो लें' : 'Take Photo (Camera)'}</span>
              </button>
              <button
                type="button"
                onClick={() => galleryInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-xl hb-btn-secondary px-3 py-1.5 text-xs cursor-pointer"
              >
                <ImageIcon className="w-3.5 h-3.5 text-sky-400" />
                <span>
                  {isHi ? 'गैलरी से चुनें' : 'Choose from Gallery'}
                </span>
              </button>
            </div>
            <button
              type="button"
              onClick={() => setShowPhotoOptions(false)}
              className="text-xs text-slate-400 hover:text-slate-100 p-1 cursor-pointer"
              aria-label="Close photo options"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Image Preview Before Submission */}
        {selectedImage && (
          <div className="px-3 sm:px-4 py-3 border-t border-[#22303c] bg-[#142029] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={selectedImage.previewUrl}
                alt={isHi ? 'फ़ोटो प्रीव्यू' : 'Medical photo preview'}
                className="w-16 h-16 rounded-xl object-cover border border-teal-500/40 bg-[#0b1116] shrink-0"
              />
              <div className="min-w-0 space-y-1">
                <p className="text-xs font-bold text-slate-100">
                  {isHi
                    ? 'मेडिकल फ़ोटो भेजने के लिए तैयार'
                    : 'Medical photo ready to send'}
                </p>
                <p className="text-[11px] text-slate-400 leading-snug">
                  {isHi
                    ? 'गोपनीयता: रिपोर्ट में दिख रहा नाम, फ़ोन या आईडी नंबर ढक दें। स्पष्ट जानकारी के लिए सवाल भी लिख सकते हैं।'
                    : 'Privacy reminder: Cover personal name, phone, or ID numbers on reports. Add an optional question below or tap Send.'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => galleryInputRef.current?.click()}
                disabled={chatLoading}
                className="inline-flex items-center gap-1 rounded-xl hb-btn-secondary px-2.5 py-1.5 text-xs cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{isHi ? 'बदलें' : 'Replace'}</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedImage(null)}
                disabled={chatLoading}
                className="inline-flex items-center gap-1 rounded-xl border border-rose-500/35 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 px-2.5 py-1.5 text-xs font-medium cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>{isHi ? 'हटाएं' : 'Remove'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Input Form */}
        <form
          onSubmit={handleSubmit}
          className="p-3 sm:p-4 border-t border-[#22303c] bg-[#121b22] flex items-center gap-2"
        >
          <button
            type="button"
            onClick={() => setShowPhotoOptions((prev) => !prev)}
            disabled={chatLoading}
            title={isHi ? 'मेडिकल फ़ोटो अपलोड करें' : 'Upload Medical Photo'}
            aria-label={isHi ? 'मेडिकल फ़ोटो अपलोड करें' : 'Upload Medical Photo'}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition cursor-pointer shrink-0 disabled:opacity-50 ${
              showPhotoOptions || selectedImage
                ? 'border-teal-500 bg-teal-500/15 text-teal-300'
                : 'border-[#2a3b49] bg-[#17232c] hover:border-teal-500/60 text-slate-200'
            }`}
          >
            <Camera className="w-4 h-4 text-teal-400" />
            <span className="hidden md:inline">
              {isHi ? 'फ़ोटो अपलोड' : 'Upload Photo'}
            </span>
          </button>

          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={
              selectedImage
                ? isHi
                  ? 'फ़ोटो के बारे में कोई सवाल लिखें (वैकल्पिक)...'
                  : 'Add a question about this photo (optional)...'
                : isHi
                  ? 'AI डॉक्टर से पूछें या मेडिकल फ़ोटो अपलोड करें...'
                  : 'Ask AI Doctor or upload a medical photo...'
            }
            maxLength={1000}
            className="flex-1 min-w-0 rounded-xl border border-[#2a3b49] bg-[#0d151b] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:bg-[#0b1116] focus:border-teal-500 focus:outline-none"
          />

          <button
            type="submit"
            disabled={(!inputText.trim() && !selectedImage) || chatLoading}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl hb-btn-primary px-4 py-2.5 text-sm cursor-pointer disabled:opacity-50 shrink-0"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">
              {isHi ? 'भेजें' : 'Send'}
            </span>
          </button>
        </form>
      </div>
    </div>
  );
};
