import { Plugin, PluginSettingTab, Setting, WorkspaceLeaf, App } from 'obsidian';
import { DayProgressView, VIEW_TYPE_DAY_PROGRESS } from './view';

interface DayProgressSettings {
    useCustomSchedule: boolean;
    customStartHour: string;
    customEndHour: string;
    showSeconds: boolean;
    showStatusBarItem: boolean;
    statusBarFormat: 'remaining_hours' | 'percentage' | 'full';
}

const DEFAULT_SETTINGS: DayProgressSettings = {
    useCustomSchedule: false,
    customStartHour: '09:00',
    customEndHour: '17:00',
    showSeconds: true,
    showStatusBarItem: true,
    statusBarFormat: 'full'
};

export default class DayProgressTrackerPlugin extends Plugin {
    settings!: DayProgressSettings;
    statusBarItem: HTMLElement | null = null;
    statusBarInterval: number | null = null;

    async onload() {
        await this.loadSettings();

        // Register custom view
        this.registerView(
            VIEW_TYPE_DAY_PROGRESS,
            (leaf) => new DayProgressView(leaf, this)
        );

        // Add Ribbon Icon (left sidebar button) to toggle/open sidebar panel
        this.addRibbonIcon('clock', 'Day Progress Tracker', () => {
            this.activateView();
        });

        // Add Command: Open the progress panel
        this.addCommand({
            id: 'open-day-progress-panel',
            name: 'Show Day Progress Panel',
            callback: () => this.activateView(),
        });

        // Add Command: Insert Day Progress as markdown at cursor
        this.addCommand({
            id: 'insert-day-progress',
            name: 'Insert Current Day Progress',
            editorCallback: (editor) => {
                const text = this.getMarkdownProgressString();
                editor.replaceSelection(text);
            }
        });

        // Add Settings Tab
        this.addSettingTab(new DayProgressSettingTab(this.app, this));

        // Initialize and start status bar updates
        this.updateStatusBar();
    }

    async onunload() {
        this.clearStatusBarInterval();
    }

    async loadSettings() {
        this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
    }

    async saveSettings() {
        await this.saveData(this.settings);
    }

    // Opens or reveals the custom sidebar view
    async activateView() {
        const { workspace } = this.app;
        
        let leaf: WorkspaceLeaf | null = null;
        const leaves = workspace.getLeavesOfType(VIEW_TYPE_DAY_PROGRESS);
        
        if (leaves.length > 0) {
            // View already exists, reveal it
            leaf = leaves[0];
        } else {
            // View does not exist, create it in the right dock
            leaf = workspace.getRightLeaf(false);
            if (leaf) {
                await leaf.setViewState({
                    type: VIEW_TYPE_DAY_PROGRESS,
                    active: true,
                });
            }
        }
        
        if (leaf) {
            workspace.revealLeaf(leaf);
        }
    }

    // Status Bar management
    updateStatusBar() {
        // Clear existing interval
        this.clearStatusBarInterval();

        if (!this.settings.showStatusBarItem) {
            if (this.statusBarItem) {
                this.statusBarItem.remove();
                this.statusBarItem = null;
            }
            return;
        }

        if (!this.statusBarItem) {
            this.statusBarItem = this.addStatusBarItem();
            this.statusBarItem.addClass('clickable-icon');
            this.statusBarItem.setAttribute('aria-label', 'Open Day Progress');
            this.statusBarItem.addEventListener('click', () => this.activateView());
        }

        // Tick once immediately
        this.tickStatusBar();

        // Update status bar every 5 seconds (or 1 second if showing seconds)
        const delay = this.settings.showSeconds ? 1000 : 5000;
        this.statusBarInterval = window.setInterval(() => {
            this.tickStatusBar();
        }, delay);
    }

    clearStatusBarInterval() {
        if (this.statusBarInterval !== null) {
            window.clearInterval(this.statusBarInterval);
            this.statusBarInterval = null;
        }
    }

    tickStatusBar() {
        if (!this.statusBarItem) return;

        const { pct, remainingFormatted, isInactive } = this.calculateRawProgress();
        
        if (this.settings.useCustomSchedule && isInactive) {
            this.statusBarItem.setText('⏳ Office offline');
            return;
        }

        const pctStr = `${pct.toFixed(0)}%`;
        
        let displayStr = '';
        if (this.settings.statusBarFormat === 'percentage') {
            displayStr = `⏳ ${pctStr} done`;
        } else if (this.settings.statusBarFormat === 'remaining_hours') {
            displayStr = `⏳ ${remainingFormatted} left`;
        } else {
            displayStr = `⏳ ${pctStr} done (${remainingFormatted} left)`;
        }

        this.statusBarItem.setText(displayStr);
    }

    calculateRawProgress() {
        const now = new Date();
        const currentHour = now.getHours();
        const currentMin = now.getMinutes();
        const currentSec = now.getSeconds();
        const nowSeconds = currentHour * 3600 + currentMin * 60 + currentSec;

        let startSeconds = 0;
        let endSeconds = 24 * 3600 - 1; 

        if (this.settings.useCustomSchedule) {
            const [sHour, sMin] = this.settings.customStartHour.split(':').map(Number);
            startSeconds = sHour * 3600 + sMin * 60;
            const [eHour, eMin] = this.settings.customEndHour.split(':').map(Number);
            endSeconds = eHour * 3600 + eMin * 60;
        }

        const totalSeconds = endSeconds - startSeconds;
        let elapsedSeconds = 0;
        let remainingSeconds = 0;
        let pct = 0;
        let isInactive = false;

        if (nowSeconds < startSeconds) {
            elapsedSeconds = 0;
            remainingSeconds = totalSeconds;
            pct = 0;
            isInactive = true;
        } else if (nowSeconds > endSeconds) {
            elapsedSeconds = totalSeconds;
            remainingSeconds = 0;
            pct = 100;
            isInactive = true;
        } else {
            elapsedSeconds = nowSeconds - startSeconds;
            remainingSeconds = endSeconds - nowSeconds;
            pct = totalSeconds > 0 ? (elapsedSeconds / totalSeconds) * 100 : 100;
        }

        // Format compact status bar string
        const remH = Math.floor(remainingSeconds / 3600);
        const remM = Math.floor((remainingSeconds % 3600) / 60);
        const remS = Math.floor(remainingSeconds % 60);
        
        let remainingFormatted = '';
        if (this.settings.showSeconds) {
            remainingFormatted = `${remH}h ${remM}m ${remS}s`;
        } else {
            remainingFormatted = `${remH}h ${remM}m`;
        }

        return {
            pct,
            remainingFormatted,
            isInactive
        };
    }

    getMarkdownProgressString(): string {
        const { pct, remainingFormatted, isInactive } = this.calculateRawProgress();
        if (this.settings.useCustomSchedule && isInactive) {
            return `[⏳ Office Schedule Offline]`;
        }
        const label = this.settings.useCustomSchedule ? 'Office Progress' : 'Day Progress';
        return `⏳ **${label}:** ${pct.toFixed(1)}% complete (${remainingFormatted} remaining)`;
    }
}

class DayProgressSettingTab extends PluginSettingTab {
    plugin: DayProgressTrackerPlugin;

    constructor(app: App, plugin: DayProgressTrackerPlugin) {
        super(app, plugin);
        this.plugin = plugin;
    }

    display(): void {
        const { containerEl } = this;
        containerEl.empty();

        containerEl.createEl('h2', { text: 'Day Progress Tracker Settings' });

        new Setting(containerEl)
            .setName('Use Office Schedule')
            .setDesc('Track your specific office or work hours rather than the whole 24-hour day.')
            .addToggle(toggle => toggle
                .setValue(this.plugin.settings.useCustomSchedule)
                .onChange(async (value) => {
                    this.plugin.settings.useCustomSchedule = value;
                    await this.plugin.saveSettings();
                    this.plugin.updateStatusBar();
                    
                    // Update open views immediately
                    this.app.workspace.getLeavesOfType(VIEW_TYPE_DAY_PROGRESS).forEach(leaf => {
                        if (leaf.view instanceof DayProgressView) {
                            leaf.view.updateModeButtonsUI();
                            leaf.view.updateView();
                        }
                    });
                }));

        new Setting(containerEl)
            .setName('Office Start Time')
            .setDesc('Define the start of your office hours (24h format, e.g., 09:00).')
            .addText(text => text
                .setPlaceholder('09:00')
                .setValue(this.plugin.settings.customStartHour)
                .onChange(async (value) => {
                    // Quick basic sanity check
                    if (/^\d{2}:\d{2}$/.test(value)) {
                        this.plugin.settings.customStartHour = value;
                        await this.plugin.saveSettings();
                        this.plugin.updateStatusBar();
                        
                        this.app.workspace.getLeavesOfType(VIEW_TYPE_DAY_PROGRESS).forEach(leaf => {
                            if (leaf.view instanceof DayProgressView) {
                                leaf.view.updateView();
                            }
                        });
                    }
                }));

        new Setting(containerEl)
            .setName('Office End Time')
            .setDesc('Define the end of your office hours (24h format, e.g., 17:00).')
            .addText(text => text
                .setPlaceholder('17:00')
                .setValue(this.plugin.settings.customEndHour)
                .onChange(async (value) => {
                    if (/^\d{2}:\d{2}$/.test(value)) {
                        this.plugin.settings.customEndHour = value;
                        await this.plugin.saveSettings();
                        this.plugin.updateStatusBar();
                        
                        this.app.workspace.getLeavesOfType(VIEW_TYPE_DAY_PROGRESS).forEach(leaf => {
                            if (leaf.view instanceof DayProgressView) {
                                leaf.view.updateView();
                            }
                        });
                    }
                }));

        new Setting(containerEl)
            .setName('Show Seconds')
            .setDesc('Keep ticking seconds live in the countdown and status bar.')
            .addToggle(toggle => toggle
                .setValue(this.plugin.settings.showSeconds)
                .onChange(async (value) => {
                    this.plugin.settings.showSeconds = value;
                    await this.plugin.saveSettings();
                    this.plugin.updateStatusBar();
                    
                    this.app.workspace.getLeavesOfType(VIEW_TYPE_DAY_PROGRESS).forEach(leaf => {
                        if (leaf.view instanceof DayProgressView) {
                            leaf.view.updateView();
                        }
                    });
                }));

        containerEl.createEl('h3', { text: 'Status Bar Configuration' });

        new Setting(containerEl)
            .setName('Show Status Bar Item')
            .setDesc('Toggle the countdown tracker in the bottom status bar.')
            .addToggle(toggle => toggle
                .setValue(this.plugin.settings.showStatusBarItem)
                .onChange(async (value) => {
                    this.plugin.settings.showStatusBarItem = value;
                    await this.plugin.saveSettings();
                    this.plugin.updateStatusBar();
                }));

        new Setting(containerEl)
            .setName('Status Bar Format')
            .setDesc('Choose how progress is rendered in the status bar.')
            .addDropdown(dropdown => dropdown
                .addOption('full', 'Percentage and Remaining Time')
                .addOption('percentage', 'Percentage Only')
                .addOption('remaining_hours', 'Remaining Time Only')
                .setValue(this.plugin.settings.statusBarFormat)
                .onChange(async (value: string) => {
                    this.plugin.settings.statusBarFormat = value as 'remaining_hours' | 'percentage' | 'full';
                    await this.plugin.saveSettings();
                    this.plugin.updateStatusBar();
                }));
    }
}
