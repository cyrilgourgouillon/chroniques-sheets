/** The part of Obsidian that the plugin uses. Obsidian provides it, so there is nothing to install. */
declare module 'obsidian' {
  export interface TFile {
    path: string;
    name: string;
    extension: string;
  }

  export interface EditorPosition { line: number; ch: number }

  export interface Editor {
    getValue: () => string;
    getCursor: () => EditorPosition;
    lastLine: () => number;
    getLine: (line: number) => string;
    replaceRange: (text: string, from: EditorPosition, to?: EditorPosition) => void;
  }

  export class MarkdownView {
    editor: Editor;

    file: TFile | null;

    getMode(): 'source' | 'preview';

    save(): Promise<void>;
  }

  export interface App {
    workspace: {
      getActiveViewOfType: <View>(type: new (...values: never[]) => View) => View | null;
    };
    vault: {
      createBinary: (path: string, data: ArrayBuffer) => Promise<TFile>;
      createFolder: (path: string) => Promise<unknown>;
      getAbstractFileByPath: (path: string) => object | null;
    };
    fileManager: {
      generateMarkdownLink: (file: TFile, sourcePath: string, subpath?: string, alias?: string) => string;
      getAvailablePathForAttachment: (name: string, sourcePath?: string) => Promise<string>;
      processFrontMatter: (file: TFile, change: (properties: Record<string, unknown>) => void) => Promise<void>;
    };
  }

  export class Plugin {
    app: App;

    addCommand(command: { id: string; name: string; callback: () => void }): void;

    addRibbonIcon(icon: string, title: string, callback: () => void): HTMLElement;

    addSettingTab(tab: PluginSettingTab): void;

    loadData(): Promise<unknown>;

    saveData(data: unknown): Promise<void>;
  }

  export class PluginSettingTab {
    constructor(app: App, plugin: Plugin);

    containerEl: HTMLElement;

    display(): void;
  }

  export class Modal {
    constructor(app: App);

    app: App;

    modalEl: HTMLElement;

    titleEl: HTMLElement;

    contentEl: HTMLElement;

    open(): void;

    close(): void;

    onOpen(): void;

    onClose(): void;
  }

  export class ToggleComponent {
    setValue(isOn: boolean): this;

    onChange(callback: (isOn: boolean) => void): this;
  }

  export class TextComponent {
    setValue(text: string): this;

    setPlaceholder(text: string): this;

    onChange(callback: (text: string) => void): this;
  }

  export class Setting {
    constructor(containerEl: HTMLElement);

    setName(name: string): this;

    setDesc(description: string): this;

    addToggle(build: (toggle: ToggleComponent) => void): this;

    addText(build: (text: TextComponent) => void): this;
  }

  export class Notice {
    constructor(message: string);
  }

  export function normalizePath(path: string): string;
}
