import { useEffect, useState } from 'react';
import {
  BotFlowSchema,
  computeArchitectScore,
  type BotExecutionResult,
  type BotFlow,
  type SharedBoardEntry,
} from '@shared/bot';
import {
  DEFAULT_BOT_NAME,
  FULL_CAPABILITIES,
  MISSIONS,
  STARTER_BOT_FLOW,
  type MissionProgressSnapshot,
} from '@shared/missions';
import {
  Award,
  Bot,
  FlaskConical,
  Presentation,
  QrCode,
  Share2,
  Sparkles,
  Star,
  Users,
  Wand2,
} from 'lucide-react';
import {
  executeBot,
  shareBotForMobile,
  submitBotToGallery,
  type ServerConfig,
} from '../../lib/api';
import {
  createFreeStarterFlow,
  loadBotFlow,
  loadFreeBotFlow,
  loadMissionFlags,
  saveBotFlow,
  saveFreeBotFlow,
  saveMissionFlags,
  type StoredMissionFlags,
} from '../../lib/storage';
import { ShareQrModal } from '../ShareQrModal';
import { ArchitectScoreCard } from './ArchitectScoreCard';
import { BlockCanvas } from './BlockCanvas';
import { ChatSimulator, type ChatMessage } from './ChatSimulator';
import { FreeModePanel } from './FreeModePanel';
import { MissionsPanel } from './MissionsPanel';
import { UnderTheHoodDrawer } from './UnderTheHoodDrawer';

export interface PresenterStudioContext {
  inspectedSubmission?: SharedBoardEntry | null;
  onBackToSlides: () => void;
  onBackToGallery: () => void;
}

interface StudioModeProps {
  studentName: string;
  serverConfig: ServerConfig | null;
  onGoHome: () => void;
  /** Présent uniquement lorsque l'animateur ouvre le Studio de démonstration depuis /presenter */
  presenterContext?: PresenterStudioContext;
}

export function StudioMode({
  studentName,
  serverConfig,
  onGoHome,
  presenterContext,
}: StudioModeProps) {
  const isPresenterDemo = Boolean(presenterContext);
  const inspectedSubmission = presenterContext?.inspectedSubmission ?? null;

  const [studioMode, setStudioMode] = useState<'missions' | 'free'>('missions');
  const isFreeMode = !isPresenterDemo && studioMode === 'free';

  const [activeMissionId, setActiveMissionId] = useState<number>(
    isPresenterDemo ? 5 : 1,
  );

  const [missionFlow, setMissionFlow] = useState<BotFlow>(() => {
    if (inspectedSubmission) {
      return structuredClone(inspectedSubmission.flow);
    }
    const loaded = loadBotFlow();
    return { ...loaded, author: studentName || loaded.author };
  });

  const [freeFlow, setFreeFlow] = useState<BotFlow>(() =>
    loadFreeBotFlow(studentName || 'Élève'),
  );

  const flow = isFreeMode ? freeFlow : missionFlow;
  const setFlow = (next: BotFlow) => {
    if (isFreeMode) {
      setFreeFlow(next);
    } else {
      setMissionFlow(next);
    }
  };

  // Met à jour le canvas si l'animateur ouvre un autre bot depuis la galerie
  useEffect(() => {
    if (inspectedSubmission) {
      setMissionFlow(structuredClone(inspectedSubmission.flow));
      setMessages([]);
      setLastExecution(null);
      setActiveMissionId(5);
    }
  }, [inspectedSubmission]);

  const [flags, setFlags] = useState<StoredMissionFlags>(() => loadMissionFlags());
  const [missionsCollapsed, setMissionsCollapsed] = useState(
    Boolean(inspectedSubmission),
  );

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadingChat, setLoadingChat] = useState(false);
  const [lastExecution, setLastExecution] = useState<BotExecutionResult | null>(null);
  const [inspectedExecution, setInspectedExecution] =
    useState<BotExecutionResult | null>(null);

  const [scoreModalOpen, setScoreModalOpen] = useState(false);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [qrShareUrl, setQrShareUrl] = useState<string | null>(null);
  const [qrLoading, setQrLoading] = useState(false);
  const [qrError, setQrError] = useState<string | null>(null);
  const [sharing, setSharing] = useState(false);
  const [shareStatus, setShareStatus] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Ne persiste pas dans le localStorage élève quand l'animateur crash-teste un bot soumis
  useEffect(() => {
    if (!inspectedSubmission) {
      saveBotFlow(missionFlow);
    }
  }, [missionFlow, inspectedSubmission]);

  useEffect(() => {
    if (!isPresenterDemo) {
      saveFreeBotFlow(freeFlow);
    }
  }, [freeFlow, isPresenterDemo]);

  useEffect(() => {
    if (!isPresenterDemo) {
      saveMissionFlags(flags);
    }
  }, [flags, isPresenterDemo]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 3200);
  };

  const handleSendMessage = async (text: string, fromA2UIButton = false) => {
    const nextTurn = messages.filter((m) => m.role === 'user').length + 1;
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text,
    };
    setMessages((prev) => [...prev, userMsg]);
    setLoadingChat(true);

    try {
      const result = await executeBot({
        flow,
        message: text,
        studentName: inspectedSubmission?.author || studentName || 'Élève',
        conversationTurn: nextTurn,
      });
      setLastExecution(result);

      const hasReply = Boolean(
        result.a2ui ||
          (result.replyMessages && result.replyMessages.length > 0) ||
          (result.replyText && result.replyText.trim().length > 0) ||
          (result.replySuggestions && result.replySuggestions.length > 0),
      );

      if (hasReply) {
        setMessages((prev) => [
          ...prev,
          {
            id: `b-${Date.now()}`,
            role: 'bot',
            execution: result,
          },
        ]);
      }

      if (!isFreeMode) {
        setFlags((prev) => ({
          ...prev,
          testedCount: hasReply ? prev.testedCount + 1 : prev.testedCount,
          triggeredUncertainBranch:
            prev.triggeredUncertainBranch ||
            Boolean(result.decisionTrace?.isUncertain),
          usedRealApi: prev.usedRealApi || Boolean(result.apiTrace),
          clickedA2UIButton: prev.clickedA2UIButton || fromA2UIButton,
        }));
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'bot',
          error:
            err instanceof Error
              ? err.message
              : 'Impossible de contacter le serveur BotLab.',
        },
      ]);
    } finally {
      setLoadingChat(false);
    }
  };

  const handleInspectExecution = (exec: BotExecutionResult) => {
    setInspectedExecution(exec);
    if (!isFreeMode) {
      setFlags((prev) => ({
        ...prev,
        openedUnderTheHood: prev.openedUnderTheHood || Boolean(exec.decisionTrace),
      }));
    }
  };

  const resetFlagsForMissionOnly = (missionId: number) => {
    setFlags((prev) => ({
      ...prev,
      testedCount: missionId === 1 ? 0 : prev.testedCount,
      triggeredUncertainBranch:
        missionId === 2 ? false : prev.triggeredUncertainBranch,
      openedUnderTheHood: missionId === 2 ? false : prev.openedUnderTheHood,
      usedRealApi: missionId === 3 ? false : prev.usedRealApi,
      clickedA2UIButton: missionId === 4 ? false : prev.clickedA2UIButton,
      completedMissionIds: prev.completedMissionIds.filter(
        (id) => id !== missionId,
      ),
    }));
  };

  const handleChangeFlow = (next: BotFlow) => {
    if (!isFreeMode && flow.decision !== null && next.decision === null) {
      setFlags((prev) => ({
        ...prev,
        triggeredUncertainBranch: false,
        openedUnderTheHood: false,
      }));
    }
    setFlow(next);
  };

  const handleResetMission = (missionId: number) => {
    const target = MISSIONS.find((m) => m.id === missionId) ?? MISSIONS[0];
    let nextFlow: BotFlow;

    if (missionId === 1) {
      // Réinitialise uniquement l'étape 1 (nom, accueil et blocs racine), sans effacer un éventuel routeur déjà créé
      nextFlow = {
        ...flow,
        name: DEFAULT_BOT_NAME,
        author: studentName || flow.author || 'Élève',
        input: structuredClone(STARTER_BOT_FLOW.input),
        rootBlocks: [],
      };
    } else if (missionId === 2) {
      // Réinitialise uniquement le Routeur Décision (étape 2) en conservant le bot de l'étape 1
      nextFlow = {
        ...flow,
        decision: null,
      };
    } else if (missionId === 3) {
      // Retire uniquement les blocs Appel API (étape 3) en conservant le reste (identité, accueil, routeur)
      const stripApis = (blocks: BotFlow['rootBlocks']) =>
        blocks.filter((b) => b.type !== 'api');
      nextFlow = {
        ...flow,
        rootBlocks: stripApis(flow.rootBlocks),
        decision: flow.decision
          ? {
              ...flow.decision,
              branches: flow.decision.branches.map((br) => ({
                ...br,
                blocks: stripApis(br.blocks),
              })),
            }
          : structuredClone(target.starterFlow.decision),
      };
    } else if (missionId === 4) {
      // Retire uniquement les blocs Cerveau LLM et Interface A2UI (étape 4) en conservant routeur + API
      const stripM4 = (blocks: BotFlow['rootBlocks']) =>
        blocks.filter((b) => b.type !== 'llm' && b.type !== 'a2ui');
      const hasAnyApi = [
        ...flow.rootBlocks,
        ...(flow.decision ? flow.decision.branches.flatMap((b) => b.blocks) : []),
      ].some((b) => b.type === 'api');

      nextFlow = hasAnyApi
        ? {
            ...flow,
            rootBlocks: stripM4(flow.rootBlocks),
            decision: flow.decision
              ? {
                  ...flow.decision,
                  branches: flow.decision.branches.map((br) => ({
                    ...br,
                    blocks: stripM4(br.blocks),
                  })),
                }
              : null,
          }
        : {
            ...structuredClone(target.starterFlow),
            name: flow.name !== DEFAULT_BOT_NAME ? flow.name : target.starterFlow.name,
            author: studentName || 'Élève',
          };
    } else {
      // Mission 5 (projet libre) : repart d'un projet vierge sans toucher à la validation des étapes 1 à 4
      nextFlow = {
        ...structuredClone(target.starterFlow),
        author: studentName || 'Élève',
      };
    }

    setActiveMissionId(missionId);
    setFlow(nextFlow);
    setMessages([]);
    setLastExecution(null);
    setInspectedExecution(null);
    resetFlagsForMissionOnly(missionId);
    showToast(`Mission ${missionId} réinitialisée (les autres étapes sont conservées).`);
  };

  const handleLoadSolution = (solution: BotFlow, missionId: number) => {
    const cloned: BotFlow = {
      ...structuredClone(solution),
      author: studentName || 'Élève',
    };
    setActiveMissionId(missionId);
    setFlow(cloned);
    setLastExecution(null);
    setMessages([]);
    resetFlagsForMissionOnly(missionId);
    showToast(`Exemple corrigé de la Mission ${missionId} chargé. Teste-le à droite.`);
  };

  const handleSwitchStudioMode = (mode: 'missions' | 'free') => {
    if (mode === studioMode) return;
    setStudioMode(mode);
    setMessages([]);
    setLastExecution(null);
    setInspectedExecution(null);
    showToast(
      mode === 'free'
        ? 'Mode libre activé : toutes les briques sont débloquées !'
        : 'Retour au parcours guidé (5 missions).',
    );
  };

  const handleResetFreeBot = () => {
    setFreeFlow(createFreeStarterFlow(studentName || 'Élève'));
    setMessages([]);
    setLastExecution(null);
    setInspectedExecution(null);
    showToast('Nouveau bot vierge prêt en Mode libre (tes missions sont conservées).');
  };

  const handleCopyMissionBotToFree = () => {
    setFreeFlow({
      ...structuredClone(missionFlow),
      id: `free-bot-${Date.now()}`,
      author: studentName || missionFlow.author || 'Élève',
    });
    setMessages([]);
    setLastExecution(null);
    setInspectedExecution(null);
    showToast('Bot des missions copié en Mode libre : tu peux le personnaliser sans limite !');
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(flow, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const safeName = flow.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    a.href = url;
    a.download = `${safeName || 'mon-botlab'}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Ton bot a été exporté en JSON.');
  };

  const handleImportJson = (rawJson: string) => {
    try {
      const parsed = BotFlowSchema.safeParse(JSON.parse(rawJson));
      if (!parsed.success) {
        showToast('Fichier JSON invalide pour BotLab.');
        return;
      }
      setFlow({ ...parsed.data, author: studentName || parsed.data.author });
      setScoreModalOpen(false);
      showToast(`Bot « ${parsed.data.name} » importé avec succès.`);
    } catch {
      showToast('Impossible de lire ce fichier JSON.');
    }
  };

  const handleShareToBoard = async () => {
    setSharing(true);
    setShareStatus(null);
    try {
      const resp = await submitBotToGallery({
        author: studentName || 'Élève',
        botName: flow.name,
        flow,
      });
      const msg = resp.updated
        ? 'Ton bot a été mis à jour sur le tableau de l’animateur.'
        : 'Bot envoyé sur le tableau de l’animateur.';
      setShareStatus(msg);
      showToast(msg);
    } catch (err) {
      const errMsg =
        err instanceof Error ? err.message : 'Erreur lors du partage.';
      setShareStatus(errMsg);
      showToast(errMsg);
    } finally {
      setSharing(false);
    }
  };

  const handleOpenQrShare = async () => {
    setQrModalOpen(true);
    setQrLoading(true);
    setQrError(null);
    setQrShareUrl(null);
    try {
      const resp = await shareBotForMobile({
        author: inspectedSubmission?.author || studentName || 'Élève',
        botName: flow.name.trim() || 'Mon Bot',
        flow,
      });
      setQrShareUrl(`${window.location.origin}${resp.urlPath}`);
    } catch (err) {
      setQrError(
        err instanceof Error
          ? err.message
          : 'Impossible de générer le QR Code pour le moment.',
      );
    } finally {
      setQrLoading(false);
    }
  };

  const progressSnapshot: MissionProgressSnapshot = {
    ...flags,
    lastExecution,
  };

  const activeMission =
    MISSIONS.find((m) => m.id === activeMissionId) ?? MISSIONS[0];
  const isActiveMissionComplete = activeMission.checklist.every((item) =>
    item.check(flow, progressSnapshot),
  );

  useEffect(() => {
    if (isPresenterDemo || isFreeMode || !isActiveMissionComplete) return;
    setFlags((prev) => {
      if (prev.completedMissionIds.includes(activeMissionId)) return prev;
      return {
        ...prev,
        completedMissionIds: [...prev.completedMissionIds, activeMissionId],
      };
    });
  }, [activeMissionId, isActiveMissionComplete, isFreeMode, isPresenterDemo]);
  // En mode démo animateur ou en Mode libre, tous les outils sont actifs ;
  // en mode Parcours guidé, seuls les éléments requis pour la mission active sont activés.
  const capabilities =
    isPresenterDemo || isFreeMode
      ? FULL_CAPABILITIES
      : activeMission.capabilities;

  const architectScore = computeArchitectScore(flow);
  const showDemoBadge =
    serverConfig?.demoMode || lastExecution?.metrics.usedDemoFallback;

  return (
    <div className="h-screen flex flex-col bg-slate-50 overflow-hidden">
      {/* Barre supérieure épurée selon l'étape en cours */}
      <header className="h-14 border-b border-slate-200 bg-white px-4 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={
              presenterContext ? presenterContext.onBackToSlides : onGoHome
            }
            className="flex items-center gap-2 hover:opacity-80 cursor-pointer shrink-0"
          >
            <div
              className={`w-8 h-8 rounded-lg text-white flex items-center justify-center ${
                isPresenterDemo ? 'bg-slate-900' : 'bg-blue-600'
              }`}
            >
              <Bot className="w-4 h-4" />
            </div>
            <span className="font-extrabold text-sm text-slate-900">BotLab</span>
            {serverConfig?.version && (
              <span
                title={
                  serverConfig.buildSha
                    ? `Build ${serverConfig.buildSha}`
                    : undefined
                }
                className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-500"
              >
                v{serverConfig.version}
              </span>
            )}
          </button>

          <span className="text-slate-300 hidden sm:inline">|</span>

          {inspectedSubmission ? (
            <div className="flex items-center gap-2 min-w-0">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-800 border border-indigo-200 truncate">
                <FlaskConical className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  Test au tableau : « {inspectedSubmission.botName} » par{' '}
                  {inspectedSubmission.author}
                </span>
              </span>
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-2 min-w-0">
              <span className="text-xs text-slate-500">
                {isPresenterDemo ? 'Studio de démo' : 'Atelier de'}
              </span>
              <span className="text-xs font-extrabold text-slate-900 px-2 py-0.5 rounded-md bg-slate-100 truncate max-w-[130px]">
                {isPresenterDemo ? 'Animateur' : studentName || 'Élève'}
              </span>
              {!isPresenterDemo && (
                <div className="inline-flex rounded-lg bg-slate-100 p-0.5 border border-slate-200">
                  <button
                    id="btn-mode-missions"
                    type="button"
                    onClick={() => handleSwitchStudioMode('missions')}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                      !isFreeMode
                        ? 'bg-white text-blue-700 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Parcours ({activeMission.id}/5)
                  </button>
                  <button
                    id="btn-mode-free"
                    type="button"
                    onClick={() => handleSwitchStudioMode('free')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                      isFreeMode
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Wand2 className="w-3 h-3" />
                    <span>Mode libre</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {showDemoBadge && (
            <span className="hidden xl:inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 shrink-0">
              <Sparkles className="w-3 h-3" />
              Mode Démo locale
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            id="btn-header-qr-mobile"
            type="button"
            onClick={() => void handleOpenQrShare()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-800 text-xs font-extrabold cursor-pointer transition-colors"
            title="Afficher le QR Code pour ouvrir ce bot sur smartphone"
          >
            <QrCode className="w-3.5 h-3.5" />
            <span>QR Mobile</span>
          </button>

          {capabilities.showArchitectScore && (
            <button
              id="btn-open-score"
              type="button"
              onClick={() => {
                setShareStatus(null);
                setScoreModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-xs font-extrabold cursor-pointer transition-colors"
            >
              <Award className="w-4 h-4 text-amber-600" />
              <span className="hidden sm:inline">Score Architecte</span>
              <span className="inline-flex items-center gap-0.5 font-mono text-amber-700">
                <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                {architectScore.totalStars}/20
              </span>
            </button>
          )}

          {presenterContext ? (
            <>
              <button
                id="btn-studio-back-gallery"
                type="button"
                onClick={presenterContext.onBackToGallery}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer"
              >
                <Users className="w-3.5 h-3.5 text-blue-600" />
                <span>Bots des élèves</span>
              </button>
              <button
                id="btn-studio-back-slides"
                type="button"
                onClick={presenterContext.onBackToSlides}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
              >
                <Presentation className="w-3.5 h-3.5" />
                <span>Slides</span>
              </button>
            </>
          ) : (
            capabilities.showShareButton && (
              <button
                id="btn-header-share-board"
                type="button"
                disabled={sharing}
                onClick={() => void handleShareToBoard()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-bold cursor-pointer transition-colors"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>{sharing ? 'Envoi…' : 'Partager au tableau'}</span>
              </button>
            )
          )}
        </div>
      </header>

      {/* Toast discret */}
      {toast && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold shadow-lg">
          {toast}
        </div>
      )}

      {/* Interface 3 colonnes : Missions ou Mode libre | Canvas visuel | Simulateur de Chat */}
      <main className="flex-1 flex min-h-0 overflow-hidden">
        {isFreeMode ? (
          <FreeModePanel
            score={architectScore}
            collapsed={missionsCollapsed}
            sharing={sharing}
            onToggleCollapse={() => setMissionsCollapsed((v) => !v)}
            onBackToMissions={() => handleSwitchStudioMode('missions')}
            onResetFreeBot={handleResetFreeBot}
            onCopyFromMissions={handleCopyMissionBotToFree}
            onExportJson={handleExportJson}
            onImportJson={handleImportJson}
            onShareToBoard={() => void handleShareToBoard()}
            onOpenQrShare={() => void handleOpenQrShare()}
          />
        ) : (
          <MissionsPanel
            flow={flow}
            progress={progressSnapshot}
            completedMissionIds={flags.completedMissionIds}
            activeMissionId={activeMissionId}
            collapsed={missionsCollapsed}
            onSelectMission={setActiveMissionId}
            onToggleCollapse={() => setMissionsCollapsed((v) => !v)}
            onResetMission={handleResetMission}
            onLoadSolution={handleLoadSolution}
            onEnterFreeMode={
              isPresenterDemo ? undefined : () => handleSwitchStudioMode('free')
            }
          />
        )}

        <BlockCanvas
          flow={flow}
          traversedBlockIds={lastExecution?.traversedBlockIds ?? []}
          selectedBranchId={lastExecution?.selectedBranchId ?? null}
          completedTurns={messages.filter((m) => m.role === 'user').length}
          capabilities={capabilities}
          stageBanner={
            inspectedSubmission
              ? `Test au tableau · « ${inspectedSubmission.botName} » (${inspectedSubmission.author})`
              : isPresenterDemo
                ? `Mode Animateur · Mission ${activeMission.id} (tous les blocs débloqués)`
                : isFreeMode
                  ? 'Mode libre · Crée ton propre bot'
                  : `Mission ${activeMission.id} · ${activeMission.title}`
          }
          resetStageLabel={
            inspectedSubmission
              ? 'Revenir au bot soumis'
              : isFreeMode || (isPresenterDemo && activeMission.id === 5)
                ? 'Recommencer (bot vierge)'
                : 'Recommencer l’étape'
          }
          onResetStage={
            inspectedSubmission
              ? () => {
                  setFlow(structuredClone(inspectedSubmission.flow));
                  setMessages([]);
                  setLastExecution(null);
                  setInspectedExecution(null);
                  showToast('Bot remis dans son état soumis par l’élève.');
                }
              : isFreeMode
                ? handleResetFreeBot
                : () => handleResetMission(activeMission.id)
          }
          onChangeFlow={handleChangeFlow}
        />

        <ChatSimulator
          flow={flow}
          studentName={inspectedSubmission?.author || studentName}
          messages={messages}
          completedTurns={messages.filter((m) => m.role === 'user').length}
          loading={loadingChat}
          showUnderTheHood={capabilities.showUnderTheHood}
          onSendMessage={(msg, fromBtn) => void handleSendMessage(msg, fromBtn)}
          onResetChat={() => {
            setMessages([]);
            setLastExecution(null);
          }}
          onInspectExecution={handleInspectExecution}
          onOpenQrShare={() => void handleOpenQrShare()}
        />
      </main>

      {/* Modales & Tiroirs */}
      <UnderTheHoodDrawer
        execution={inspectedExecution}
        allowedTabs={capabilities.hoodTabs}
        onClose={() => setInspectedExecution(null)}
      />

      <ArchitectScoreCard
        flow={flow}
        open={scoreModalOpen}
        sharing={sharing}
        shareStatus={shareStatus}
        onClose={() => setScoreModalOpen(false)}
        onExportJson={handleExportJson}
        onImportJson={handleImportJson}
        onShareToBoard={() => void handleShareToBoard()}
      />

      <ShareQrModal
        open={qrModalOpen}
        botName={flow.name.trim() || 'Mon Bot'}
        author={inspectedSubmission?.author || studentName || 'Élève'}
        shareUrl={qrShareUrl}
        loading={qrLoading}
        error={qrError}
        onClose={() => setQrModalOpen(false)}
      />
    </div>
  );
}
