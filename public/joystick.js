function circle(pos, radius, color){
    context.beginPath();
    context.fillStyle=color;
    context.arc(pos.x,pos.y,radius,0,Math.PI*2);
    context.fill();
    context.closePath();

}
class Joystick{
    constructor(x,y,radius,handleRadius){
        this.pos = new Vector2(x,y);
        this.origin = new Vector2(x,y);
        this.radius = radius
        this.handleRadius = handleRadius;
        this.handleFriction=0.5;
        this.grabScale=1.8;   // how far outside the stick you can still grab it (1 = exactly the stick)
        this.ondrag=false;
        this.touchPos = new Vector2(0,0);
        this.pointerId = null;
        this.listener();
    }
    listener(){
        addEventListener('pointerdown', e=>{
            const p = new Vector2(e.pageX, e.pageY);
            if(p.sub(this.origin).mag() > this.radius * this.grabScale) return; // only grab near the stick (a bit outside counts too)
            this.pointerId = e.pointerId;
            this.touchPos = p;
            this.ondrag=true;
        })
        addEventListener('pointermove', e=>{
            if(e.pointerId !== this.pointerId) return;
            this.touchPos = new Vector2(e.pageX, e.pageY);
        })
        const release = e=>{
            if(e.pointerId !== this.pointerId) return;
            this.pointerId = null;
            this.ondrag=false;
        }
        addEventListener('pointerup', release);
        addEventListener('pointercancel', release);
    }
    // move/resize the stick (called on start and when the screen rotates)
    place(x, y, radius, handleRadius){
        this.origin = new Vector2(x, y);
        this.pos = new Vector2(x, y);
        this.radius = radius;
        this.handleRadius = handleRadius;
    }
    reposition(){
        if(this.ondrag==false){
            this.pos = this.pos.add(this.origin.sub(this.pos).mul(this.handleFriction));
        }else{
            const diff = this.touchPos.sub(this.origin);
            const maxDist = Math.min(diff.mag(), this.radius);
            this.pos = this.origin.add(diff.normalize().mul(maxDist));
        }
    }
    draw(){
        const o = this.origin, r = this.radius, p = this.pos, h = this.handleRadius;

        // the hole in the shell
        let g = context.createRadialGradient(o.x, o.y - r*0.2, r*0.2, o.x, o.y, r*1.25);
        g.addColorStop(0, '#0c0b12');
        g.addColorStop(0.75, '#14121c');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        circle(o, r*1.25, g);

        // ring around the hole
        context.beginPath();
        context.lineWidth = r*0.06;
        context.strokeStyle = 'rgba(255,255,255,0.08)';
        context.arc(o.x, o.y, r*1.05, 0, Math.PI*2);
        context.stroke();

        // 4 little direction marks
        context.fillStyle = 'rgba(255,255,255,0.18)';
        for (let i = 0; i < 4; i++){
            const a = i * Math.PI/2;
            circle(new Vector2(o.x + Math.cos(a)*r*0.85, o.y + Math.sin(a)*r*0.85), r*0.04, 'rgba(255,255,255,0.18)');
        }

        // the stick's shaft: a shadow stretched from the centre to the cap
        context.beginPath();
        context.lineCap = 'round';
        context.lineWidth = h*1.1;
        context.strokeStyle = 'rgba(0,0,0,0.45)';
        context.moveTo(o.x, o.y);
        context.lineTo(p.x, p.y + h*0.25);
        context.stroke();

        // cap shadow
        circle(new Vector2(p.x, p.y + h*0.22), h*1.05, 'rgba(0,0,0,0.5)');

        // cap: rubber with a highlight, glows a bit while held
        g = context.createRadialGradient(p.x - h*0.35, p.y - h*0.45, h*0.1, p.x, p.y, h);
        g.addColorStop(0, this.ondrag ? '#6d6889' : '#5a5670');
        g.addColorStop(0.6, '#34303f');
        g.addColorStop(1, '#1d1a26');
        circle(p, h, g);

        // grip ring on the cap
        context.beginPath();
        context.lineWidth = h*0.08;
        context.strokeStyle = this.ondrag ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.12)';
        context.arc(p.x, p.y, h*0.68, 0, Math.PI*2);
        context.stroke();
    }
    update(){
        this.reposition();
        this.draw();
    }
    getValue(){
        return this.pos.sub(this.origin).div(this.radius);
    }
}