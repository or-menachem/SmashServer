

const canvas = document.createElement('canvas'), context = canvas.getContext('2d');
document.body.append(canvas);
let width = canvas.width = innerWidth;
let height = canvas.height = innerHeight;
let lastX = 0;
let lastY = 0;
const FPS = 120;
function background(){
    context.fillStyle='#000';
    context.fillRect(0,0,width,height);

}
let joystick = new Joystick(150,200,100,40);
setInterval(()=>{
    background();
    joystick.update();
    let currentX = Math.round(joystick.getValue().x * 10) / 10;
    let currentY = Math.round(joystick.getValue().y * 10) / 10;
    if(currentX!=lastX||currentY!=lastY){
        ws.send(JSON.stringify({type:'move',x:currentX, y:-currentY}));
        lastX = currentX;
        lastY=currentY;
    }


},1000/FPS);


document.getElementById('jump').addEventListener('pointerdown',
() => ws.send(JSON.stringify({ type: 'jump' })));
document.getElementById('attack').addEventListener('pointerdown',
() => ws.send(JSON.stringify({ type: 'attack' })));
document.getElementById('special').addEventListener('pointerdown',
() => ws.send(JSON.stringify({ type: 'special' })));
document.getElementById('reload').addEventListener('pointerdown', ()=>window.location.reload())

// fullscreen + landscape (browsers only allow this after a tap)
addEventListener('pointerdown', async () => {
    if (document.fullscreenElement) return;
    try {
        await document.documentElement.requestFullscreen();
        await screen.orientation.lock('landscape');
    } catch (e) { console.log('fullscreen/rotate not supported:', e); }
});

// keep the canvas the size of the screen (e.g. after rotating)
addEventListener('resize', () => {
    width = canvas.width = innerWidth;
    height = canvas.height = innerHeight;
});
