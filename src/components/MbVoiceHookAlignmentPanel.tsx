import React, { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  AudioWaveform,
  CheckCircle2,
  Clock,
  GitCompareArrows,
  Loader2,
  Mic,
  Play,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  Volume2,
  Wand2,
} from 'lucide-react';
import { apiFetch } from '../services/api';
import {
  MB_EPIC_LABELS,
  MB_PILLAR_LABELS,
  MB_ZERO_AI_VOICE_CATALOG,
  type MBEpic,
  type MBScriptBlueprint,
  type MBScriptRecord,
  type MBStoryRecord,
  type MBVoiceId,
} from '../shared/mbRahasyaTypes';
import {
  analyzeScriptVoiceHookAlignment,
  normalizeHindiForSyncCompare,
  rebalanceSceneDurationsToSpeech,
  syncScene0WithSelectedHook,
  type SceneMeasuredTiming,
} from '../shared/mbHookAlignment';
import type { EdgeWordBoundary } from '../shared/mbVaultQuality';

interface VaultValidateSummary {
  totalStories: number;
  duplicateKeys: number;
  duplicateTitles: number;
  inRange60To120: number;
  shortUnder60: number;
  longOver120: number;
  totalErrors: number;
  issueCounts: Record<string, number>;
}

interface ProbeResponse {
  scope: 'hook' | 'full';
  voiceProviderUsed: string;
  voiceName: string;
  fallbackUsed: boolean;
  hookAudioDataUrl: string | null;
  scenes: Array<{
    sceneIndex: number;
    measuredDurationSec: number;
    leadingTrimSec: number;
    wordBoundaries: EdgeWordBoundary[];
    voiceName: string;
  }>;
}

interface MbVoiceHookAlignmentPanelProps {
  activeScript: MBScriptRecord | null;
  stories: MBStoryRecord[];
  onUpdateActiveScript: (patch: {
    selectedHookIndex?: number;
    voiceProvider?: MBVoiceId;
    script?: MBScriptBlueprint;
  }) => void;
  onLoadStoryIntoStudio: (storyId: number) => void;
  loadingStory: boolean;
  onOpenSceneInStudio?: (sceneIndex: number) => void;
}

const ROLE_BADGE_MAP: Record<string, string> = {
  hook: 'bg-[#1C1915] text-[#FCD34D] border-[#1C1915]',
  context: 'bg-[#EFE9DC] text-[#4A4236] border-[#C6A45B]/45',
  twist: 'bg-amber-100 text-amber-900 border-amber-300',
  reveal: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  cta: 'bg-stone-200 text-stone-800 border-stone-300',
};

export const MbVoiceHookAlignmentPanel: React.FC<MbVoiceHookAlignmentPanelProps> = ({
  activeScript,
  stories,
  onUpdateActiveScript,
  onLoadStoryIntoStudio,
  loadingStory,
  onOpenSceneInStudio,
}) => {
  const [sourceMode, setSourceMode] = useState<'active' | 'vault'>(
    activeScript ? 'active' : 'vault'
  );
  const [vaultEpicFilter, setVaultEpicFilter] = useState<'all' | MBEpic>('all');
  const [selectedStoryId, setSelectedStoryId] = useState<number | null>(null);
  const [previewHookIdx, setPreviewHookIdx] = useState<number>(0);
  const [voiceProvider, setVoiceProvider] = useState<MBVoiceId>(
    activeScript?.voiceProvider || 'edge_neural_madhur'
  );
  const [selectedSceneIdx, setSelectedSceneIdx] = useState<number>(0);

  const [probingScope, setProbingScope] = useState<'hook' | 'full' | null>(null);
  const [probeError, setProbeError] = useState<string | null>(null);
  const [probeAudioUrl, setProbeAudioUrl] = useState<string | null>(null);
  const [probeVoiceMeta, setProbeVoiceMeta] = useState<string | null>(null);
  const [measuredScenes, setMeasuredScenes] = useState<Record<number, SceneMeasuredTiming>>({});

  // Sync mode when activeScript first loads
  useEffect(() => {
    if (activeScript) {
      setSourceMode('active');
      setVoiceProvider(activeScript.voiceProvider || 'edge_neural_madhur');
      setPreviewHookIdx(activeScript.selectedHookIndex || 0);
      setMeasuredScenes({});
      setProbeAudioUrl(null);
      setProbeVoiceMeta(null);
      setProbeError(null);
    }
  }, [activeScript?.id]);

  // Pick initial vault story automatically when vault mode is active
  const filteredStories = useMemo(() => {
    if (vaultEpicFilter === 'all') return stories;
    return stories.filter((s) => s.epic === vaultEpicFilter);
  }, [stories, vaultEpicFilter]);

  useEffect(() => {
    if (filteredStories.length === 0) return;
    if (!selectedStoryId || !filteredStories.some((s) => s.id === selectedStoryId)) {
      setSelectedStoryId(filteredStories[0].id);
    }
  }, [filteredStories, selectedStoryId]);

  const { data: vaultValidate, isLoading: validateLoading } = useQuery({
    queryKey: ['mb-vault-validate'],
    queryFn: () => apiFetch<VaultValidateSummary>('/mb/stories/validate'),
    staleTime: 60_000,
  });

  const inspectedStory = useMemo(
    () => filteredStories.find((s) => s.id === selectedStoryId) || filteredStories[0] || null,
    [filteredStories, selectedStoryId]
  );

  const effectiveIsActive = sourceMode === 'active' && Boolean(activeScript);

  const targetBlueprint: MBScriptBlueprint | null = useMemo(() => {
    if (effectiveIsActive && activeScript) {
      return {
        ...activeScript.script,
        selectedHookIndex: activeScript.selectedHookIndex ?? activeScript.script.selectedHookIndex ?? 0,
      };
    }
    if (inspectedStory) {
      return {
        ...inspectedStory.script,
        selectedHookIndex: previewHookIdx,
      };
    }
    return null;
  }, [effectiveIsActive, activeScript, inspectedStory, previewHookIdx]);

  const alignmentReport = useMemo(() => {
    if (!targetBlueprint || !targetBlueprint.scenes?.length) return null;
    return analyzeScriptVoiceHookAlignment({
      blueprint: targetBlueprint,
      measuredScenes,
    });
  }, [targetBlueprint, measuredScenes]);

  useEffect(() => {
    if (alignmentReport && selectedSceneIdx >= alignmentReport.scenes.length) {
      setSelectedSceneIdx(0);
    }
  }, [alignmentReport, selectedSceneIdx]);

  const handleSelectTarget = (mode: 'active' | 'vault', nextStoryId?: number) => {
    setSourceMode(mode);
    if (nextStoryId !== undefined) setSelectedStoryId(nextStoryId);
    setMeasuredScenes({});
    setProbeAudioUrl(null);
    setProbeVoiceMeta(null);
    setProbeError(null);
    setSelectedSceneIdx(0);
    if (mode === 'vault') setPreviewHookIdx(0);
  };

  const handleSelectHookVariant = (hookIdx: number) => {
    setMeasuredScenes({});
    setProbeAudioUrl(null);
    setProbeVoiceMeta(null);
    setProbeError(null);
    if (effectiveIsActive && activeScript && targetBlueprint) {
      const nextBp: MBScriptBlueprint = {
        ...targetBlueprint,
        selectedHookIndex: hookIdx,
      };
      onUpdateActiveScript({
        selectedHookIndex: hookIdx,
        script: nextBp,
      });
    } else {
      setPreviewHookIdx(hookIdx);
    }
  };

  const handleProbeAudio = async (scope: 'hook' | 'full') => {
    if (!targetBlueprint) return;
    setProbingScope(scope);
    setProbeError(null);
    try {
      const overrideTexts =
        effectiveIsActive && targetBlueprint.scenes
          ? targetBlueprint.scenes.map((sc, idx) => ({
              sceneIndex: idx,
              text:
                idx === 0
                  ? (
                      targetBlueprint.hooks?.[targetBlueprint.selectedHookIndex]?.spokenDevanagari ||
                      sc.narrationDevanagari ||
                      targetBlueprint.hooks?.[targetBlueprint.selectedHookIndex]?.spokenLine ||
                      sc.narrationLine ||
                      ''
                    ).trim()
                  : (sc.narrationDevanagari || sc.narrationLine || '').trim(),
            }))
          : undefined;

      const res = await apiFetch<ProbeResponse>('/mb/alignment/probe', {
        method: 'POST',
        body: JSON.stringify({
          scriptId: effectiveIsActive && activeScript ? activeScript.id : undefined,
          storyId: !effectiveIsActive && inspectedStory ? inspectedStory.id : undefined,
          hookIndex: targetBlueprint.selectedHookIndex || 0,
          voiceProvider,
          scope,
          overrideTexts: scope === 'hook' && overrideTexts ? overrideTexts.slice(0, 1) : overrideTexts,
        }),
      });

      setMeasuredScenes((prev) => {
        const next = { ...prev };
        for (const item of res.scenes) {
          next[item.sceneIndex] = {
            sceneIndex: item.sceneIndex,
            measuredDurationSec: item.measuredDurationSec,
            leadingTrimSec: item.leadingTrimSec,
            wordBoundaries: item.wordBoundaries,
            voiceName: item.voiceName,
          };
        }
        return next;
      });
      if (res.hookAudioDataUrl) {
        setProbeAudioUrl(res.hookAudioDataUrl);
      }
      setProbeVoiceMeta(
        `${res.voiceName}${res.fallbackUsed ? ' (fallback)' : ''} · ${
          res.scenes.reduce((acc, s) => acc + (s.wordBoundaries?.length || 0), 0)
        } WordBoundary tokens`
      );
    } catch (err) {
      setProbeError(err instanceof Error ? err.message : 'Failed to measure Hindi voice timeline.');
    } finally {
      setProbingScope(null);
    }
  };

  const handleSyncHookToScene0 = () => {
    if (!effectiveIsActive || !activeScript) return;
    const synced = syncScene0WithSelectedHook({
      ...activeScript.script,
      selectedHookIndex: activeScript.selectedHookIndex,
    });
    onUpdateActiveScript({ script: synced });
    setMeasuredScenes({});
  };

  const handleRebalanceDurations = () => {
    if (!effectiveIsActive || !activeScript) return;
    const rebalanced = rebalanceSceneDurationsToSpeech(
      {
        ...activeScript.script,
        selectedHookIndex: activeScript.selectedHookIndex,
      },
      measuredScenes
    );
    onUpdateActiveScript({ script: rebalanced });
  };

  const selectedSceneDetail =
    alignmentReport?.scenes[selectedSceneIdx] || alignmentReport?.scenes[0] || null;

  const vaultPassRate =
    vaultValidate && vaultValidate.totalStories > 0
      ? Math.round((vaultValidate.inRange60To120 / vaultValidate.totalStories) * 100)
      : null;

  return (
    <div className="space-y-4" data-testid="voice-hook-alignment-panel">
      {/* Top Checker Header + Vault Summary Strip */}
      <div className="bg-white rounded-xl border border-[#C6A45B]/45 p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#9A7225]">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Voice Hook &amp; Audio Timeline Alignment Checker</span>
            </div>
            <h2 className="font-display text-lg font-semibold text-[#1C1915]">
              Verify Hindi Script Sync, Hook Variants &amp; Word-Level Beat Timelines
            </h2>
            <p className="text-xs text-[#6E6557] max-w-3xl">
              Compare your opening Hindi hook against Scene 1 narration, audit Devanagari voiceover density across every scene, and probe live Edge Neural Hindi TTS to measure millisecond WordBoundary caption sync.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 w-full lg:w-auto">
            <div className="px-3 py-2 rounded-lg bg-[#F8F5EE] border border-[#C6A45B]/35">
              <div className="text-[10px] uppercase tracking-wider text-[#6E6557]">Stories Audited</div>
              <div className="text-base font-bold text-[#1C1915] tabular-nums">
                {validateLoading ? '—' : vaultValidate?.totalStories ?? stories.length}
              </div>
            </div>
            <div className="px-3 py-2 rounded-lg bg-[#F8F5EE] border border-[#C6A45B]/35">
              <div className="text-[10px] uppercase tracking-wider text-[#6E6557]">60–120s Sync Ready</div>
              <div className="text-base font-bold text-emerald-700 tabular-nums">
                {validateLoading
                  ? '—'
                  : vaultValidate
                    ? `${vaultValidate.inRange60To120} (${vaultPassRate}%)`
                    : '—'}
              </div>
            </div>
            <div className="px-3 py-2 rounded-lg bg-[#F8F5EE] border border-[#C6A45B]/35">
              <div className="text-[10px] uppercase tracking-wider text-[#6E6557]">Structural Errors</div>
              <div
                className={`text-base font-bold tabular-nums ${
                  (vaultValidate?.totalErrors ?? 0) === 0 ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                {validateLoading ? '—' : vaultValidate?.totalErrors ?? 0}
              </div>
            </div>
            <div className="px-3 py-2 rounded-lg bg-[#F8F5EE] border border-[#C6A45B]/35">
              <div className="text-[10px] uppercase tracking-wider text-[#6E6557]">Under 60s</div>
              <div className="text-base font-bold text-[#7A5615] tabular-nums">
                {validateLoading ? '—' : vaultValidate?.shortUnder60 ?? 0}
              </div>
            </div>
          </div>
        </div>

        {/* Target Script / Story Selector & Live TTS Probe Bar */}
        <div className="pt-3 border-t border-[#C6A45B]/25 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {activeScript && (
              <button
                type="button"
                onClick={() => handleSelectTarget('active')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                  effectiveIsActive
                    ? 'bg-[#1C1915] text-[#FCD34D] border-[#1C1915]'
                    : 'bg-[#F8F5EE] text-[#4A4236] border-[#C6A45B]/35 hover:bg-[#EFE9DC]'
                }`}
              >
                Active Studio Script: {activeScript.title.slice(0, 32)}
                {activeScript.title.length > 32 ? '…' : ''}
              </button>
            )}

            <button
              type="button"
              onClick={() => handleSelectTarget('vault')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                !effectiveIsActive
                  ? 'bg-[#1C1915] text-[#FCD34D] border-[#1C1915]'
                  : 'bg-[#F8F5EE] text-[#4A4236] border-[#C6A45B]/35 hover:bg-[#EFE9DC]'
              }`}
            >
              Inspect Vault Story ({stories.length})
            </button>

            {!effectiveIsActive && (
              <>
                <select
                  aria-label="Filter vault stories by epic"
                  value={vaultEpicFilter}
                  onChange={(e) => setVaultEpicFilter(e.target.value as 'all' | MBEpic)}
                  className="px-2.5 py-1.5 rounded-lg bg-[#F8F5EE] border border-[#C6A45B]/35 text-xs text-[#1C1915]"
                >
                  <option value="all">All Epics</option>
                  <option value="mahabharata">Mahabharata</option>
                  <option value="ramayana">Ramayana</option>
                  <option value="connection">Epic Connections</option>
                </select>

                <select
                  aria-label="Select story to check alignment"
                  value={inspectedStory?.id || ''}
                  onChange={(e) => handleSelectTarget('vault', Number(e.target.value))}
                  className="px-2.5 py-1.5 rounded-lg bg-[#F8F5EE] border border-[#C6A45B]/35 text-xs text-[#1C1915] max-w-[290px]"
                >
                  {filteredStories.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.title}
                    </option>
                  ))}
                </select>

                {inspectedStory && (
                  <button
                    type="button"
                    disabled={loadingStory}
                    onClick={() => onLoadStoryIntoStudio(inspectedStory.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#D99B32] hover:bg-[#C68923] text-[#1C1915] text-xs font-bold disabled:opacity-50"
                  >
                    {loadingStory ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wand2 className="h-3.5 w-3.5" />}
                    <span>Load into Studio</span>
                  </button>
                )}
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Hindi voice provider for timing probe"
              value={voiceProvider}
              onChange={(e) => {
                const nextVoice = e.target.value as MBVoiceId;
                setVoiceProvider(nextVoice);
                if (effectiveIsActive) onUpdateActiveScript({ voiceProvider: nextVoice });
              }}
              className="px-2.5 py-1.5 rounded-lg bg-[#F8F5EE] border border-[#C6A45B]/35 text-xs text-[#1C1915]"
            >
              {MB_ZERO_AI_VOICE_CATALOG.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              data-testid="probe-hook-audio-btn"
              disabled={!alignmentReport || probingScope !== null}
              onClick={() => handleProbeAudio('hook')}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#1C1915] hover:bg-[#332B21] text-[#FCD34D] text-xs font-semibold disabled:opacity-50"
            >
              {probingScope === 'hook' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Mic className="h-3.5 w-3.5" />
              )}
              <span>{probingScope === 'hook' ? 'Probing Hook...' : 'Probe Hook Audio (TTS)'}</span>
            </button>

            <button
              type="button"
              data-testid="probe-full-timeline-btn"
              disabled={!alignmentReport || probingScope !== null}
              onClick={() => handleProbeAudio('full')}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#FDF4DF] hover:bg-[#F5E4BC] border border-[#D99B32] text-[#7A5615] text-xs font-semibold disabled:opacity-50"
            >
              {probingScope === 'full' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <AudioWaveform className="h-3.5 w-3.5" />
              )}
              <span>{probingScope === 'full' ? 'Measuring Scenes...' : 'Measure Full Scene Timeline'}</span>
            </button>
          </div>
        </div>

        {probeError && (
          <div className="px-3.5 py-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-900 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-red-700 shrink-0" />
            <span>{probeError}</span>
          </div>
        )}
      </div>

      {!alignmentReport ? (
        <div className="bg-white rounded-xl border border-[#C6A45B]/35 p-8 text-center text-sm text-[#6E6557]">
          No scenes found for the selected script or story. Load a story from the Story Vault to verify Hindi hook &amp; timeline sync.
        </div>
      ) : (
        <>
          {/* Summary Status & Sync Diagnostics */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="bg-white rounded-xl border border-[#C6A45B]/40 p-4 space-y-1">
              <div className="text-[11px] font-semibold text-[#6E6557]">Overall Sync Status</div>
              <div className="flex items-center gap-2">
                {alignmentReport.overallStatus === 'aligned' ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
                ) : (
                  <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0" />
                )}
                <span
                  className={`text-sm font-bold ${
                    alignmentReport.overallStatus === 'aligned'
                      ? 'text-emerald-800'
                      : alignmentReport.overallStatus === 'drift_warning'
                        ? 'text-amber-800'
                        : 'text-red-800'
                  }`}
                >
                  {alignmentReport.overallStatus === 'aligned'
                    ? 'Hook & Audio Synced'
                    : alignmentReport.overallStatus === 'drift_warning'
                      ? 'Minor Timing Drift'
                      : 'Hook / Script Mismatch'}
                </span>
              </div>
              <div className="text-[11px] text-[#6E6557]">
                {alignmentReport.driftAlertCount} scene(s) with ≥2.2s drift
              </div>
            </div>

            <div className="bg-white rounded-xl border border-[#C6A45B]/40 p-4 space-y-1">
              <div className="text-[11px] font-semibold text-[#6E6557]">Hook ↔ Scene 1 Match</div>
              <div className="text-sm font-bold text-[#1C1915]">
                {alignmentReport.hookSyncStatus === 'exact_match'
                  ? 'Exact Hook ↔ Scene 1 Sync'
                  : alignmentReport.hookSyncStatus === 'normalized_match'
                    ? 'Normalized Hindi Match'
                    : 'Hook Differs from Scene 1'}
              </div>
              <div className="text-[11px] text-[#6E6557]">
                Devanagari:{' '}
                <span className="font-semibold text-[#1C1915]">
                  {alignmentReport.devanagariSyncStatus === 'synced'
                    ? 'Synced'
                    : alignmentReport.devanagariSyncStatus.replace('_', ' ')}
                </span>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-[#C6A45B]/40 p-4 space-y-1">
              <div className="text-[11px] font-semibold text-[#6E6557]">Planned vs Hindi Speech</div>
              <div className="text-sm font-bold text-[#1C1915] tabular-nums">
                {alignmentReport.totalPlannedSec}s planned → {alignmentReport.totalEstimatedSpeechSec}s est
              </div>
              <div className="text-[11px] text-[#6E6557] tabular-nums">
                {alignmentReport.totalWords} Hindi words ({alignmentReport.scenes.length} scenes)
              </div>
            </div>

            <div className="bg-white rounded-xl border border-[#C6A45B]/40 p-4 space-y-1">
              <div className="text-[11px] font-semibold text-[#6E6557]">Effective Audio Timeline</div>
              <div className="text-sm font-bold text-[#1C1915] tabular-nums">
                {alignmentReport.totalMeasuredAudioSec !== null &&
                Object.keys(measuredScenes).length >= alignmentReport.scenes.length
                  ? `${alignmentReport.totalMeasuredAudioSec}s measured TTS`
                  : `${alignmentReport.totalEffectiveTimelineSec}s timeline`}
              </div>
              <div className="text-[11px] text-[#6E6557] tabular-nums">
                {Object.keys(measuredScenes).length > 0 &&
                Object.keys(measuredScenes).length < alignmentReport.scenes.length
                  ? `${Object.keys(measuredScenes).length}/${alignmentReport.scenes.length} scene(s) probed (${alignmentReport.totalMeasuredAudioSec}s)`
                  : alignmentReport.durationIn60To120Range
                    ? 'Within 60–120s Shorts/Reels window'
                    : 'Outside 60–120s duration window'}
              </div>
            </div>
          </div>

          {/* Opening Hook vs Scene 1 Sync Verification + Live Audio Playback */}
          <div className="bg-white rounded-xl border border-[#C6A45B]/45 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#9A7225]">
                  Opening Hook Sync (0.0s Boom Trigger)
                </div>
                <h3 className="font-display text-base font-semibold text-[#1C1915]">
                  {alignmentReport.title}
                </h3>
                {!effectiveIsActive && inspectedStory && (
                  <p className="text-[11px] text-[#6E6557]">
                    {MB_EPIC_LABELS[inspectedStory.epic]} · {MB_PILLAR_LABELS[inspectedStory.pillar]} ·{' '}
                    {inspectedStory.sourceRef}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {targetBlueprint?.hooks?.map((hk, idx) => {
                  const selected = idx === alignmentReport.activeHookIndex;
                  return (
                    <button
                      key={`${hk.mood}-${idx}`}
                      type="button"
                      onClick={() => handleSelectHookVariant(idx)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                        selected
                          ? 'bg-[#D99B32] text-[#1C1915] border-[#B47F20]'
                          : 'bg-[#F8F5EE] text-[#4A4236] border-[#C6A45B]/35 hover:bg-[#EFE9DC]'
                      }`}
                    >
                      Hook #{idx + 1}: {hk.label}
                    </button>
                  );
                })}

                {effectiveIsActive && (
                  <>
                    <button
                      type="button"
                      disabled={alignmentReport.hookSyncStatus === 'exact_match'}
                      onClick={handleSyncHookToScene0}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1C1915] hover:bg-[#332B21] text-[#FCD34D] text-xs font-semibold disabled:opacity-45"
                    >
                      <GitCompareArrows className="h-3.5 w-3.5" />
                      <span>Sync Scene 1 to Active Hook</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleRebalanceDurations}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FDF4DF] hover:bg-[#F5E4BC] border border-[#D99B32] text-[#7A5615] text-xs font-semibold"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>Rebalance Durations to Speech</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              <div className="rounded-lg bg-[#F8F5EE] border border-[#C6A45B]/35 p-3.5 space-y-2">
                <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#7A5615]">
                  <span>Selected Hook ({alignmentReport.activeHookLabel})</span>
                  <span>On-Screen: {alignmentReport.hookOnScreenText || '—'}</span>
                </div>
                <p className="text-xs text-[#1C1915] font-medium leading-relaxed">
                  {alignmentReport.activeHookLine || '—'}
                </p>
                {alignmentReport.activeHookDevanagari &&
                  normalizeHindiForSyncCompare(alignmentReport.activeHookDevanagari) !==
                    normalizeHindiForSyncCompare(alignmentReport.activeHookLine) && (
                    <p className="text-sm text-[#4A4236] font-medium leading-relaxed pt-1 border-t border-[#C6A45B]/25">
                      {alignmentReport.activeHookDevanagari}
                    </p>
                  )}
              </div>

              <div className="rounded-lg bg-[#F8F5EE] border border-[#C6A45B]/35 p-3.5 space-y-2">
                <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#7A5615]">
                  <span>Scene 1 Audio Track (Used in Render)</span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      alignmentReport.hookSyncStatus === 'mismatch'
                        ? 'bg-red-100 text-red-800'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {alignmentReport.hookSyncStatus === 'exact_match'
                      ? 'Exact Sync'
                      : alignmentReport.hookSyncStatus === 'normalized_match'
                        ? 'Matched'
                        : 'Differs'}
                  </span>
                </div>
                <p className="text-xs text-[#1C1915] font-medium leading-relaxed">
                  {alignmentReport.scene0Line || '—'}
                </p>
                {alignmentReport.scene0Devanagari &&
                  normalizeHindiForSyncCompare(alignmentReport.scene0Devanagari) !==
                    normalizeHindiForSyncCompare(alignmentReport.scene0Line) && (
                    <p className="text-sm text-[#4A4236] font-medium leading-relaxed pt-1 border-t border-[#C6A45B]/25">
                      {alignmentReport.scene0Devanagari}
                    </p>
                  )}
              </div>
            </div>

            {probeAudioUrl && (
              <div
                data-testid="probe-hook-audio-player"
                className="rounded-lg bg-[#FFFBF2] border border-[#C6A45B]/55 p-3.5 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="h-8 w-8 rounded-lg bg-[#1C1915] text-[#FCD34D] flex items-center justify-center shrink-0">
                    <Volume2 className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#1C1915]">
                      Measured Hook Audio ·{' '}
                      {measuredScenes[0]?.measuredDurationSec?.toFixed(2) ?? '—'}s actual speech
                    </div>
                    <div className="text-[11px] text-[#6E6557] truncate">
                      {probeVoiceMeta || 'Edge Neural Hindi TTS'}
                    </div>
                  </div>
                </div>
                <audio controls src={probeAudioUrl} className="h-9 max-w-full sm:w-[340px]" />
              </div>
            )}
          </div>

          {/* Visual Proportional Audio & Script Timeline Track */}
          <div className="bg-white rounded-xl border border-[#C6A45B]/45 p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#9A7225]" />
                <h3 className="font-display text-base font-semibold text-[#1C1915]">
                  Audio &amp; Visual Timeline Track (0.0s → {alignmentReport.totalEffectiveTimelineSec}s)
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#6E6557]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-emerald-600 inline-block" /> Synced (&lt;0.9s Δ)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-amber-500 inline-block" /> Minor Drift (0.9–2.2s Δ)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-red-600 inline-block" /> Drift Alert (≥2.2s Δ)
                </span>
              </div>
            </div>

            <div className="flex w-full gap-1 overflow-x-auto pb-1">
              {alignmentReport.scenes.map((sc) => {
                const span = Math.max(2, sc.endSec - sc.startSec);
                const pct =
                  alignmentReport.totalEffectiveTimelineSec > 0
                    ? Math.max(8, (span / alignmentReport.totalEffectiveTimelineSec) * 100)
                    : 15;
                const isSelected = sc.index === (selectedSceneDetail?.index ?? 0);
                const barColor =
                  sc.driftSeverity === 'synced'
                    ? 'bg-emerald-50 border-emerald-400 text-emerald-950'
                    : sc.driftSeverity === 'minor_drift'
                      ? 'bg-amber-50 border-amber-400 text-amber-950'
                      : 'bg-red-50 border-red-400 text-red-950';

                return (
                  <button
                    key={sc.index}
                    type="button"
                    onClick={() => setSelectedSceneIdx(sc.index)}
                    style={{ width: `${pct}%`, minWidth: '88px' }}
                    className={`text-left rounded-lg border p-2 transition-all ${barColor} ${
                      isSelected ? 'ring-2 ring-[#1C1915] shadow-sm' : 'hover:opacity-90'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 text-[10px] font-bold uppercase">
                      <span>S{sc.index + 1} · {sc.role}</span>
                      <span className="tabular-nums">{sc.effectiveAudioSec.toFixed(1)}s</span>
                    </div>
                    <div className="text-[10px] opacity-80 tabular-nums mt-0.5">
                      {sc.startSec.toFixed(1)}s–{sc.endSec.toFixed(1)}s
                    </div>
                    {sc.sfxCue && (
                      <div className="mt-1 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#1C1915] text-[#FCD34D] text-[9px] font-bold uppercase">
                        <Sparkles className="h-2.5 w-2.5" />
                        <span>{sc.sfxCue}</span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Scene Matrix + Word-Level Caption Beats Inspector */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
            {/* Left: Scene Sync Table */}
            <div className="xl:col-span-7 bg-white rounded-xl border border-[#C6A45B]/45 overflow-hidden">
              <div className="px-4 py-3 border-b border-[#C6A45B]/25 flex items-center justify-between">
                <h3 className="font-display text-sm font-semibold text-[#1C1915]">
                  Scene-by-Scene Voice &amp; Script Synchronization
                </h3>
                <span className="text-[11px] text-[#6E6557]">Click a scene row to inspect caption beats</span>
              </div>

              <div className="divide-y divide-[#C6A45B]/20">
                {alignmentReport.scenes.map((sc) => {
                  const selected = sc.index === (selectedSceneDetail?.index ?? 0);
                  const deltaSign = sc.deltaSec > 0 ? `+${sc.deltaSec.toFixed(1)}s` : `${sc.deltaSec.toFixed(1)}s`;
                  return (
                    <button
                      key={sc.index}
                      type="button"
                      onClick={() => setSelectedSceneIdx(sc.index)}
                      className={`w-full text-left px-4 py-3 transition-colors flex flex-wrap items-center justify-between gap-2 ${
                        selected ? 'bg-[#FFFBF2]' : 'hover:bg-[#F8F5EE]'
                      }`}
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold text-[#1C1915] tabular-nums">
                            Scene {sc.index + 1}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded border text-[10px] font-bold uppercase ${
                              ROLE_BADGE_MAP[sc.role] || 'bg-stone-100 text-stone-800 border-stone-300'
                            }`}
                          >
                            {sc.role}
                          </span>
                          {sc.hookShift && (
                            <span className="px-2 py-0.5 rounded bg-[#FDF4DF] border border-[#D99B32] text-[#7A5615] text-[10px] font-semibold">
                              Hook Shift Whoosh
                            </span>
                          )}
                          {!sc.hasDevanagari && (
                            <span className="px-2 py-0.5 rounded bg-red-100 text-red-800 text-[10px] font-bold">
                              Missing Devanagari
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#4A4236] line-clamp-1">{sc.spokenText}</p>
                      </div>

                      <div className="flex items-center gap-3 text-right shrink-0">
                        <div>
                          <div className="text-[11px] font-semibold text-[#1C1915] tabular-nums">
                            {sc.plannedSec.toFixed(1)}s → {sc.effectiveAudioSec.toFixed(1)}s
                          </div>
                          <div className="text-[10px] text-[#6E6557] tabular-nums">
                            {sc.wordCount} words · {sc.beats.length} beats
                            {sc.measuredAudioSec !== null ? ' · TTS measured' : ' · Est speech'}
                          </div>
                        </div>
                        <span
                          className={`px-2 py-1 rounded text-[11px] font-bold tabular-nums min-w-[60px] text-center ${
                            sc.driftSeverity === 'synced'
                              ? 'bg-emerald-100 text-emerald-800'
                              : sc.driftSeverity === 'minor_drift'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-red-100 text-red-800'
                          }`}
                        >
                          Δ {deltaSign}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right: Word-Level Kinetic Caption Beats for Selected Scene */}
            <div className="xl:col-span-5 bg-white rounded-xl border border-[#C6A45B]/45 p-4 space-y-3">
              {selectedSceneDetail && (
                <>
                  <div className="flex flex-wrap items-start justify-between gap-2 pb-2 border-b border-[#C6A45B]/25">
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[#9A7225]">
                        Scene {selectedSceneDetail.index + 1} Caption Beats ({selectedSceneDetail.startSec.toFixed(1)}s–{selectedSceneDetail.endSec.toFixed(1)}s)
                      </div>
                      <h4 className="font-display text-sm font-semibold text-[#1C1915]">
                        {selectedSceneDetail.label}
                      </h4>
                    </div>

                    {effectiveIsActive && onOpenSceneInStudio && (
                      <button
                        type="button"
                        onClick={() => onOpenSceneInStudio(selectedSceneDetail.index)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#F8F5EE] hover:bg-[#EFE9DC] border border-[#C6A45B]/40 text-[11px] font-semibold text-[#1C1915]"
                      >
                        <Play className="h-3 w-3" />
                        <span>Edit in Studio</span>
                      </button>
                    )}
                  </div>

                  <div className="rounded-lg bg-[#F8F5EE] border border-[#C6A45B]/30 p-3 space-y-1">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#6E6557]">
                      Spoken Hindi Audio Line
                    </div>
                    <p className="text-xs text-[#1C1915] leading-relaxed">
                      {selectedSceneDetail.spokenText}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-[#6E6557]">
                      <span>Kinetic Caption Slices ({selectedSceneDetail.beats.length})</span>
                      <span>
                        {selectedSceneDetail.beats[0]?.source === 'word_boundary'
                          ? 'Exact WordBoundary Sync'
                          : 'Speech-Rate Projected'}
                      </span>
                    </div>

                    {selectedSceneDetail.beats.map((beat) => (
                      <div
                        key={beat.index}
                        className="rounded-lg border border-[#C6A45B]/30 bg-[#FFFBF2] px-3 py-2 flex items-start justify-between gap-3"
                      >
                        <div className="space-y-0.5 min-w-0">
                          <div className="flex items-center gap-2 text-[10px] font-bold text-[#7A5615]">
                            <span>BEAT {beat.index + 1}</span>
                            <span
                              className={`px-1.5 py-0.5 rounded text-[9px] uppercase ${
                                beat.source === 'word_boundary'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-stone-200 text-stone-700'
                              }`}
                            >
                              {beat.source === 'word_boundary' ? 'TTS WordBoundary' : 'Estimated'}
                            </span>
                          </div>
                          <p className="text-xs text-[#1C1915] font-medium">{beat.text}</p>
                        </div>

                        <div className="text-right shrink-0">
                          <div className="text-xs font-bold text-[#1C1915] tabular-nums">
                            {beat.startSec.toFixed(2)}s → {beat.endSec.toFixed(2)}s
                          </div>
                          <div className="text-[10px] text-[#6E6557] tabular-nums">
                            {beat.durationSec.toFixed(2)}s · {beat.wordCount}w
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
