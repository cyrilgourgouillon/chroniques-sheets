import { useEffect, useState } from 'react';

const TOOLS = ['file', 'dice', 'dice-settings', 'quick-reference', 'appearance', 'settings', 'layout', 'settings-layout', 'history', 'search'] as const;
export type SheetTool = typeof TOOLS[number];

const isSheetTool = (tool: string): tool is SheetTool => TOOLS.some((name) => name === tool);
/** On a small screen these tools open from the « Tools » menu. */
const isMobileTool = (tool: SheetTool | null) => tool === 'appearance' || tool === 'quick-reference';

/** Which panel is open. Only one is at a time, the shortcuts and the mobile menu included. */
export function useSheetTools() {
  const [activeTool, setActiveTool] = useState<SheetTool | null>(null);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [mobileToolsSelected, setMobileToolsSelected] = useState(false);
  const mobileToolsOpen = mobileToolsSelected || isMobileTool(activeTool);

  const closeMobileTools = () => {
    setMobileToolsSelected(false);
    if (mobileToolsOpen) setActiveTool(null);
  };
  const closeAll = () => {
    setMobileToolsSelected(false);
    setActiveTool(null);
    setShowShortcuts(false);
  };
  const toggleMobileTools = (keyboardActivation: boolean) => {
    setActiveTool(null);
    setMobileToolsSelected(!mobileToolsOpen);
    if (!mobileToolsOpen && keyboardActivation) {
      window.requestAnimationFrame(() => {
        document.querySelector<HTMLButtonElement>('#sheet-tool-options button')?.focus({ preventScroll: true });
      });
    }
  };
  const toggleTool = (tool: SheetTool) => {
    if (tool === 'dice' || tool === 'search') setMobileToolsSelected(false);
    setActiveTool((current) => (current === tool ? null : tool));
  };
  const openTool = (tool: string) => {
    if (tool === 'shortcuts') {
      setActiveTool(null);
      setShowShortcuts(true);
    } else if (isSheetTool(tool)) {
      if (tool === 'dice') setMobileToolsSelected(false);
      setShowShortcuts(false);
      setActiveTool(tool);
    }
  };

  useEffect(() => {
    if (!mobileToolsSelected || activeTool || showShortcuts) return undefined;
    const closeWithEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      const toggle = document.getElementById('sheet-mobile-tools-toggle');
      if (!toggle?.getClientRects().length) return;
      event.preventDefault();
      event.stopPropagation();
      setMobileToolsSelected(false);
      toggle.focus({ preventScroll: true });
    };
    const closeOnOutsidePress = (event: PointerEvent) => {
      if (event.target instanceof Element && !event.target.closest('#sheet-tools')) setMobileToolsSelected(false);
    };
    document.addEventListener('keydown', closeWithEscape);
    document.addEventListener('pointerdown', closeOnOutsidePress);
    return () => {
      document.removeEventListener('keydown', closeWithEscape);
      document.removeEventListener('pointerdown', closeOnOutsidePress);
    };
  }, [mobileToolsSelected, activeTool, showShortcuts]);

  return {
    activeTool,
    setActiveTool,
    toggleTool,
    openTool,
    closeAll,
    showShortcuts,
    setShowShortcuts,
    mobileToolsOpen,
    closeMobileTools,
    toggleMobileTools,
  };
}

export type SheetTools = ReturnType<typeof useSheetTools>;
