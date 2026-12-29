import React, { useEffect, useState } from 'react';
import { Check, Download, Mail, Megaphone, Send, Sparkles } from 'lucide-react';
import { api } from '../lib/api';
import { ErrorState, LoadingState, PageHeader } from '../components/PageHeader';
import { MarketingAsset } from '../types';

export function MarketingStudio() {
  const [assets, setAssets] = useState<MarketingAsset[]>([]);
  const [eventInfo, setEventInfo] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [genType, setGenType] = useState<'flyer' | 'social' | 'invitation' | 'reminder'>('social');
  const [genTitle, setGenTitle] = useState('');

  const load = async () => {
    try {
      setError(null);
      const res = await api.getMarketing();
      setAssets(res.assets);
      setEventInfo(res.eventInfo);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.generateMarketing({
      type: genType,
      title: genTitle || `NEXUS ${genType.toUpperCase()} Draft`,
      channel: genType === 'social' ? 'LinkedIn & X' : genType === 'flyer' ? 'Print & Digital' : 'Email',
    });
    setGenTitle('');
    await load();
  };

  const handleApprove = async (id: string, nextStatus: 'approved' | 'published') => {
    await api.updateMarketing(id, { status: nextStatus });
    await load();
  };

  const downloadFlyerSvg = () => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450" viewBox="0 0 800 450">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#09090B"/>
          <stop offset="100%" stop-color="#1E1B4B"/>
        </linearGradient>
      </defs>
      <rect width="800" height="450" fill="url(#bg)"/>
      <circle cx="680" cy="90" r="140" fill="#8B5CF6" opacity="0.22"/>
      <circle cx="120" cy="380" r="130" fill="#06B6D4" opacity="0.18"/>
      <text x="56" y="88" fill="#06B6D4" font-family="Inter, sans-serif" font-size="16" font-weight="700" letter-spacing="3">PUNE • MARCH 20, 2027</text>
      <text x="56" y="150" fill="#FFFFFF" font-family="Inter, sans-serif" font-size="40" font-weight="800">NEXUS 2027</text>
      <text x="56" y="192" fill="#E4E4E7" font-family="Inter, sans-serif" font-size="22" font-weight="600">${eventInfo?.event_name || 'AI Startup & Innovation Summit 2027'}</text>
      <text x="56" y="255" fill="#A1A1AA" font-family="Inter, sans-serif" font-size="16">Venue: ${eventInfo?.venue_room || 'Balewadi Tech Hub, Pune'}</text>
      <text x="56" y="285" fill="#A1A1AA" font-family="Inter, sans-serif" font-size="16">Keynote: ${eventInfo?.keynote_speaker || 'Dr. Aarav Kulkarni'}</text>
      <text x="56" y="345" fill="#8B5CF6" font-family="Inter, sans-serif" font-size="15" font-weight="600">200+ Developers • Founders • Investors • Students</text>
      <text x="56" y="395" fill="#71717A" font-family="Inter, sans-serif" font-size="13">Organized by ${eventInfo?.organizer || 'Rameshwar Chate'}</text>
    </svg>`;
    const blob = new Blob([svg], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'nexus-2027-flyer.svg';
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) return <LoadingState label="Loading Marketing Studio..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Marketing Studio"
        subtitle="AI-generated flyers, social copy, VIP invitations & reminders (Human Approval Required before sending)"
        actions={
          <button
            onClick={downloadFlyerSvg}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-gradient-to-r from-violet-600 to-cyan-600 text-white hover:opacity-90 transition"
          >
            <Download className="w-4 h-4" /> Download Summit Flyer (SVG)
          </button>
        }
      />

      {/* Live Flyer Preview + Generator */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl p-6 bg-gradient-to-br from-[#09090B] via-[#131129] to-[#0E1E2B] border border-violet-500/30 text-white relative overflow-hidden">
          <div className="absolute -right-12 -top-12 w-48 h-48 rounded-full bg-violet-500/20 blur-2xl" />
          <div className="absolute -left-12 -bottom-12 w-48 h-48 rounded-full bg-cyan-500/20 blur-2xl" />
          <div className="relative z-10 space-y-3">
            <span className="inline-block text-[11px] font-mono tracking-widest uppercase text-cyan-400">
              {eventInfo?.location} • {eventInfo?.event_date}
            </span>
            <h2 className="text-3xl font-extrabold tracking-tight">NEXUS 2027</h2>
            <p className="text-sm text-zinc-200 font-medium">{eventInfo?.event_name}</p>
            <div className="pt-2 space-y-1 text-xs text-zinc-300">
              <div><strong className="text-white">Venue:</strong> {eventInfo?.venue_room}</div>
              <div><strong className="text-white">Keynote:</strong> {eventInfo?.keynote_speaker}</div>
              <div><strong className="text-white">Audience:</strong> Developers, Founders, Investors & Students (200 Seats)</div>
            </div>
            <div className="pt-3 border-t border-white/10 text-[11px] text-zinc-400">
              Hosted by {eventInfo?.organizer} • Powered by NEXUS Multi-Agent Team
            </div>
          </div>
        </div>

        <form onSubmit={handleGenerate} className="glass-card rounded-xl p-5 space-y-4">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-violet-400" /> Generate New Copy with Marketing Agent
          </h3>
          <div className="grid grid-cols-2 gap-2">
            {(['flyer', 'social', 'invitation', 'reminder'] as const).map((t) => (
              <button
                type="button"
                key={t}
                onClick={() => setGenType(t)}
                className={`py-2 px-3 rounded-lg text-xs font-medium capitalize border transition ${
                  genType === t
                    ? 'bg-violet-500/15 border-violet-500 text-violet-400'
                    : 'bg-zinc-100 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-500'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
          <input
            type="text"
            value={genTitle}
            onChange={(e) => setGenTitle(e.target.value)}
            placeholder="Campaign title (e.g. Final Week Countdown Post)"
            className="w-full bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg px-3 py-2 text-xs"
          />
          <button
            type="submit"
            className="w-full py-2.5 rounded-lg bg-violet-600 text-white text-xs font-semibold hover:bg-violet-500 transition flex items-center justify-center gap-1.5"
          >
            <Megaphone className="w-3.5 h-3.5" /> Generate Draft (Syncs with Live Board)
          </button>
        </form>
      </div>

      {/* Marketing Assets List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {assets.map((asset) => (
          <div key={asset.id} className="glass-card rounded-xl p-4 space-y-3 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-400">
                  {asset.type} • {asset.channel}
                </span>
                <span
                  className={`text-[10px] px-2 py-0.5 rounded font-medium ${
                    asset.status === 'published'
                      ? 'bg-emerald-500/15 text-emerald-400'
                      : asset.status === 'approved'
                      ? 'bg-violet-500/15 text-violet-400'
                      : 'bg-amber-500/15 text-amber-400'
                  }`}
                >
                  {asset.status.replace('_', ' ')}
                </span>
              </div>
              <h4 className="text-sm font-semibold mt-2">{asset.title}</h4>
              <p className="text-xs text-zinc-600 dark:text-zinc-300 mt-2 whitespace-pre-line bg-zinc-100/70 dark:bg-zinc-900/70 p-3 rounded-lg border border-zinc-200 dark:border-zinc-800">
                {asset.content}
              </p>
            </div>

            <div className="flex items-center gap-2 pt-2">
              {asset.status !== 'approved' && asset.status !== 'published' && (
                <button
                  onClick={() => handleApprove(asset.id, 'approved')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25 text-xs font-medium"
                >
                  <Check className="w-3.5 h-3.5" /> Approve Draft
                </button>
              )}
              {asset.status === 'approved' && (
                <button
                  onClick={() => handleApprove(asset.id, 'published')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-violet-600 text-white hover:bg-violet-500 text-xs font-medium"
                >
                  {asset.type === 'invitation' || asset.type === 'reminder' ? (
                    <>
                      <Mail className="w-3.5 h-3.5" /> Authorize Send
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" /> Mark Published
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
