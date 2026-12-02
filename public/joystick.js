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
        this.ondrag=false;
        this.touchPos = new Vector2(0,0);
        this.pointerId = null;
        this.listener();
    }
    listener(){
        addEventListener('pointerdown', e=>{
            const p = new Vector2(e.pageX, e.pageY);
            if(p.sub(this.origin).mag() > this.radius) return; // only grab when touching the stick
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
        //draw joystick
        circle(this.origin, this.radius, '#707070')
        //draw handle
        circle(this.pos, this.handleRadius, '#3d3d3d')
    }
    update(){
        this.reposition();
        this.draw();
    }
    getValue(){
        return this.pos.sub(this.origin).div(this.radius);
    }
}