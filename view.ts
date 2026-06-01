import { ItemView, WorkspaceLeaf } from 'obsidian';
import type DayProgressTrackerPlugin from './main';

export const VIEW_TYPE_DAY_PROGRESS = 'day-progress-view';

interface TimeBreakdown {
    hours: string;
    minutes: string;
    seconds: string;
    percentage: number;
    elapsedFormatted: string;
    remainingFormatted: string;
    totalFormatted: string;
    stage: 'morning' | 'afternoon' | 'evening' | 'night';
}

export class DayProgressView extends ItemView {
    plugin: DayProgressTrackerPlugin;
    updateInterval: number | null = null;
    
    // UI elements references
    circleFgEl: SVGCircleElement | null = null;
    percentEl: HTMLElement | null = null;
    timeEl: HTMLElement | null = null;
    timeSubtextEl: HTMLElement | null = null;
    startLabelEl: HTMLElement | null = null;
    startValEl: HTMLElement | null = null;
    endLabelEl: HTMLElement | null = null;
    endValEl: HTMLElement | null = null;
    elapsedValEl: HTMLElement | null = null;
    remainingValEl: HTMLElement | null = null;
    fullDayBtn: HTMLButtonElement | null = null;
    customDayBtn: HTMLButtonElement | null = null;

    // Month & Year UI references
    monthPctEl: HTMLElement | null = null;
    monthFillEl: HTMLElement | null = null;
    monthFooterLeftEl: HTMLElement | null = null;
    monthFooterRightEl: HTMLElement | null = null;

    yearPctEl: HTMLElement | null = null;
    yearFillEl: HTMLElement | null = null;
    yearFooterLeftEl: HTMLElement | null = null;
    yearFooterRightEl: HTMLElement | null = null;

    constructor(leaf: WorkspaceLeaf, plugin: DayProgressTrackerPlugin) {
        super(leaf);
        this.plugin = plugin;
    }

    getViewType(): string {
        return VIEW_TYPE_DAY_PROGRESS;
    }

    getDisplayText(): string {
        return 'Day Progress';
    }

    getIcon(): string {
        return 'clock';
    }

    async onOpen() {
        const container = this.contentEl;
        container.empty();

        // Top level container
        const root = container.createEl('div', { cls: 'day-progress-container' });

        // Header Title
        root.createEl('h3', { text: 'Day Progress Tracker', cls: 'day-progress-title' });

        // Active Mode Pills (interactive toggles)
        const modesContainer = root.createEl('div', { cls: 'day-progress-modes' });
        this.fullDayBtn = modesContainer.createEl('button', { 
            text: 'Today', 
            cls: 'day-progress-mode-btn' 
        });
        this.customDayBtn = modesContainer.createEl('button', { 
            text: 'Office Schedule', 
            cls: 'day-progress-mode-btn' 
        });

        // Set active class based on saved setting
        this.updateModeButtonsUI();

        // Add event listeners to the mode toggles
        this.fullDayBtn.addEventListener('click', async () => {
            this.plugin.settings.useCustomSchedule = false;
            await this.plugin.saveSettings();
            this.updateModeButtonsUI();
            this.updateView();
            // Also notify main plugin to update status bar
            this.plugin.updateStatusBar();
        });

        this.customDayBtn.addEventListener('click', async () => {
            this.plugin.settings.useCustomSchedule = true;
            await this.plugin.saveSettings();
            this.updateModeButtonsUI();
            this.updateView();
            // Also notify main plugin to update status bar
            this.plugin.updateStatusBar();
        });

        // Main Dashboard Card
        const card = root.createEl('div', { cls: 'day-progress-card' });

        // SVG Circular Progress
        const svgWrapper = card.createEl('div', { cls: 'day-progress-circle-wrapper' });
        
        // Custom SVG construction
        const svgNamespace = 'http://www.w3.org/2000/svg';
        const svg = document.createElementNS(svgNamespace, 'svg');
        svg.setAttribute('class', 'day-progress-circle-svg');
        svg.setAttribute('viewBox', '0 0 100 100');
        
        const circleBg = document.createElementNS(svgNamespace, 'circle');
        circleBg.setAttribute('class', 'day-progress-circle-bg');
        circleBg.setAttribute('cx', '50');
        circleBg.setAttribute('cy', '50');
        circleBg.setAttribute('r', '40');
        
        const circleFg = document.createElementNS(svgNamespace, 'circle');
        circleFg.setAttribute('class', 'day-progress-circle-fg');
        circleFg.setAttribute('cx', '50');
        circleFg.setAttribute('cy', '50');
        circleFg.setAttribute('r', '40');
        // Circumference is 2 * PI * r = 2 * 3.14159 * 40 ≈ 251.2
        circleFg.setAttribute('stroke-dasharray', '251.2');
        circleFg.setAttribute('stroke-dashoffset', '251.2');
        
        svg.appendChild(circleBg);
        svg.appendChild(circleFg);
        svgWrapper.appendChild(svg);
        this.circleFgEl = circleFg;

        // Center Overlay Text
        const centerText = svgWrapper.createEl('div', { cls: 'day-progress-circle-center' });
        this.percentEl = centerText.createEl('span', { cls: 'day-progress-percentage' });
        centerText.createEl('span', { text: 'COMPLETED', cls: 'day-progress-label' });

        // Digital Live Countdown Widget
        const countdown = card.createEl('div', { cls: 'day-progress-countdown' });
        this.timeEl = countdown.createEl('div', { cls: 'day-progress-time' });
        this.timeSubtextEl = countdown.createEl('div', { cls: 'day-progress-time-subtext' });

        // Detailed Stats
        const details = card.createEl('div', { cls: 'day-progress-details' });
        
        // Row 1: Start Time
        const rowStart = details.createEl('div', { cls: 'day-progress-stat-row' });
        this.startLabelEl = rowStart.createEl('span', { text: 'Start:', cls: 'day-progress-stat-name' });
        this.startValEl = rowStart.createEl('span', { cls: 'day-progress-stat-val' });

        // Row 2: End Time
        const rowEnd = details.createEl('div', { cls: 'day-progress-stat-row' });
        this.endLabelEl = rowEnd.createEl('span', { text: 'End:', cls: 'day-progress-stat-name' });
        this.endValEl = rowEnd.createEl('span', { cls: 'day-progress-stat-val' });

        // Row 3: Elapsed
        const rowElapsed = details.createEl('div', { cls: 'day-progress-stat-row' });
        rowElapsed.createEl('span', { text: 'Time Elapsed:', cls: 'day-progress-stat-name' });
        this.elapsedValEl = rowElapsed.createEl('span', { cls: 'day-progress-stat-val' });

        // Row 4: Remaining
        const rowRemaining = details.createEl('div', { cls: 'day-progress-stat-row' });
        rowRemaining.createEl('span', { text: 'Time Remaining:', cls: 'day-progress-stat-name' });
        this.remainingValEl = rowRemaining.createEl('span', { cls: 'day-progress-stat-val' });

        // Month & Year Progress Section
        root.createEl('h4', { text: 'Month & Year Progress', cls: 'day-progress-section-title' });

        // Month Card
        const monthCard = root.createEl('div', { cls: 'day-progress-horizontal-card' });
        const monthHeader = monthCard.createEl('div', { cls: 'day-progress-bar-header' });
        monthHeader.createEl('span', { text: 'Month Progress', cls: 'day-progress-bar-title' });
        this.monthPctEl = monthHeader.createEl('span', { cls: 'day-progress-bar-pct' });

        const monthTrack = monthCard.createEl('div', { cls: 'day-progress-bar-track' });
        this.monthFillEl = monthTrack.createEl('div', { cls: 'day-progress-bar-fill' });

        const monthFooter = monthCard.createEl('div', { cls: 'day-progress-bar-footer' });
        this.monthFooterLeftEl = monthFooter.createEl('span');
        this.monthFooterRightEl = monthFooter.createEl('span');

        // Year Card
        const yearCard = root.createEl('div', { cls: 'day-progress-horizontal-card' });
        const yearHeader = yearCard.createEl('div', { cls: 'day-progress-bar-header' });
        yearHeader.createEl('span', { text: 'Year Progress', cls: 'day-progress-bar-title' });
        this.yearPctEl = yearHeader.createEl('span', { cls: 'day-progress-bar-pct' });

        const yearTrack = yearCard.createEl('div', { cls: 'day-progress-bar-track' });
        this.yearFillEl = yearTrack.createEl('div', { cls: 'day-progress-bar-fill' });

        const yearFooter = yearCard.createEl('div', { cls: 'day-progress-bar-footer' });
        this.yearFooterLeftEl = yearFooter.createEl('span');
        this.yearFooterRightEl = yearFooter.createEl('span');

        // Run the first update
        this.updateView();

        // Start ticking timer (once per second)
        this.updateInterval = window.setInterval(() => {
            this.updateView();
        }, 1000);
    }

    async onClose() {
        if (this.updateInterval !== null) {
            window.clearInterval(this.updateInterval);
            this.updateInterval = null;
        }
    }

    updateModeButtonsUI() {
        if (!this.fullDayBtn || !this.customDayBtn) return;
        
        if (this.plugin.settings.useCustomSchedule) {
            this.fullDayBtn.removeClass('active');
            this.customDayBtn.addClass('active');
        } else {
            this.fullDayBtn.addClass('active');
            this.customDayBtn.removeClass('active');
        }
    }

    calculateTimeData(): TimeBreakdown {
        const now = new Date();
        const currentHour = now.getHours();
        const currentMin = now.getMinutes();
        const currentSec = now.getSeconds();
        const nowSeconds = currentHour * 3600 + currentMin * 60 + currentSec;

        let startSeconds = 0;
        let endSeconds = 24 * 3600 - 1; // 86399 seconds (midnight)

        if (this.plugin.settings.useCustomSchedule) {
            // Parse custom start time
            const [sHour, sMin] = this.plugin.settings.customStartHour.split(':').map(Number);
            startSeconds = sHour * 3600 + sMin * 60;

            // Parse custom end time
            const [eHour, eMin] = this.plugin.settings.customEndHour.split(':').map(Number);
            endSeconds = eHour * 3600 + eMin * 60;
        }

        const totalSeconds = endSeconds - startSeconds;
        let elapsedSeconds = 0;
        let remainingSeconds = 0;
        let pct = 0;

        if (nowSeconds < startSeconds) {
            // Before custom day starts
            elapsedSeconds = 0;
            remainingSeconds = totalSeconds;
            pct = 0;
        } else if (nowSeconds > endSeconds) {
            // After custom day ends
            elapsedSeconds = totalSeconds;
            remainingSeconds = 0;
            pct = 100;
        } else {
            // During custom day
            elapsedSeconds = nowSeconds - startSeconds;
            remainingSeconds = endSeconds - nowSeconds;
            pct = totalSeconds > 0 ? (elapsedSeconds / totalSeconds) * 100 : 100;
        }

        // Format remaining countdown
        const remH = Math.floor(remainingSeconds / 3600);
        const remM = Math.floor((remainingSeconds % 3600) / 60);
        const remS = Math.floor(remainingSeconds % 60);

        const pad = (n: number) => n.toString().padStart(2, '0');
        
        const hoursStr = pad(remH);
        const minutesStr = pad(remM);
        const secondsStr = pad(remS);

        // Stage based on percentage or time of day
        let stage: 'morning' | 'afternoon' | 'evening' | 'night' = 'morning';
        if (pct < 30) {
            stage = 'morning';
        } else if (pct < 70) {
            stage = 'afternoon';
        } else if (pct < 90) {
            stage = 'evening';
        } else {
            stage = 'night';
        }

        return {
            hours: hoursStr,
            minutes: minutesStr,
            seconds: secondsStr,
            percentage: pct,
            elapsedFormatted: this.formatSecondsDuration(elapsedSeconds),
            remainingFormatted: this.formatSecondsDuration(remainingSeconds),
            totalFormatted: this.formatSecondsDuration(totalSeconds),
            stage
        };
    }

    formatTime12h(hour: number, min: number): string {
        const ampm = hour >= 12 ? 'PM' : 'AM';
        const h12 = hour % 12 === 0 ? 12 : hour % 12;
        const mStr = min.toString().padStart(2, '0');
        return `${h12}:${mStr} ${ampm}`;
    }

    formatSecondsDuration(sec: number): string {
        const h = Math.floor(sec / 3600);
        const m = Math.floor((sec % 3600) / 60);
        const s = Math.floor(sec % 60);
        
        const parts = [];
        if (h > 0) parts.push(`${h}h`);
        if (m > 0 || h > 0) parts.push(`${m}m`);
        parts.push(`${s}s`);
        
        return parts.join(' ');
    }

    updateView() {
        const data = this.calculateTimeData();

        // 1. Update SVG Progress ring
        if (this.circleFgEl) {
            // Circumference ≈ 251.2
            // stroke-dashoffset = circumference - (percentage * circumference / 100)
            const circumference = 251.2;
            const offset = circumference - (data.percentage * circumference / 100);
            this.circleFgEl.setAttribute('stroke-dashoffset', offset.toFixed(2));
        }

        // 2. Update central percentage text
        if (this.percentEl) {
            this.percentEl.innerHTML = `${data.percentage.toFixed(1)}<span class="day-progress-percentage-symbol">%</span>`;
        }

        // 3. Update Countdown Clock
        if (this.timeEl) {
            if (this.plugin.settings.showSeconds) {
                this.timeEl.textContent = `${data.hours}:${data.minutes}:${data.seconds}`;
            } else {
                this.timeEl.textContent = `${data.hours}:${data.minutes}`;
            }
        }

        // 4. Update Countdown subtext
        if (this.timeSubtextEl) {
            const hasStarted = new Date().getHours() * 3600 + new Date().getMinutes() * 60 + new Date().getSeconds() >= this.getStartSeconds();
            const hasEnded = new Date().getHours() * 3600 + new Date().getMinutes() * 60 + new Date().getSeconds() > this.getEndSeconds();
            
            if (this.plugin.settings.useCustomSchedule) {
                if (!hasStarted) {
                    this.timeSubtextEl.innerHTML = `<span class="day-progress-pulse-dot" style="background-color: var(--text-muted)"></span>Office hours not started`;
                } else if (hasEnded) {
                    this.timeSubtextEl.innerHTML = `<span class="day-progress-pulse-dot" style="background-color: var(--text-muted)"></span>Office hours finished`;
                } else {
                    this.timeSubtextEl.innerHTML = `<span class="day-progress-pulse-dot"></span>Remaining in office hours`;
                }
            } else {
                this.timeSubtextEl.innerHTML = `<span class="day-progress-pulse-dot"></span>Time remaining today`;
            }
        }

        // 5. Update Stats Detail Rows
        if (this.startValEl && this.endValEl && this.elapsedValEl && this.remainingValEl) {
            if (this.startLabelEl && this.endLabelEl) {
                if (this.plugin.settings.useCustomSchedule) {
                    this.startLabelEl.textContent = 'Office Start:';
                    this.endLabelEl.textContent = 'Office End:';
                } else {
                    this.startLabelEl.textContent = 'Start:';
                    this.endLabelEl.textContent = 'End:';
                }
            }
            if (this.plugin.settings.useCustomSchedule) {
                const [sHour, sMin] = this.plugin.settings.customStartHour.split(':').map(Number);
                const [eHour, eMin] = this.plugin.settings.customEndHour.split(':').map(Number);
                this.startValEl.textContent = this.formatTime12h(sHour, sMin);
                this.endValEl.textContent = this.formatTime12h(eHour, eMin);
            } else {
                this.startValEl.textContent = '12:00 AM';
                this.endValEl.textContent = '11:59 PM';
            }
            this.elapsedValEl.textContent = data.elapsedFormatted;
            this.remainingValEl.textContent = data.remainingFormatted;
        }

        // 7. Update Month Progress
        this.updateMonthProgress();

        // 8. Update Year Progress
        this.updateYearProgress();
    }

    getStartSeconds(): number {
        if (!this.plugin.settings.useCustomSchedule) return 0;
        const [hour, min] = this.plugin.settings.customStartHour.split(':').map(Number);
        return hour * 3600 + min * 60;
    }

    getEndSeconds(): number {
        if (!this.plugin.settings.useCustomSchedule) return 24 * 3600 - 1;
        const [hour, min] = this.plugin.settings.customEndHour.split(':').map(Number);
        return hour * 3600 + min * 60;
    }

    updateMonthProgress() {
        if (!this.monthPctEl || !this.monthFillEl || !this.monthFooterLeftEl || !this.monthFooterRightEl) return;

        const now = new Date();
        const year = now.getFullYear();
        const month = now.getMonth();

        const startOfMonth = new Date(year, month, 1, 0, 0, 0, 0);
        const endOfMonth = new Date(year, month + 1, 1, 0, 0, 0, 0);

        const totalMs = endOfMonth.getTime() - startOfMonth.getTime();
        const elapsedMs = now.getTime() - startOfMonth.getTime();
        const remainingMs = endOfMonth.getTime() - now.getTime();

        const pct = Math.max(0, Math.min(100, (elapsedMs / totalMs) * 100));

        // Format remaining time in days/hours
        const remDays = Math.floor(remainingMs / (24 * 3600 * 1000));
        const remHours = Math.floor((remainingMs % (24 * 3600 * 1000)) / (3600 * 1000));

        const monthName = now.toLocaleString('default', { month: 'long' });

        this.monthPctEl.textContent = `${pct.toFixed(2)}%`;
        this.monthFillEl.style.width = `${pct.toFixed(2)}%`;
        this.monthFooterLeftEl.textContent = `${monthName} elapsed`;
        this.monthFooterRightEl.textContent = `${remDays}d ${remHours}h left`;
    }

    updateYearProgress() {
        if (!this.yearPctEl || !this.yearFillEl || !this.yearFooterLeftEl || !this.yearFooterRightEl) return;

        const now = new Date();
        const year = now.getFullYear();

        const startOfYear = new Date(year, 0, 1, 0, 0, 0, 0);
        const endOfYear = new Date(year + 1, 0, 1, 0, 0, 0, 0);

        const totalMs = endOfYear.getTime() - startOfYear.getTime();
        const elapsedMs = now.getTime() - startOfYear.getTime();
        const remainingMs = endOfYear.getTime() - now.getTime();

        const pct = Math.max(0, Math.min(100, (elapsedMs / totalMs) * 100));

        // Format remaining time in days/hours
        const remDays = Math.floor(remainingMs / (24 * 3600 * 1000));
        const remHours = Math.floor((remainingMs % (24 * 3600 * 1000)) / (3600 * 1000));

        this.yearPctEl.textContent = `${pct.toFixed(2)}%`;
        this.yearFillEl.style.width = `${pct.toFixed(2)}%`;
        this.yearFooterLeftEl.textContent = `Year ${year} elapsed`;
        this.yearFooterRightEl.textContent = `${remDays}d ${remHours}h left`;
    }
}

