// UI handles the speedometer, lives, score, and game over screen

export class UI {
    private speedDisplay: HTMLDivElement;
    private zoomBtn:      HTMLButtonElement;
    private livesDisplay: HTMLDivElement;
    private scoreDisplay: HTMLDivElement;
    private overlayEl:    HTMLDivElement;

    private onZoomToggle: () => void = () => {};
    private onRestart:    () => void = () => {};

    constructor() {
        // speedometer - bottom left
        this.speedDisplay = document.createElement('div');
        this.speedDisplay.style.cssText = `
            position: fixed;
            bottom: 24px;
            left: 24px;
            color: #fff;
            font-family: monospace;
            font-size: 22px;
            background: rgba(0,0,0,0.45);
            padding: 10px 18px;
            border-radius: 8px;
            letter-spacing: 1px;
            pointer-events: none;
        `;
        document.body.appendChild(this.speedDisplay);

        // lives - top center
        this.livesDisplay = document.createElement('div');
        this.livesDisplay.style.cssText = `
            position: fixed;
            top: 20px;
            left: 50%;
            transform: translateX(-50%);
            color: #fff;
            font-family: monospace;
            font-size: 22px;
            background: rgba(0,0,0,0.45);
            padding: 8px 20px;
            border-radius: 8px;
            letter-spacing: 2px;
            pointer-events: none;
        `;
        document.body.appendChild(this.livesDisplay);

        // score - bottom right
        this.scoreDisplay = document.createElement('div');
        this.scoreDisplay.style.cssText = `
            position: fixed;
            bottom: 24px;
            right: 24px;
            color: #fff;
            font-family: monospace;
            font-size: 20px;
            background: rgba(0,0,0,0.45);
            padding: 10px 18px;
            border-radius: 8px;
            letter-spacing: 1px;
            pointer-events: none;
        `;
        document.body.appendChild(this.scoreDisplay);

        // zoom button - top right
        this.zoomBtn = document.createElement('button');
        this.zoomBtn.innerText = '🔍 Zoom';
        this.zoomBtn.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 8px 16px;
            font-size: 15px;
            background: rgba(0,0,0,0.5);
            color: #fff;
            border: 1px solid #fff6;
            border-radius: 6px;
            cursor: pointer;
        `;
        this.zoomBtn.onclick = () => this.onZoomToggle();
        document.body.appendChild(this.zoomBtn);

        // controls hint - top left
        const hint = document.createElement('div');
        hint.style.cssText = `
            position: fixed;
            top: 20px;
            left: 20px;
            color: #ffffffaa;
            font-family: monospace;
            font-size: 13px;
            background: rgba(0,0,0,0.4);
            padding: 8px 14px;
            border-radius: 6px;
            line-height: 1.7;
            pointer-events: none;
        `;
        hint.innerHTML = `
            W / ↑ &nbsp; Accelerate<br>
            S / ↓ &nbsp; Brake<br>
            A / ← &nbsp; Left<br>
            D / → &nbsp; Right<br>
            Z &nbsp;&nbsp;&nbsp;&nbsp;&nbsp; Zoom
        `;
        document.body.appendChild(hint);

        // overlay for game over / hit flash
        this.overlayEl = document.createElement('div');
        this.overlayEl.style.cssText = `
            position: fixed;
            inset: 0;
            display: none;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            background: rgba(0,0,0,0.72);
            color: #fff;
            font-family: monospace;
            z-index: 99;
        `;
        document.body.appendChild(this.overlayEl);
    }

    setZoomCallback(cb: () => void)    { this.onZoomToggle = cb; }
    setRestartCallback(cb: () => void) { this.onRestart    = cb; }

    update(speed: number, maxSpeed: number, lives: number, score: number) {
        const kmh = Math.round((speed / maxSpeed) * 180);
        this.speedDisplay.innerText = `🚗 ${kmh} km/h`;
        this.scoreDisplay.innerText = `📍 ${score} m`;

        // hearts for lives
        const hearts = '❤️'.repeat(lives) + '🖤'.repeat(Math.max(0, 3 - lives));
        this.livesDisplay.innerText = hearts;
    }

    // brief red flash when player gets hit
    showHitFlash() {
        const flash = document.createElement('div');
        flash.style.cssText = `
            position: fixed;
            inset: 0;
            background: rgba(255,0,0,0.35);
            pointer-events: none;
            z-index: 98;
        `;
        document.body.appendChild(flash);
        setTimeout(() => flash.remove(), 350);
    }

    showGameOver(score: number, onRestart: () => void) {
        this.onRestart = onRestart;
        this.overlayEl.style.display = 'flex';
        this.overlayEl.innerHTML = `
            <div style="font-size:42px; margin-bottom:12px;">💥 Game Over</div>
            <div style="font-size:22px; margin-bottom:28px;">your score: ${score} m</div>
            <button id="restartBtn" style="
                padding: 12px 32px;
                font-size: 18px;
                font-family: monospace;
                background: #cc3300;
                color: #fff;
                border: none;
                border-radius: 8px;
                cursor: pointer;
            ">Try Again</button>
        `;
        document.getElementById('restartBtn')!.onclick = () => {
            this.overlayEl.style.display = 'none';
            this.onRestart();
        };
    }

    hideOverlay() {
        this.overlayEl.style.display = 'none';
    }
}