
const canvas = document.createElement('canvas'), context = canvas.getContext('2d');
document.body.append(canvas);
canvas.classList.add('hidden')
let width, height;
let lastX = 0;
let lastY = 0;
const FPS = 120;

let joystick = new Joystick(0, 0, 100, 40);

// stick sits on the left grip; sizes follow the screen so it fits every phone
function layout(){
    const dpr = window.devicePixelRatio || 1;   // sharp drawing on high-res screens
    width = innerWidth;
    height = innerHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    context.setTransform(dpr, 0, 0, dpr, 0, 0);

    const unit = Math.min(height, width * 0.55);
    joystick.place(width * 0.22, height * 0.58, unit * 0.2, unit * 0.095);
}
layout();

function send(msg){
    if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(msg));
}

setInterval(()=>{
    if (canvas.classList.contains('hidden')) return;   // menu: no stick, so don't burn the phone's CPU 120 times a second
    context.clearRect(0, 0, width, height);   // see-through: the controller body is drawn in CSS
    joystick.update();
    let currentX = Math.round(joystick.getValue().x * 10) / 10;
    let currentY = Math.round(joystick.getValue().y * 10) / 10;
    if(currentX!=lastX||currentY!=lastY){
        send({type:'move',x:currentX, y:-currentY});
        lastX = currentX;
        lastY=currentY;
    }
},1000/FPS);

// a button: sends on press, looks pressed while held
function bindButton(id, onPress){
    const el = document.getElementById(id);
    el.addEventListener('pointerdown', e => {
        onPress();                                       // send first, looks second
        el.classList.add('down');
        try { el.setPointerCapture(e.pointerId); } catch (err) {}
        if (navigator.vibrate) navigator.vibrate(12);   // little buzz on Android
    });
    const up = () => el.classList.remove('down');
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('lostpointercapture', up);
}
bindButton('jump',    () => send({ type: 'jump' }));
bindButton('attack',  () => send({ type: 'attack' }));
bindButton('special', () => send({ type: 'special' }));
bindButton('reload',  () => window.location.reload());
bindButton('menuReload', () => window.location.reload());

// ready is a toggle in Unity; the button turns green when Unity answers with readyState (see index.html)
bindButton('ready', () => send({ type: 'ready' }));

//character select
const characterButtons = document.querySelectorAll('.character');
characterButtons.forEach(button=>{
    button.addEventListener('pointerdown', ()=>{
        send({type:"pick", character:Number(button.dataset.character)});
        // only the tapped card stays highlighted
        characterButtons.forEach(b => b.classList.remove('picked'));
        button.classList.add('picked');
    })
})



// no long-press menu / text selection on the buttons
addEventListener('contextmenu', e => e.preventDefault());

// auto fullscreen on/off (remembered on this device, on by default)
let autoFullscreen = localStorage.getItem('autoFullscreen') !== 'off';
// two toggles (battle + menu) showing the same setting
const fsButtons = [document.getElementById('fs'), document.getElementById('menuFs')];
fsButtons.forEach(b => b.classList.toggle('off', !autoFullscreen));
fsButtons.forEach(fsButton => fsButton.addEventListener('pointerdown', e => {
    e.stopPropagation();   // don't let this tap trigger the auto fullscreen below
    autoFullscreen = !autoFullscreen;
    localStorage.setItem('autoFullscreen', autoFullscreen ? 'on' : 'off');
    fsButtons.forEach(b => b.classList.toggle('off', !autoFullscreen));
    if (!autoFullscreen && document.fullscreenElement) document.exitFullscreen().catch(() => {});
}));

// fullscreen + landscape (browsers only allow this after a tap)
addEventListener('pointerdown', async () => {
    if (!autoFullscreen || document.fullscreenElement) return;
    try {
        await document.documentElement.requestFullscreen();
        await screen.orientation.lock('landscape');
    } catch (e) { console.log('fullscreen/rotate not supported:', e); }
});

// keep everything the size of the screen (e.g. after rotating)
addEventListener('resize', layout);
