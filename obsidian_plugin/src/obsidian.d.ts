/** The part of Obsidian that the plugin uses. Obsidian provides it, so there is nothing to install. */
declare module 'obsidian' {
  export type EventRef = object;

  export interface WorkspaceLeaf {
    view: { contentEl?: HTMLElement };
  }

  export interface Workspace {
    on: (name: string, callback: () => void) => EventRef;
    onLayoutReady: (callback: () => void) => void;
    getLeavesOfType: (type: string) => WorkspaceLeaf[];
  }

  export interface App {
    workspace: Workspace;
  }

  export class Plugin {
    app: App;

    register(callback: () => void): void;

    registerEvent(event: EventRef): void;

    addSettingTab(tab: PluginSettingTab): void;

    loadData(): Promise<unknown>;

    saveData(data: unknown): Promise<void>;
  }

  export class PluginSettingTab {
    constructor(app: App, plugin: Plugin);

    containerEl: HTMLElement;

    display(): void;
  }

  export class ToggleComponent {
    setValue(isOn: boolean): this;

    onChange(callback: (isOn: boolean) => void): this;
  }

  export class Setting {
    constructor(containerEl: HTMLElement);

    setName(name: string): this;

    setDesc(description: string): this;

    addToggle(build: (toggle: ToggleComponent) => void): this;
  }

  export class Notice {
    constructor(message: string);
  }
}
