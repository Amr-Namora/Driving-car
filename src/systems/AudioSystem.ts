// AudioSystem - real engine sound from audio file
// pitch and volume change with speed

export class AudioSystem {
    private ctx:         AudioContext | null = null;
    private gainNode:    GainNode | null = null;
    private source:      AudioBufferSourceNode | null = null;
    private buffer:      AudioBuffer | null = null;

    private started:     boolean = false;
    private playing:     boolean = false;
    private smoothSpeed: number  = 0;

    // load the audio file once at startup
    async load() {
        try {
            this.ctx      = new AudioContext();
            this.gainNode = this.ctx.createGain();
            this.gainNode.gain.value = 0;
            this.gainNode.connect(this.ctx.destination);

            const response = await fetch('/sounds/engine.mp3');
            const arrayBuf = await response.arrayBuffer();
            this.buffer    = await this.ctx.decodeAudioData(arrayBuf);
        } catch (e) {
            // if file is missing just silently skip audio
            console.warn('[AudioSystem] could not load engine.mp3 — running without sound');
        }
    }

    private startLoop() {
        if (!this.ctx || !this.buffer || !this.gainNode || this.playing) return;
        this.playing = true;

        this.source              = this.ctx.createBufferSource();
        this.source.buffer       = this.buffer;
        this.source.loop         = true;
        this.source.playbackRate.value = 0.6;  // start at low idle pitch
        this.source.connect(this.gainNode);
        this.source.start();
    }

    update(speed: number, maxSpeed: number) {
        if (!this.ctx || !this.gainNode) return;

        // browser blocks audio until user interacts - resume on first update
        if (this.ctx.state === 'suspended') {
            this.ctx.resume();
        }

        this.smoothSpeed += (speed - this.smoothSpeed) * 0.05;
        const ratio = this.smoothSpeed / maxSpeed;  // 0 to 1

        if (ratio < 0.01) {
            // car stopped - silence
            this.gainNode.gain.setTargetAtTime(0, this.ctx.currentTime, 0.5);
            return;
        }

        // start the loop the first time car moves
        if (!this.playing) {
            this.startLoop();
        }

        // playback rate controls pitch - 0.65 at low speed, 1.1 at full speed
        // this makes the engine sound like it is revving up naturally
        if (this.source) {
            const targetRate = 0.65 + ratio * 0.45;
            this.source.playbackRate.setTargetAtTime(
                targetRate,
                this.ctx.currentTime,
                0.25
            );
        }

        // soft volume - not too loud
        const targetGain = 0.3 + ratio * 0.25;
        this.gainNode.gain.setTargetAtTime(
            targetGain,
            this.ctx.currentTime,
            0.25
        );
    }

    stop() {
        if (!this.ctx || !this.gainNode) return;
        this.gainNode.gain.setTargetAtTime(0, this.ctx.currentTime, 0.4);
    }

    resume() {
        if (this.ctx?.state === 'suspended') {
            this.ctx.resume();
        }
    }
}