import { useCallback, useState } from 'react';

const TOOLS = ['file', 'dice', 'dice-settings', 'settings', 'settings-display', 'settings-dice', 'settings-throws', 'layout', 'history', 'session', 'statistics', 'notebook', 'companions', 'party-photo', 'search', 'shortcuts'] as const;
export type SheetTool = typeof TOOLS[number];

const isSheetTool = (tool: string): tool is SheetTool => TOOLS.some((name) => name === tool);

/** Which tool is open. Only one is at a time. */
export function useSheetTools() {
  const [activeTool, setActiveTool] = useState<SheetTool | null>(null);
  return {
    activeTool,
    setActiveTool,
    toggleTool: useCallback((tool: SheetTool) => setActiveTool((current) => (current === tool ? null : tool)), []),
    openTool: useCallback((tool: string) => { if (isSheetTool(tool)) setActiveTool(tool); }, []),
    /** Leaves alone a tool that took the place of this one. */
    closeTool: useCallback((tool: SheetTool) => setActiveTool((current) => (current === tool ? null : current)), []),
  };
}
