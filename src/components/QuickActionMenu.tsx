import { useEffect } from 'react';
import {
  Backpack,
  BookOpen,
  Compass,
  Dna,
  EyeOff,
  PackageOpen,
  ScrollText,
  ShoppingBag,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { ExpeditionState } from '../game/types';

interface QuickActionMenuProps {
  open: boolean;
  chestsAvailable: number;
  expeditionStatus: ExpeditionState['status'];
  expeditionRemainingSec: number;
  achievementsUnlocked: number;
  achievementsTotal: number;
  muted: boolean;
  canToggleZen: boolean;
  isCompactViewport: boolean;
  onClose: () => void;
  onOpenShop: () => void;
  onOpenExpedition: () => void;
  onOpenInventory: () => void;
  onOpenEvolution: () => void;
  onOpenLog: () => void;
  onOpenChest: () => void;
  onOpenGuide: () => void;
  onToggleMute: () => void;
  onToggleZenMode?: () => void;
}

export function QuickActionMenu({
  open,
  chestsAvailable,
  expeditionStatus,
  expeditionRemainingSec,
  achievementsUnlocked,
  achievementsTotal,
  muted,
  canToggleZen,
  isCompactViewport,
  onClose,
  onOpenShop,
  onOpenExpedition,
  onOpenInventory,
  onOpenEvolution,
  onOpenLog,
  onOpenChest,
  onOpenGuide,
  onToggleMute,
  onToggleZenMode,
}: QuickActionMenuProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const expeditionReady = expeditionStatus === 'READY';
  const expeditionRunning = expeditionStatus === 'IN_PROGRESS';

  const primaryActions = [
    {
      id: 'shop',
      label: 'Tienda',
      subtitle: 'Recinto y mejoras',
      shortcut: 'T',
      icon: ShoppingBag,
      accent: 'text-[#FFFDF9]',
      cardCls:
        'bg-[#D95D39] hover:bg-[#E26C4A] border-[#FDBA74]/30 text-[#FFFDF9]',
      subCls: 'text-[#FFFDF9]/80',
      badge: null as string | number | null,
      onClick: () => {
        onClose();
        onOpenShop();
      },
    },
    {
      id: 'expedition',
      label: 'Expediciones',
      subtitle: expeditionReady
        ? 'Avistamiento listo'
        : expeditionRunning
        ? `En ruta · ${expeditionRemainingSec}s`
        : 'Explorar y acoger',
      shortcut: 'X',
      icon: Compass,
      accent: expeditionReady ? 'text-[#FDE68A]' : 'text-[#67E8F9]',
      cardCls: expeditionReady
        ? 'bg-[#2A2611] hover:bg-[#383217] border-[#FDE68A]/50 text-[#F7F1E5]'
        : 'bg-[#13333B] hover:bg-[#19444E] border-[#E6D5B8]/16 text-[#F7F1E5]',
      subCls: expeditionReady ? 'text-[#FDE68A]/90' : 'text-[#E6D5B8]/70',
      badge: expeditionReady ? '!' : expeditionRunning ? `${expeditionRemainingSec}s` : null,
      onClick: () => {
        onClose();
        onOpenExpedition();
      },
    },
    {
      id: 'inventory',
      label: 'Inventario',
      subtitle: 'Cangrejos y estilos',
      shortcut: 'I',
      icon: Backpack,
      accent: 'text-[#FDE68A]',
      cardCls:
        'bg-[#13333B] hover:bg-[#19444E] border-[#E6D5B8]/16 text-[#F7F1E5]',
      subCls: 'text-[#E6D5B8]/70',
      badge: chestsAvailable > 0 ? chestsAvailable : null,
      onClick: () => {
        onClose();
        onOpenInventory();
      },
    },
    {
      id: 'evolution',
      label: 'Evolución',
      subtitle: 'Árbol de mutaciones',
      shortcut: 'E',
      icon: Dna,
      accent: 'text-[#67E8F9]',
      cardCls:
        'bg-[#13333B] hover:bg-[#19444E] border-[#E6D5B8]/16 text-[#F7F1E5]',
      subCls: 'text-[#E6D5B8]/70',
      badge: null as string | number | null,
      onClick: () => {
        onClose();
        onOpenEvolution();
      },
    },
  ];

  return (
    <div
      role="dialog"
      aria-label="Menú rápido del santuario"
      className={`pointer-events-auto rounded-xl bg-[#0D2227]/98 border border-[#E6D5B8]/20 text-[#F7F1E5] shadow-2xl transition-all duration-150 ${
        isCompactViewport
          ? 'w-full max-w-sm mx-auto p-3'
          : 'w-[20.5rem] p-3.5'
      }`}
    >
      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#E6D5B8]/12">
        <div>
          <h2 className="text-xs font-semibold text-[#F7F1E5]">Acciones del santuario</h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar menú rápido"
          className="flex items-center justify-center w-7 h-7 rounded-lg text-[#E6D5B8]/70 hover:text-[#F7F1E5] hover:bg-[#173A42] transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Central 2x2 hub for Shop, Expeditions, Inventory & Evolution */}
      <div className="mt-2.5 grid grid-cols-2 gap-2">
        {primaryActions.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              className={`relative flex flex-col justify-between gap-1.5 rounded-xl border p-2.5 min-h-[68px] text-left transition-colors duration-150 cursor-pointer ${item.cardCls}`}
            >
              <div className="flex items-center justify-between gap-1.5 w-full">
                <Icon className={`w-4 h-4 shrink-0 ${item.accent}`} />
                <div className="flex items-center gap-1">
                  {item.badge !== null && (
                    <span className="px-1.5 py-px rounded bg-[#D95D39] text-[#FFFDF9] font-mono tabular-nums text-[10px] font-bold">
                      {item.badge}
                    </span>
                  )}
                  <span className="hidden sm:inline font-mono text-[10px] opacity-55">{item.shortcut}</span>
                </div>
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold leading-tight truncate">{item.label}</div>
                <div className={`text-[10px] leading-tight truncate mt-0.5 ${item.subCls}`}>{item.subtitle}</div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Secondary utilities */}
      <div className="mt-2.5 pt-2 border-t border-[#E6D5B8]/12 space-y-1">
        {chestsAvailable > 0 && (
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenChest();
            }}
            className="w-full flex items-center justify-between gap-2 rounded-lg px-2.5 min-h-[38px] text-xs font-semibold text-[#FDE68A] hover:bg-[#173A42] transition-colors cursor-pointer text-left"
          >
            <span className="flex items-center gap-2">
              <PackageOpen className="w-4 h-4 shrink-0" />
              <span>Abrir cofre</span>
            </span>
            <span className="px-1.5 py-px rounded bg-[#D95D39] text-[#FFFDF9] font-mono tabular-nums text-[10px]">
              {chestsAvailable}
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            onClose();
            onOpenLog();
          }}
          className="w-full flex items-center justify-between gap-2 rounded-lg px-2.5 min-h-[38px] text-xs font-medium text-[#F7F1E5] hover:bg-[#173A42] transition-colors cursor-pointer text-left"
        >
          <span className="flex items-center gap-2">
            <ScrollText className="w-4 h-4 text-[#E6D5B8] shrink-0" />
            <span>Bitácora de colonia</span>
          </span>
          <span className="hidden sm:inline font-mono text-[10px] text-[#E6D5B8]/55">B</span>
        </button>

        <button
          type="button"
          onClick={() => {
            onClose();
            onOpenGuide();
          }}
          className="w-full flex items-center justify-between gap-2 rounded-lg px-2.5 min-h-[38px] text-xs font-medium text-[#F7F1E5] hover:bg-[#173A42] transition-colors cursor-pointer text-left"
        >
          <span className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#E6D5B8] shrink-0" />
            <span>Guía y logros</span>
          </span>
          <span className="font-mono tabular-nums text-[11px] text-[#FDE68A]">
            {achievementsUnlocked}/{achievementsTotal}
          </span>
        </button>

        <div className="flex items-center gap-1.5 pt-0.5">
          <button
            type="button"
            onClick={onToggleMute}
            className="flex-1 flex items-center justify-center gap-1.5 rounded-lg px-2.5 min-h-[38px] bg-[#133138]/80 hover:bg-[#173A42] text-xs font-medium text-[#E6D5B8] transition-colors cursor-pointer whitespace-nowrap"
          >
            {muted ? (
              <VolumeX className="w-3.5 h-3.5 text-[#FCA5A5] shrink-0" />
            ) : (
              <Volume2 className="w-3.5 h-3.5 text-[#86EFAC] shrink-0" />
            )}
            <span>{muted ? 'Sonido off' : 'Sonido on'}</span>
          </button>

          {canToggleZen && onToggleZenMode && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onToggleZenMode();
              }}
              className="flex-1 flex items-center justify-center gap-1.5 rounded-lg px-2.5 min-h-[38px] bg-[#133138]/80 hover:bg-[#173A42] text-xs font-medium text-[#E6D5B8] transition-colors cursor-pointer whitespace-nowrap"
            >
              <EyeOff className="w-3.5 h-3.5 shrink-0" />
              <span>Vista limpia</span>
              <span className="hidden sm:inline font-mono text-[10px] opacity-55">H</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
