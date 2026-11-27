import React, { useEffect, useState } from 'react';
import { LogOut, Save, ShieldCheck, UserCircle2 } from 'lucide-react';
import { useHealthBuddy } from '../context/HealthBuddyContext';
import type { AppLanguage } from '../types/healthBuddy';

export const ProfileView: React.FC = () => {
  const { profile, language, updateStudentProfile, logout } = useHealthBuddy();
  const isHi = language === 'hindi';

  const [name, setName] = useState(profile?.name || '');
  const [favouriteFruit, setFavouriteFruit] = useState(
    profile?.favouriteFruit || 'Mango',
  );
  const [favouriteSport, setFavouriteSport] = useState(
    profile?.favouriteSport || 'Cricket',
  );
  const [selectedLanguage, setSelectedLanguage] = useState<AppLanguage>(
    profile?.language || 'english',
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setName(profile.name);
    setFavouriteFruit(profile.favouriteFruit);
    setFavouriteSport(profile.favouriteSport);
    setSelectedLanguage(profile.language);
  }, [profile]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      await updateStudentProfile({
        name,
        studentClass: profile?.studentClass || 'Class 8',
        favouriteFruit,
        favouriteSport,
        mode: 'student',
        language: selectedLanguage,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 space-y-6">
      <div className="rounded-2xl hb-card p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#22303c]">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-teal-600 text-white flex items-center justify-center">
              <UserCircle2 className="w-7 h-7" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-slate-100">
                {isHi ? 'मेरी प्रोफ़ाइल' : 'Personal Profile'}
              </h1>
              <p className="text-xs text-slate-400">{profile?.email}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void logout()}
            className="inline-flex items-center gap-1.5 rounded-xl hb-btn-secondary px-3.5 py-2 text-xs font-semibold text-rose-300 hover:border-rose-500/50 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{isHi ? 'लॉग आउट' : 'Sign Out'}</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                {isHi ? 'आपका नाम' : 'Full Name'}
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={80}
                required
                className="w-full rounded-xl border border-[#2a3b49] bg-[#0d151b] px-3.5 py-2.5 text-sm text-slate-100 focus:border-teal-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                {isHi ? 'भाषा (Language)' : 'App & AI Doctor Language'}
              </label>
              <select
                value={selectedLanguage}
                onChange={(e) =>
                  setSelectedLanguage(e.target.value as AppLanguage)
                }
                className="w-full rounded-xl border border-[#2a3b49] bg-[#0d151b] px-3.5 py-2.5 text-sm text-slate-100 focus:border-teal-500 focus:outline-none"
              >
                <option value="english">English</option>
                <option value="hindi">हिन्दी (Hindi)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                {isHi ? 'पसंदीदा फल' : 'Favourite Fruit'}
              </label>
              <input
                type="text"
                value={favouriteFruit}
                onChange={(e) => setFavouriteFruit(e.target.value)}
                maxLength={60}
                placeholder="Mango, Guava, Banana..."
                className="w-full rounded-xl border border-[#2a3b49] bg-[#0d151b] px-3.5 py-2.5 text-sm text-slate-100 focus:border-teal-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                {isHi ? 'पसंदीदा खेल' : 'Favourite Sport'}
              </label>
              <input
                type="text"
                value={favouriteSport}
                onChange={(e) => setFavouriteSport(e.target.value)}
                maxLength={60}
                placeholder="Cricket, Badminton, Football..."
                className="w-full rounded-xl border border-[#2a3b49] bg-[#0d151b] px-3.5 py-2.5 text-sm text-slate-100 focus:border-teal-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="rounded-xl hb-card-soft p-3.5 text-xs text-slate-300 flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
            <span>
              {isHi
                ? 'आपके पसंदीदा फल और खेल की जानकारी सिर्फ़ आपकी वेलनेस टिप्स को बेहतर बनाने के लिए सुरक्षित रखी जाती है।'
                : 'Your favourite fruit and sport help Health Pulse personalize gentle nutrition and fitness tips just for you.'}
            </span>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 rounded-xl hb-btn-primary px-5 py-2.5 text-sm cursor-pointer disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            <span>
              {saving
                ? isHi
                  ? 'सहेजा जा रहा है...'
                  : 'Saving...'
                : isHi
                  ? 'प्रोफ़ाइल सेव करें'
                  : 'Save Profile'}
            </span>
          </button>
        </form>
      </div>
    </div>
  );
};
