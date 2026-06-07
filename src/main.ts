import { Game } from './core/Game';

const game = new Game();

// init loads the car model async then starts the loop
game.init().then(() => {
    function loop() {
        requestAnimationFrame(loop);
        game.update();
    }
    loop();
}).catch((err) => {
    console.error('Failed to init game:', err);
});